/*
 * CYBER DEFENDER — Security Operations Center
 * engine.js — État de la partie, règles, calculs, achats, conséquences,
 * score et progression.
 *
 * Ce fichier ne touche jamais au DOM : il ne connaît ni "document" ni
 * "window". L'interface (ui.js) lit l'état qu'il produit et lui transmet
 * les actions du joueur, mais c'est toujours le moteur qui modifie l'état.
 * Cette indépendance permet aussi de tester le moteur avec Node.js, sans
 * navigateur (voir /tests du dépôt source).
 */
(function (global) {
  "use strict";

  const CD = global.CD || {};
  global.CD = CD;

  // Mélange un tableau sans modifier l'original (algorithme de Fisher-Yates).
  function melangerTableau(tableau) {
    const copie = tableau.slice();
    for (let i = copie.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = copie[i];
      copie[i] = copie[j];
      copie[j] = temp;
    }
    return copie;
  }

  // Un tirage indépendant pour chaque axe de la nuit.
  function tirerEvenementsPourAxe(axe) {
    const evenementsAxe = CD.Data.evenements.filter(function (e) {
      return e.axe === axe;
    });
    const tires = melangerTableau(evenementsAxe).slice(0, CD.Config.evenementsParAxe);
    tires.sort(function (a, b) {
      return a.difficulte - b.difficulte;
    });
    return tires.map(function (e) {
      return e.id;
    });
  }

  function selectionnerEvenements() {
    return {
      prevention: tirerEvenementsPourAxe("prevention"),
      menaces: tirerEvenementsPourAxe("menaces"),
      detection: tirerEvenementsPourAxe("detection"),
    };
  }

  function phasePourTour(tour) {
    for (let i = 0; i < CD.Config.phases.length; i++) {
      const phase = CD.Config.phases[i];
      if (tour >= phase.debut && tour <= phase.fin) return phase;
    }
    return CD.Config.phases[CD.Config.phases.length - 1];
  }

  function trouverEvenement(id) {
    return (
      CD.Data.evenements.find(function (e) {
        return e.id === id;
      }) || null
    );
  }

  function trouverProtection(id) {
    return (
      CD.Data.protections.find(function (p) {
        return p.id === id;
      }) || null
    );
  }

  // Calcule la réduction totale (0 à plafondReductionCumul) apportée par les
  // protections déjà possédées sur un type de menace donné. typeMenace peut
  // être null, une chaîne, ou un tableau de chaînes (attaque combinée).
  function calculerReductionProtection(state, typeMenace) {
    if (!typeMenace) return 0;
    const types = Array.isArray(typeMenace) ? typeMenace : [typeMenace];
    let total = 0;
    state.protections.forEach(function (idPossede) {
      const protection = trouverProtection(idPossede);
      if (protection && types.indexOf(protection.typeMenaceCible) !== -1) {
        total += protection.reduction;
      }
    });
    return Math.min(total, CD.Config.plafondReductionCumul);
  }

  // Applique le multiplicateur de difficulté puis la réduction des
  // protections à un effet brut. Les gains positifs ne sont jamais réduits,
  // et ne sont jamais multipliés par la difficulté (voir cahier des charges).
  function appliquerEffetIndicateur(effetBrut, multiplicateurDegats, reductionProtection) {
    if (effetBrut >= 0) return effetBrut;
    const effetMultiplie = effetBrut * multiplicateurDegats;
    const effetReduit = effetMultiplie * (1 - reductionProtection);
    return Math.round(effetReduit);
  }

  function clamp(valeur, min, max) {
    return Math.max(min, Math.min(max, valeur));
  }

  // ----------------------------------------------------------------------
  // API publique du moteur
  // ----------------------------------------------------------------------
  const Moteur = {};

  Moteur.difficultesDisponibles = function () {
    return Object.keys(CD.Config.difficultes);
  };

  Moteur.creerPartie = function (difficulteDemandee) {
    const difficulte = CD.Config.difficultes[difficulteDemandee]
      ? difficulteDemandee
      : CD.Config.difficulteParDefaut;
    const config = CD.Config.difficultes[difficulte];

    const state = {
      statut: "en_cours", // "en_cours" | "victoire" | "defaite"
      difficulte: difficulte,
      tour: 1,
      stock: {},
      disponibilite: CD.Config.statsInitiales.disponibilite,
      integrite: CD.Config.statsInitiales.integrite,
      confidentialite: CD.Config.statsInitiales.confidentialite,
      budget: config.budgetInitial,
      experience: 0,
      protections: [],
      evenementsSelectionnes: selectionnerEvenements(),
      indexParAxe: { prevention: 0, menaces: 0, detection: 0 },
      decisionVerrouillee: false,
      decisionResultat: null,
      ordreDecisionsAffiche: null,
      journal: [],
      statsPedagogiques: {
        prevention: { rencontres: 0, optimal: 0, acceptable: 0, mauvais: 0 },
        menaces: { rencontres: 0, optimal: 0, acceptable: 0, mauvais: 0 },
        detection: { rencontres: 0, optimal: 0, acceptable: 0, mauvais: 0 },
      },
      indicateurDefaillant: null,
    };

    Moteur.preparerEvenementCourant(state);
    return state;
  };

  // Calcule et mémorise, pour le tour courant, l'identifiant de l'événement
  // à afficher et l'ordre (mélangé) de ses décisions. Appelé à la création
  // de la partie et à chaque passage de tour.
  Moteur.preparerEvenementCourant = function (state) {
    const phase = phasePourTour(state.tour);
    const axe = phase.axe;
    const indexDansAxe = state.indexParAxe[axe];
    const idEvenement = state.evenementsSelectionnes[axe][indexDansAxe];
    const evenement = trouverEvenement(idEvenement);
    state.indexParAxe[axe] = indexDansAxe + 1;
    state.evenementCourantId = idEvenement;
    state.ordreDecisionsAffiche = evenement
      ? melangerTableau(
          evenement.decisions.map(function (d) {
            return d.id;
          }),
        )
      : [];
  };

  Moteur.obtenirPhaseCourante = function (state) {
    return phasePourTour(state.tour);
  };

  Moteur.obtenirEvenementCourant = function (state) {
    return trouverEvenement(state.evenementCourantId);
  };

  // Retourne les décisions de l'événement courant dans l'ordre d'affichage
  // mémorisé pour ce tour (stable tant que le tour n'a pas changé).
  Moteur.obtenirDecisionsAffichees = function (state) {
    const evenement = Moteur.obtenirEvenementCourant(state);
    if (!evenement) return [];
    return state.ordreDecisionsAffiche.map(function (id) {
      return evenement.decisions.find(function (d) {
        return d.id === id;
      });
    });
  };

  Moteur.achatPossible = function (state, idProtection) {
    if (state.statut !== "en_cours") return { possible: false, raison: "partie_terminee" };
    if (state.decisionVerrouillee) return { possible: false, raison: "tour_verrouille" };
    if (state.protections.indexOf(idProtection) !== -1) return { possible: false, raison: "deja_achetee" };
    const protection = trouverProtection(idProtection);
    if (!protection) return { possible: false, raison: "protection_inconnue" };
    if (state.budget < protection.prix) return { possible: false, raison: "budget_insuffisant" };
    return { possible: true, raison: null };
  };

  Moteur.acheterProtection = function (state, idProtection) {
    const verification = Moteur.achatPossible(state, idProtection);
    if (!verification.possible) return verification;
    const protection = trouverProtection(idProtection);
    state.budget -= protection.prix;
    state.protections.push(idProtection);
    return { possible: true, raison: null, protection: protection };
  };

  Moteur.validerDecision = function (state, idDecision) {
    if (state.statut !== "en_cours") return null;
    if (state.decisionVerrouillee) return null; // protège contre le double clic

    const evenement = Moteur.obtenirEvenementCourant(state);
    if (!evenement) return null;
    const decision = evenement.decisions.find(function (d) {
      return d.id === idDecision;
    });
    if (!decision) return null; // identifiant de décision invalide : aucune action

    const configDifficulte = CD.Config.difficultes[state.difficulte];
    const reductionProtection = calculerReductionProtection(state, evenement.typeMenace);

    const effetsAppliques = {};
    const indicateurs = ["disponibilite", "integrite", "confidentialite"];
    indicateurs.forEach(function (indicateur) {
      const brut = decision.effets[indicateur] || 0;
      const applique = appliquerEffetIndicateur(
        brut,
        configDifficulte.multiplicateurDegats,
        reductionProtection,
      );
      effetsAppliques[indicateur] = applique;
      state[indicateur] = clamp(state[indicateur] + applique, 0, 100);
    });

    state.budget = clamp(state.budget + (decision.impactBudget || 0), 0, Number.MAX_SAFE_INTEGER);

    const xpGagne = CD.Config.xpParQualite[decision.qualite] || 0;
    state.experience += xpGagne;

    const statsAxe = state.statsPedagogiques[evenement.axe];
    statsAxe.rencontres += 1;
    statsAxe[decision.qualite] += 1;

    state.journal.push({
      tour: state.tour,
      evenementId: evenement.id,
      titre: evenement.titre,
      decisionTexte: decision.texte,
      qualite: decision.qualite,
      effets: effetsAppliques,
      impactBudget: decision.impactBudget || 0,
      xp: xpGagne,
    });

    state.decisionVerrouillee = true;
    state.decisionResultat = {
      decisionId: decision.id,
      qualite: decision.qualite,
      effetsAppliques: effetsAppliques,
      reductionProtection: reductionProtection,
      impactBudget: decision.impactBudget || 0,
      xpGagne: xpGagne,
      explicationDecision: decision.explication,
      explicationPedagogique: evenement.explicationPedagogique,
    };

    // Le moteur vérifie toujours les conditions de défaite avant de pouvoir
    // valider une victoire (celle-ci n'est constatée qu'au passage de tour).
    indicateurs.some(function (indicateur) {
      if (state[indicateur] <= 0) {
        state.statut = "defaite";
        state.indicateurDefaillant = indicateur;
        return true;
      }
      return false;
    });

    return state.decisionResultat;
  };

  // Fait passer la partie au tour suivant. Ne fait rien si aucune décision
  // n'a encore été prise ce tour, ou si la partie est déjà terminée.
  Moteur.passerTourSuivant = function (state) {
    if (state.statut !== "en_cours") return state;
    if (!state.decisionVerrouillee) return state;

    // Allocation de fin de tour, uniquement si la partie continue.
    state.budget += CD.Config.allocationFinTour;

    if (state.tour >= CD.Config.totalTours) {
      // La campagne se termine sur le canapé, jamais sur le dernier dossier.
      if (state.night) {
        state.decisionVerrouillee = false;
        state.decisionResultat = null;
      } else state.statut = "victoire";
      return state;
    }

    state.tour += 1;
    state.decisionVerrouillee = false;
    state.decisionResultat = null;
    Moteur.preparerEvenementCourant(state);
    return state;
  };

  // Applique une conséquence externe (mini-jeux Black Hat Attack ou Server Repair)
  // tout en conservant le moteur comme source unique de vérité sur l'état.
  Moteur.appliquerImpactExterne = function (state, impact) {
    if (!state || state.statut !== "en_cours" || !impact) return null;

    const indicateurs = ["disponibilite", "integrite", "confidentialite"];
    const multiplicateur = CD.Config.difficultes[state.difficulte].multiplicateurDegats;

    indicateurs.forEach(function (ind) {
      const delta = impact[ind] || 0;
      if (delta === 0) return;
      const applique = delta < 0 ? Math.round(delta * multiplicateur) : delta;
      state[ind] = clamp(state[ind] + applique, 0, 100);
    });

    if (impact.budget) {
      state.budget = clamp(state.budget + impact.budget, 0, Number.MAX_SAFE_INTEGER);
    }
    if (impact.xp && impact.xp > 0) {
      state.experience += impact.xp;
    }

    indicateurs.some(function (ind) {
      if (state[ind] <= 0) {
        state.statut = "defaite";
        state.indicateurDefaillant = ind;
        return true;
      }
      return false;
    });

    return state;
  };

  Moteur.calculerScore = function (state) {
    const moyenne = (state.disponibilite + state.integrite + state.confidentialite) / 3;
    const score =
      state.experience +
      moyenne * CD.Config.score.multiplicateurIndicateurs +
      state.budget * CD.Config.score.multiplicateurBudget;
    return Math.round(score);
  };

  Moteur.calculerGrade = function (score) {
    const grades = CD.Config.grades;
    for (let i = 0; i < grades.length; i++) {
      if (score >= grades[i].seuil) return grades[i].grade;
    }
    return "D";
  };

  // --------------------------- Sauvegarde locale -------------------------
  // Protégée par des blocs try/catch : le jeu reste jouable si localStorage
  // est indisponible ou contient des données invalides (voir section 22).

  // Le simple fait de lire "localStorage" peut déclencher une exception
  // dans certains contextes restreints (origine opaque, navigation privée,
  // cookies bloqués selon les navigateurs) : la vérification elle-même doit
  // donc être protégée, et pas seulement les appels à getItem/setItem.
  function stockageDisponible() {
    try {
      return typeof localStorage !== "undefined" && localStorage !== null;
    } catch (erreur) {
      return false;
    }
  }

  Moteur.obtenirMeilleursScores = function () {
    if (!stockageDisponible()) return {};
    try {
      const brut = localStorage.getItem(CD.Config.stockage.meilleursScores);
      if (!brut) return {};
      const donnees = JSON.parse(brut);
      return donnees && typeof donnees === "object" ? donnees : {};
    } catch (erreur) {
      return {};
    }
  };

  // N'enregistre un score que pour une partie terminée par une victoire, et
  // seulement s'il dépasse le meilleur score déjà enregistré pour cette
  // difficulté (un meilleur score distinct est conservé par difficulté).
  Moteur.enregistrerMeilleurScoreSiVictoire = function (state) {
    if (state.statut !== "victoire") return null;
    if (!stockageDisponible()) return null;
    try {
      const scores = Moteur.obtenirMeilleursScores();
      const score = Moteur.calculerScore(state);
      const grade = Moteur.calculerGrade(score);
      const actuel = scores[state.difficulte];
      if (!actuel || score > actuel.score) {
        scores[state.difficulte] = { score: score, grade: grade };
        localStorage.setItem(CD.Config.stockage.meilleursScores, JSON.stringify(scores));
        return scores[state.difficulte];
      }
      return actuel;
    } catch (erreur) {
      return null;
    }
  };

  Moteur.obtenirPreferences = function () {
    if (!stockageDisponible()) return {};
    try {
      const brut = localStorage.getItem(CD.Config.stockage.preferences);
      if (!brut) return {};
      const donnees = JSON.parse(brut);
      return donnees && typeof donnees === "object" ? donnees : {};
    } catch (erreur) {
      return {};
    }
  };

  Moteur.enregistrerPreferences = function (preferences) {
    if (!stockageDisponible()) return false;
    try {
      localStorage.setItem(CD.Config.stockage.preferences, JSON.stringify(preferences));
      return true;
    } catch (erreur) {
      return false;
    }
  };

  // Exposé uniquement pour les tests automatisés (voir /tests).
  Moteur._interne = {
    melangerTableau: melangerTableau,
    calculerReductionProtection: calculerReductionProtection,
    appliquerEffetIndicateur: appliquerEffetIndicateur,
    phasePourTour: phasePourTour,
  };

  CD.Moteur = Moteur;
})(typeof window !== "undefined" ? window : globalThis);
