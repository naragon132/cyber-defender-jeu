/*
 * CYBER DEFENDER — Security Operations Center
 * ui.js — Affichage des données, navigation, notifications et interactions
 * visuelles.
 *
 * Ce fichier ne modifie jamais l'état du jeu lui-même : il affiche l'état
 * que le moteur a produit et transmet les actions du joueur via les
 * fonctions de rappel fournies par main.js (voir CD.UI.init). C'est
 * toujours main.js qui décide d'appeler le moteur, puis de redemander un
 * nouvel affichage (section 20 du cahier des charges).
 */
(function (window, document) {
  "use strict";

  const CD = window.CD;
  const UI = {};

  let rappels = {};
  let elements = {};
  let ecranAvantLexique = "ecran-accueil";
  let ecranAvantRegles = "ecran-accueil";
  let idTimeoutNotification = null;
  let hudCache = {
    tour: null,
    budget: null,
    zone: null,
    objectif: null,
    interactKey: null,
    pointerHint: null,
  };

  // ----------------------------- Utilitaires -----------------------------

  function texte(selecteur) {
    return document.querySelector(selecteur);
  }

  function tous(selecteur) {
    return Array.prototype.slice.call(document.querySelectorAll(selecteur));
  }

  function vider(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  function creer(balise, classes, contenu) {
    const el = document.createElement(balise);
    if (classes) el.className = classes;
    if (contenu !== undefined && contenu !== null) el.textContent = contenu;
    return el;
  }

  function formatSigne(valeur) {
    if (valeur > 0) return "+" + valeur;
    return String(valeur);
  }

  function statutIndicateur(valeur) {
    if (valeur > 60) return "ok";
    if (valeur > 30) return "alerte";
    return "critique";
  }

  const LIBELLE_STATUT = { ok: "Nominal", alerte: "Vigilance", critique: "Critique" };
  const LIBELLE_INDICATEUR = {
    disponibilite: "Disponibilité",
    integrite: "Intégrité",
    confidentialite: "Confidentialité",
  };
  const LIBELLE_QUALITE = { optimal: "Optimal", acceptable: "Acceptable", mauvais: "Mauvais" };
  const LIBELLE_AXE = {
    prevention: "Prévention",
    menaces: "Menaces et attaques",
    detection: "Détection et gestion de crise",
  };

  function basculerEcran(idCible) {
    tous(".ecran").forEach(function (ecran) {
      ecran.hidden = !idCible || ecran.id !== idCible;
    });
    if (!idCible) return;
    const cible = document.getElementById(idCible);
    const titre = cible ? cible.querySelector("h1, h2") : null;
    if (titre) {
      titre.setAttribute("tabindex", "-1");
      titre.focus();
    }
  }

  UI.masquerEcrans = function () {
    basculerEcran(null);
  };

  // ----------------------------- Notifications ----------------------------

  UI.notifier = function (message, type) {
    const zone = elements.notifications;
    if (!zone) return;
    vider(zone);
    const bulle = creer("div", "notification notification--" + (type || "info"), message);
    zone.appendChild(bulle);
    if (window.CD && window.CD.Audio) {
      window.CD.Audio.playNotification(type || "info");
    }
    if (idTimeoutNotification) clearTimeout(idTimeoutNotification);
    idTimeoutNotification = setTimeout(function () {
      if (bulle.parentNode) bulle.parentNode.removeChild(bulle);
    }, 4500);
  };

  // ------------------------------- Modale ---------------------------------

  let rappelConfirmation = null;
  let rappelAnnulation = null;

  UI.demanderConfirmation = function (message, onConfirme, onAnnule) {
    rappelConfirmation = onConfirme;
    rappelAnnulation = onAnnule || null;
    elements.modaleTexte.textContent = message;
    elements.modale.hidden = false;
    elements.modaleAnnuler.focus();
  };

  function fermerModale(annulee) {
    elements.modale.hidden = true;
    const onAnnule = annulee ? rappelAnnulation : null;
    rappelConfirmation = null;
    rappelAnnulation = null;
    if (onAnnule) onAnnule();
  }

  // ----------------------------- Écran Accueil -----------------------------

  UI.afficherAccueil = function () {
    UI.setHudVisible(false);
    UI.masquerPause();
    basculerEcran("ecran-accueil");
    const scores = CD.Moteur.obtenirMeilleursScores();
    const zone = elements.meilleursScoresAccueil;
    vider(zone);
    const difficultes = CD.Moteur.difficultesDisponibles();
    const auMoinsUnScore = difficultes.some(function (d) {
      return scores[d];
    });
    if (!auMoinsUnScore) {
      zone.appendChild(
        creer("p", "accueil-pas-de-score", "Aucune partie victorieuse enregistrée pour le moment."),
      );
      return;
    }
    const liste = creer("ul", "accueil-liste-scores");
    difficultes.forEach(function (d) {
      if (!scores[d]) return;
      const nomDiff = CD.Config.difficultes[d].nom;
      const li = creer(
        "li",
        null,
        nomDiff + " — grade " + scores[d].grade + " (" + scores[d].score + " points)",
      );
      liste.appendChild(li);
    });
    zone.appendChild(liste);
  };

  // ----------------------------- Écran Jeu : dashboard --------------------

  function rendreIndicateur(cleBarre, cleValeur, valeur) {
    const barre = elements[cleBarre];
    const noeudValeur = elements[cleValeur];
    const statut = statutIndicateur(valeur);
    barre.style.width = valeur + "%";
    barre.parentElement.setAttribute("data-statut", statut);
    barre.parentElement.setAttribute(
      "aria-label",
      LIBELLE_INDICATEUR[noeudValeur.dataset.indicateur] +
        " : " +
        valeur +
        " sur 100, niveau " +
        LIBELLE_STATUT[statut].toLowerCase(),
    );
    noeudValeur.textContent = valeur;
  }

  function rendreInfrastructure(state) {
    const statutServeur = statutIndicateur(state.disponibilite);
    const statutBdd = statutIndicateur(state.integrite);
    const statutConfidentialite = statutIndicateur(state.confidentialite);
    elements.infraServeur.setAttribute("data-statut", statutServeur);
    elements.infraBdd.setAttribute("data-statut", statutBdd);
    elements.infraCadenas.setAttribute("data-statut", statutConfidentialite);
    elements.infraServeur.setAttribute("aria-label", "Serveur : " + LIBELLE_STATUT[statutServeur]);
    elements.infraBdd.setAttribute("aria-label", "Base de données : " + LIBELLE_STATUT[statutBdd]);
    elements.infraCadenas.setAttribute(
      "aria-label",
      "Confidentialité des accès : " + LIBELLE_STATUT[statutConfidentialite],
    );
  }

  function rendreProtectionsPossedees(state) {
    const zone = elements.listeProtectionsPossedees;
    vider(zone);
    if (state.protections.length === 0) {
      zone.appendChild(creer("p", "dashboard-vide", "Aucune protection active."));
      return;
    }
    const liste = creer("ul", "liste-badges");
    state.protections.forEach(function (idProtection) {
      const protection = CD.Data.protections.find(function (p) {
        return p.id === idProtection;
      });
      if (protection) liste.appendChild(creer("li", "badge badge--protection", protection.nom));
    });
    zone.appendChild(liste);
  }

  function rendreDashboard(state) {
    rendreIndicateur("barreDisponibilite", "valeurDisponibilite", state.disponibilite);
    rendreIndicateur("barreIntegrite", "valeurIntegrite", state.integrite);
    rendreIndicateur("barreConfidentialite", "valeurConfidentialite", state.confidentialite);
    rendreInfrastructure(state);
    elements.valeurBudget.textContent = state.budget + " €";
    rendreProtectionsPossedees(state);
  }

  // ----------------------------- Écran Jeu : boutique (catalogue) -------

  function rendreBoutique(state) {
    const zone = elements.listeBoutique;
    vider(zone);
    CD.Data.protections.forEach(function (protection) {
      const verification = CD.Moteur.achatPossible(state, protection.id);
      const carte = creer("div", "carte-boutique");
      carte.appendChild(creer("h3", "carte-boutique-nom", protection.nom));
      carte.appendChild(creer("p", "carte-boutique-description", protection.description));
      const ligneBas = creer("div", "carte-boutique-bas");
      ligneBas.appendChild(creer("span", "carte-boutique-prix", protection.prix + " €"));

      const possedee = state.protections.indexOf(protection.id) !== -1;
      const badge = creer("span", "badge");
      if (possedee) {
        badge.className = "badge badge--optimal";
        badge.textContent = "Acquise";
      } else if (!verification.possible && verification.raison === "budget_insuffisant") {
        badge.className = "badge badge--mauvais";
        badge.textContent = "Budget insuffisant";
      } else if (!verification.possible && verification.raison === "tour_verrouille") {
        badge.className = "badge badge--acceptable";
        badge.textContent = "Décision à archiver";
      } else {
        badge.className = "badge badge--axe";
        badge.textContent = "En boutique";
      }
      ligneBas.appendChild(badge);
      carte.appendChild(ligneBas);
      zone.appendChild(carte);
    });
  }

  // ----------------------------- Écran Jeu : journal -----------------------

  function rendreJournal(state) {
    const zone = elements.listeJournal;
    vider(zone);
    if (state.journal.length === 0) {
      zone.appendChild(creer("p", "dashboard-vide", "Aucun événement traité pour l'instant."));
      return;
    }
    const liste = creer("ul", "liste-journal-items");
    state.journal
      .slice()
      .reverse()
      .forEach(function (entree) {
        const li = creer("li", "journal-item journal-item--" + entree.qualite);
        li.appendChild(creer("span", "journal-tour", "Dossier " + entree.tour));
        li.appendChild(creer("span", "journal-titre", entree.titre));
        li.appendChild(creer("span", "badge badge--" + entree.qualite, LIBELLE_QUALITE[entree.qualite]));
        liste.appendChild(li);
      });
    zone.appendChild(liste);
  }

  // ----------------------------- Écran Jeu : événement ---------------------

  function rendreEnTete(state) {
    const phase = CD.Moteur.obtenirPhaseCourante(state);
    elements.infoTour.textContent = state.completed || 0;
    elements.infoPhase.textContent = state.pcPending ? phase.nom : "Veille";
    elements.infoDifficulte.textContent = CD.Config.difficultes[state.difficulte].nom;
    elements.infoXp.textContent = state.experience;
  }

  function rendreEvenement(state) {
    const evenement = CD.Moteur.obtenirEvenementCourant(state);
    if (!evenement) return;
    elements.evenementTitre.textContent = evenement.titre;
    elements.evenementAxeBadge.textContent = LIBELLE_AXE[evenement.axe];
    elements.evenementDifficulteBadge.textContent = "Niveau " + evenement.difficulte + "/5";
    elements.evenementDescription.textContent = evenement.description;

    vider(elements.evenementIndicateurs);
    evenement.indicateursConcernes.forEach(function (ind) {
      elements.evenementIndicateurs.appendChild(
        creer("span", "badge badge--indicateur", LIBELLE_INDICATEUR[ind]),
      );
    });

    rendreDecisions(state, evenement);
    elements.panneauResultat.hidden = true;
  }

  function rendreDecisions(state, evenement) {
    const zone = elements.listeDecisions;
    vider(zone);
    const decisions = CD.Moteur.obtenirDecisionsAffichees(state);
    decisions.forEach(function (decision) {
      const bouton = creer("button", "bouton bouton--decision", decision.texte);
      bouton.type = "button";
      bouton.addEventListener("click", function () {
        rappels.onChoisirDecision(decision.id);
      });
      zone.appendChild(creer("li")).appendChild(bouton);
    });
    zone.hidden = false;
  }

  UI.afficherResultatDecision = function (state, resultat) {
    elements.listeDecisions.hidden = true;
    const panneau = elements.panneauResultat;
    panneau.hidden = false;
    panneau.setAttribute("data-qualite", resultat.qualite);
    elements.resultatQualiteBadge.className = "badge badge--" + resultat.qualite;
    elements.resultatQualiteBadge.textContent = LIBELLE_QUALITE[resultat.qualite];
    elements.resultatExplicationDecision.textContent = resultat.explicationDecision;
    elements.resultatExplicationPedagogique.textContent = resultat.explicationPedagogique;

    vider(elements.resultatEffets);
    const indicateurs = ["disponibilite", "integrite", "confidentialite"];
    indicateurs.forEach(function (ind) {
      const valeur = resultat.effetsAppliques[ind];
      if (valeur === 0) return;
      elements.resultatEffets.appendChild(
        creer(
          "li",
          valeur > 0 ? "effet effet--positif" : "effet effet--negatif",
          LIBELLE_INDICATEUR[ind] + " : " + formatSigne(valeur),
        ),
      );
    });
    if (resultat.impactBudget !== 0) {
      elements.resultatEffets.appendChild(
        creer(
          "li",
          resultat.impactBudget > 0 ? "effet effet--positif" : "effet effet--negatif",
          "Budget : " + formatSigne(resultat.impactBudget) + " €",
        ),
      );
    }
    elements.resultatEffets.appendChild(
      creer("li", "effet effet--xp", "Expérience : +" + resultat.xpGagne + " XP"),
    );
    if (resultat.reductionProtection > 0) {
      elements.resultatEffets.appendChild(
        creer(
          "li",
          "effet effet--protection",
          "Pertes réduites de " +
            Math.round(resultat.reductionProtection * 100) +
            " % grâce aux protections actives.",
        ),
      );
    }

    rendreDashboard(state);
    elements.btnTourSuivant.textContent =
      state.statut === "en_cours" ? "Archiver le dossier" : "Voir le bilan";
    elements.btnTourSuivant.hidden = false;
    elements.btnTourSuivant.focus();
  };

  // ----------------------------- Rendu complet de l'écran de jeu -----------

  UI.preparerEcranJeu = function (state) {
    rendreEnTete(state);
    rendreDashboard(state);
    rendreBoutique(state);
    rendreJournal(state);
    document.getElementById("pc-rest").hidden = !!state.pcPending;
    document.getElementById("pc-case").hidden = !state.pcPending;
    if (!state.pcPending) {
      const office = CD.Field.jobs.filter((job) => job.done).length;
      document.getElementById("pc-brief").textContent = state.dawn
        ? "Fin de service. Retrouvez le canapé du bureau pour valider cette nuit."
        : CD.ServerRepair.active
          ? "Intervention prioritaire en salle des serveurs · Baie " + (CD.ServerRepair.faultyRackIndex + 1)
          : "Aucun dossier en attente. Les alertes vous parviendront sur le terrain.";
      document.getElementById("pc-report").textContent =
        "Office · " +
        office +
        "/3   /   Relais · " +
        state.forestCount +
        "/3   /   Dossiers · " +
        state.pcCount +
        "/" +
        CD.Config.totalTours;
      document.getElementById("pc-goal").textContent = CD.Nights.ready(state)
        ? "Repos disponible · Canapé du bureau [E]"
        : "Repos à 6 h ou après " + state.goal + " interventions. Quittez le terminal avec Échap.";
      return;
    }
    if (state.decisionVerrouillee && state.decisionResultat) {
      const evenement = CD.Moteur.obtenirEvenementCourant(state);
      if (evenement) {
        elements.evenementTitre.textContent = evenement.titre;
        elements.evenementAxeBadge.textContent = LIBELLE_AXE[evenement.axe];
        elements.evenementDifficulteBadge.textContent = "Niveau " + evenement.difficulte + "/5";
        elements.evenementDescription.textContent = evenement.description;
        vider(elements.evenementIndicateurs);
        evenement.indicateursConcernes.forEach(function (ind) {
          elements.evenementIndicateurs.appendChild(
            creer("span", "badge badge--indicateur", LIBELLE_INDICATEUR[ind]),
          );
        });
      }
      UI.afficherResultatDecision(state, state.decisionResultat);
    } else {
      rendreEvenement(state);
      elements.btnTourSuivant.hidden = true;
    }
  };

  UI.afficherEcranJeu = function (state) {
    basculerEcran("ecran-jeu");
    UI.preparerEcranJeu(state);
  };

  UI.actualiserApresAchat = function (state) {
    rendreDashboard(state);
    rendreBoutique(state);
  };

  // ----------------------------- HUD 3D & Pause ---------------------------

  UI.setHudVisible = function (visible) {
    if (elements.hudFps) elements.hudFps.hidden = !visible;
  };

  UI.majHud = function (state, zoneName) {
    if (!state || !elements.hudFps) return;
    if (hudCache.tour !== state.completed) {
      hudCache.tour = state.completed;
      elements.hudTour.textContent = state.completed || 0;
    }
    const budgetTxt = state.budget + " €";
    if (hudCache.budget !== budgetTxt) {
      hudCache.budget = budgetTxt;
      elements.hudBudget.textContent = budgetTxt;
    }
    if (zoneName && hudCache.zone !== zoneName) {
      hudCache.zone = zoneName;
      elements.hudZone.textContent = zoneName;
    }
    const bhActive = Boolean(CD.BlackHat && CD.BlackHat.active);
    const srActive = Boolean(CD.ServerRepair && CD.ServerRepair.active);
    let objTxt = CD.Shift.objective(state, zoneName);
    if (bhActive) {
      objTxt = "ALERTE : neutralisez l'attaque Black Hat sur l'ordinateur !";
    } else if (srActive) {
      objTxt =
        "PANNE : réparez la baie #" + (CD.ServerRepair.faultyRackIndex + 1) + " en salle des serveurs !";
    }
    if (!bhActive && !srActive && CD.Field.objective) objTxt = CD.Field.objective;
    if (srActive && CD.ServerRepair.fault && !state.stock[CD.ServerRepair.fault.id])
      objTxt =
        "Cyber Shop · Demandez au vendeur la pièce pour la baie " + (CD.ServerRepair.faultyRackIndex + 1);
    if (
      CD.Nights.ready(state) &&
      (state.dawn || (!bhActive && !srActive && !CD.Field.objective && !CD.Wilds.urgency()))
    )
      objTxt = (state.dawn ? "Fin de garde" : "Repos disponible") + " · Canapé du bureau [E]";
    if (zoneName === "Forêt des Cendres" && state.forestCount === 3 && !state.realm.grail)
      objTxt = CD.Realm.hint();
    if (CD.Realm.inside) objTxt = CD.Realm.hint();
    if (hudCache.objectif !== objTxt) {
      hudCache.objectif = objTxt;
      elements.hudObjectif.textContent = objTxt;
    }
  };

  UI.majPointerHint = function (visible) {
    if (!elements.hudPointerHint) return;
    if (hudCache.pointerHint !== visible) {
      hudCache.pointerHint = visible;
      elements.hudPointerHint.hidden = !visible;
    }
  };

  UI.majInteraction = function (info) {
    const key = info ? info.id + "|" + info.prompt + "|" + info.detail + "|" + info.badge : "none";
    if (hudCache.interactKey === key) return;
    hudCache.interactKey = key;

    if (!info) {
      elements.hudViseur.classList.remove("actif");
      elements.hudInteraction.hidden = true;
      return;
    }

    elements.hudViseur.classList.add("actif");
    elements.hudInteraction.hidden = false;
    elements.hudInteractNom.textContent = info.nom;
    elements.hudInteractPrompt.textContent = info.prompt;

    if (info.detail) {
      elements.hudInteractDetail.textContent = info.detail;
      elements.hudInteractDetail.hidden = false;
    } else {
      elements.hudInteractDetail.hidden = true;
    }

    if (info.badge) {
      elements.hudInteractBadge.textContent = info.badge;
      elements.hudInteractBadge.className = "badge " + (info.badgeType ? "badge--" + info.badgeType : "");
      elements.hudInteractBadge.hidden = false;
    } else {
      elements.hudInteractBadge.hidden = true;
    }
  };

  UI.afficherPause = function () {
    if (elements.pauseOverlay) {
      elements.pauseOverlay.hidden = false;
      elements.btnPauseReprendre.focus();
    }
  };

  UI.masquerPause = function () {
    if (elements.pauseOverlay) elements.pauseOverlay.hidden = true;
  };

  UI.estModaleOuverte = function () {
    return !elements.modale.hidden;
  };

  // ----------------------------- Écran Résultat -----------------------------

  UI.afficherResultat = function (state) {
    UI.setHudVisible(false);
    UI.masquerPause();
    basculerEcran("ecran-resultat");
    const victoire = state.statut === "victoire";
    elements.resultatStatut.textContent = victoire ? "Victoire" : "Défaite";
    elements.resultatStatut.setAttribute("data-statut", state.statut);

    if (victoire) {
      const score = CD.Moteur.calculerScore(state);
      const grade = CD.Moteur.calculerGrade(score);
      CD.Moteur.enregistrerMeilleurScoreSiVictoire(state);
      elements.resultatScoreBloc.hidden = false;
      elements.resultatCauseDefaite.hidden = true;
      elements.resultatScore.textContent = score;
      elements.resultatGrade.textContent = grade;
    } else {
      elements.resultatScoreBloc.hidden = true;
      elements.resultatCauseDefaite.hidden = false;
      elements.resultatCauseDefaite.textContent =
        "L'indicateur « " +
        LIBELLE_INDICATEUR[state.indicateurDefaillant] +
        " » est tombé à zéro pendant la nuit " +
        state.night +
        ".";
    }

    elements.resultatXpFinal.textContent = state.experience;
    elements.resultatBudgetFinal.textContent = state.budget + " €";
    elements.resultatDisponibiliteFinale.textContent = state.disponibilite;
    elements.resultatIntegriteFinale.textContent = state.integrite;
    elements.resultatConfidentialiteFinale.textContent = state.confidentialite;

    vider(elements.resultatBilanAxes);
    elements.resultatBilanAxes.appendChild(
      creer(
        "p",
        null,
        (state.completed || 0) +
          " interventions · " +
          (state.forestCount || 0) +
          " anciennes baies restaurées",
      ),
    );
    ["prevention", "menaces", "detection"].forEach(function (axe) {
      const stats = state.statsPedagogiques[axe];
      const bloc = creer("div", "bilan-axe");
      bloc.appendChild(creer("h3", null, LIBELLE_AXE[axe]));
      if (stats.rencontres === 0) {
        bloc.appendChild(creer("p", null, "Aucune situation de cet axe rencontrée dans cette partie."));
      } else {
        bloc.appendChild(
          creer(
            "p",
            null,
            stats.rencontres +
              " situation(s) rencontrée(s) — " +
              stats.optimal +
              " optimale(s), " +
              stats.acceptable +
              " acceptable(s), " +
              stats.mauvais +
              " mauvaise(s).",
          ),
        );
        if (stats.mauvais > 0 || stats.acceptable > 0) {
          bloc.appendChild(
            creer(
              "p",
              "bilan-axe-conseil",
              "Notion à revoir : relire le lexique de l'axe « " + LIBELLE_AXE[axe] + " ».",
            ),
          );
        }
      }
      elements.resultatBilanAxes.appendChild(bloc);
    });
  };

  // ----------------------------- Écran Lexique -----------------------------

  function rendreLexique(filtre) {
    const zone = elements.listeLexique;
    vider(zone);
    const f = (filtre || "").trim().toLowerCase();
    const termes = CD.Data.lexique.filter(function (entree) {
      if (!f) return true;
      return (
        entree.terme.toLowerCase().indexOf(f) !== -1 || entree.definition.toLowerCase().indexOf(f) !== -1
      );
    });
    if (termes.length === 0) {
      zone.appendChild(creer("p", "dashboard-vide", "Aucun terme ne correspond à cette recherche."));
      return;
    }
    ["prevention", "menaces", "detection"].forEach(function (axe) {
      const termesAxe = termes.filter(function (t) {
        return t.categorie === axe;
      });
      if (termesAxe.length === 0) return;
      zone.appendChild(creer("h3", "lexique-categorie", LIBELLE_AXE[axe]));
      const liste = creer("dl", "lexique-liste");
      termesAxe.forEach(function (entree) {
        liste.appendChild(creer("dt", null, entree.terme));
        liste.appendChild(creer("dd", null, entree.definition));
      });
      zone.appendChild(liste);
    });
  }

  UI.afficherLexique = function (ecranOrigine) {
    ecranAvantLexique = ecranOrigine || "ecran-accueil";
    elements.lexiqueRecherche.value = "";
    basculerEcran("ecran-lexique");
    rendreLexique("");
  };

  // ----------------------------- Écran Règles -------------------------------

  UI.afficherRegles = function (ecranOrigine) {
    ecranAvantRegles = ecranOrigine || "ecran-accueil";
    basculerEcran("ecran-regles");
  };

  // ----------------------------- Initialisation -----------------------------

  UI.init = function (callbacks) {
    rappels = callbacks;

    elements = {
      notifications: texte("#notifications"),
      modale: texte("#modal-confirmation"),
      modaleTexte: texte("#modal-confirmation-texte"),
      modaleAnnuler: texte("#modal-confirmation-annuler"),
      modaleConfirmer: texte("#modal-confirmation-confirmer"),

      selectDifficulte: texte("#select-difficulte"),
      btnNouvellePartie: texte("#btn-nouvelle-partie"),
      meilleursScoresAccueil: texte("#meilleurs-scores-accueil"),
      btnRegles: texte("#btn-regles"),
      btnLexiqueAccueil: texte("#btn-lexique-accueil"),

      infoTour: texte("#info-tour"),
      infoPhase: texte("#info-phase"),
      infoDifficulte: texte("#info-difficulte"),
      infoXp: texte("#info-xp"),
      btnLexiqueJeu: texte("#btn-lexique-jeu"),
      btnQuitterOrdinateur: texte("#btn-quitter-ordinateur"),
      btnAccueilJeu: texte("#btn-accueil-jeu"),

      hudFps: texte("#hud-fps"),
      hudTour: texte("#hud-tour"),
      hudBudget: texte("#hud-budget"),
      hudZone: texte("#hud-zone"),
      hudObjectif: texte("#hud-objectif"),
      hudPointerHint: texte("#hud-pointer-hint"),
      hudViseur: texte("#hud-viseur"),
      hudInteraction: texte("#hud-interaction"),
      hudInteractNom: texte("#hud-interact-nom"),
      hudInteractBadge: texte("#hud-interact-badge"),
      hudInteractPrompt: texte("#hud-interact-prompt"),
      hudInteractDetail: texte("#hud-interact-detail"),

      pauseOverlay: texte("#pause-overlay"),
      pauseQualite: texte("#pause-qualite"),
      pauseVolume: texte("#pause-volume"),
      pauseVolumeVal: texte("#pause-volume-val"),
      pauseMuet: texte("#pause-muet"),
      pauseSensibilite: texte("#pause-sensibilite"),
      pauseSensibiliteVal: texte("#pause-sensibilite-val"),
      pauseInverserY: texte("#pause-inverser-y"),
      pauseFov: texte("#pause-fov"),
      pauseFovVal: texte("#pause-fov-val"),
      pauseHeadbob: texte("#pause-headbob"),
      pauseDevMode: texte("#pause-devmode"),
      devPanel: texte("#dev-panel"),
      btnDevBlackHat: texte("#btn-dev-blackhat"),
      btnDevSrCables: texte("#btn-dev-sr-cables"),
      btnDevSrParts: texte("#btn-dev-sr-parts"),
      btnDevSrReboot: texte("#btn-dev-sr-reboot"),
      btnDevSrThermal: texte("#btn-dev-sr-thermal"),
      btnPauseReprendre: texte("#btn-pause-reprendre"),
      btnPauseRegles: texte("#btn-pause-regles"),
      btnPauseLexique: texte("#btn-pause-lexique"),
      btnPauseQuitter: texte("#btn-pause-quitter"),

      selectQualite: texte("#select-qualite"),
      accueilVolume: texte("#accueil-volume"),
      accueilVolumeVal: texte("#accueil-volume-val"),
      accueilMuet: texte("#accueil-muet"),
      accueilSensibilite: texte("#accueil-sensibilite"),
      accueilSensibiliteVal: texte("#accueil-sensibilite-val"),
      accueilInverserY: texte("#accueil-inverser-y"),
      accueilFov: texte("#accueil-fov"),
      accueilFovVal: texte("#accueil-fov-val"),
      accueilHeadbob: texte("#accueil-headbob"),
      accueilDevMode: texte("#accueil-devmode"),

      barreDisponibilite: texte("#barre-disponibilite"),
      valeurDisponibilite: texte("#valeur-disponibilite"),
      barreIntegrite: texte("#barre-integrite"),
      valeurIntegrite: texte("#valeur-integrite"),
      barreConfidentialite: texte("#barre-confidentialite"),
      valeurConfidentialite: texte("#valeur-confidentialite"),
      valeurBudget: texte("#valeur-budget"),
      listeProtectionsPossedees: texte("#liste-protections-possedees"),
      infraServeur: texte("#infra-serveur"),
      infraBdd: texte("#infra-bdd"),
      infraCadenas: texte("#infra-cadenas"),

      evenementTitre: texte("#evenement-titre"),
      evenementAxeBadge: texte("#evenement-axe-badge"),
      evenementDifficulteBadge: texte("#evenement-difficulte-badge"),
      evenementDescription: texte("#evenement-description"),
      evenementIndicateurs: texte("#evenement-indicateurs"),
      listeDecisions: texte("#liste-decisions"),
      panneauResultat: texte("#panneau-resultat"),
      resultatQualiteBadge: texte("#resultat-qualite-badge"),
      resultatExplicationDecision: texte("#resultat-explication-decision"),
      resultatExplicationPedagogique: texte("#resultat-explication-pedagogique"),
      resultatEffets: texte("#resultat-effets"),
      btnTourSuivant: texte("#btn-tour-suivant"),

      listeBoutique: texte("#liste-boutique"),
      listeJournal: texte("#liste-journal"),

      resultatStatut: texte("#resultat-statut"),
      resultatScoreBloc: texte("#resultat-score-bloc"),
      resultatCauseDefaite: texte("#resultat-cause-defaite"),
      resultatScore: texte("#resultat-score"),
      resultatGrade: texte("#resultat-grade"),
      resultatXpFinal: texte("#resultat-xp-final"),
      resultatBudgetFinal: texte("#resultat-budget-final"),
      resultatDisponibiliteFinale: texte("#resultat-disponibilite-finale"),
      resultatIntegriteFinale: texte("#resultat-integrite-finale"),
      resultatConfidentialiteFinale: texte("#resultat-confidentialite-finale"),
      resultatBilanAxes: texte("#resultat-bilan-axes"),
      btnRejouer: texte("#btn-rejouer"),
      btnAccueilResultat: texte("#btn-accueil-resultat"),

      lexiqueRecherche: texte("#lexique-recherche"),
      listeLexique: texte("#liste-lexique"),
      btnRetourLexique: texte("#btn-retour-lexique"),
      btnRetourRegles: texte("#btn-retour-regles"),
    };

    const preferences = CD.Moteur.obtenirPreferences();
    if (preferences.difficulte) elements.selectDifficulte.value = preferences.difficulte;
    const initPrefs = {
      qualite: preferences.qualite || "moyen",
      volume: preferences.volume !== undefined ? preferences.volume : 50,
      muet: Boolean(preferences.muet),
      sensibilite: preferences.sensibilite !== undefined ? preferences.sensibilite : 1.0,
      inverserY: Boolean(preferences.inverserY),
      fov: preferences.fov !== undefined ? preferences.fov : 70,
      headBob: preferences.headBob !== undefined ? Boolean(preferences.headBob) : true,
      devMode: Boolean(preferences.devMode),
    };

    function applyToControls(p) {
      elements.selectQualite.value = p.qualite;
      elements.pauseQualite.value = p.qualite;
      elements.accueilVolume.value = p.volume;
      elements.pauseVolume.value = p.volume;
      elements.accueilVolumeVal.textContent = p.volume + " %";
      elements.pauseVolumeVal.textContent = p.volume + " %";
      elements.accueilMuet.checked = p.muet;
      elements.pauseMuet.checked = p.muet;

      const sensInt = Math.round(p.sensibilite * 100);
      elements.accueilSensibilite.value = sensInt;
      elements.pauseSensibilite.value = sensInt;
      elements.accueilSensibiliteVal.textContent = p.sensibilite.toFixed(1);
      elements.pauseSensibiliteVal.textContent = p.sensibilite.toFixed(1);

      elements.accueilInverserY.checked = p.inverserY;
      elements.pauseInverserY.checked = p.inverserY;
      elements.accueilFov.value = p.fov;
      elements.pauseFov.value = p.fov;
      elements.accueilFovVal.textContent = p.fov + "°";
      elements.pauseFovVal.textContent = p.fov + "°";
      elements.accueilHeadbob.checked = p.headBob;
      elements.pauseHeadbob.checked = p.headBob;
      elements.accueilDevMode.checked = p.devMode;
      elements.pauseDevMode.checked = p.devMode;
      if (elements.devPanel) elements.devPanel.hidden = !p.devMode;
    }

    function readFromSource(source) {
      const fromPause = source === "pause";
      return {
        qualite: fromPause ? elements.pauseQualite.value : elements.selectQualite.value,
        volume: Number(fromPause ? elements.pauseVolume.value : elements.accueilVolume.value),
        muet: fromPause ? elements.pauseMuet.checked : elements.accueilMuet.checked,
        sensibilite:
          Number(fromPause ? elements.pauseSensibilite.value : elements.accueilSensibilite.value) / 100,
        inverserY: fromPause ? elements.pauseInverserY.checked : elements.accueilInverserY.checked,
        fov: Number(fromPause ? elements.pauseFov.value : elements.accueilFov.value),
        headBob: fromPause ? elements.pauseHeadbob.checked : elements.accueilHeadbob.checked,
        devMode: fromPause ? elements.pauseDevMode.checked : elements.accueilDevMode.checked,
      };
    }

    function onControlChanged(source) {
      const next = readFromSource(source);
      applyToControls(next);
      if (rappels.onChangerParametres) rappels.onChangerParametres(next);
    }

    applyToControls(initPrefs);

    [
      elements.selectQualite,
      elements.accueilMuet,
      elements.accueilInverserY,
      elements.accueilHeadbob,
      elements.accueilDevMode,
    ].forEach(function (el) {
      el.addEventListener("change", function () {
        onControlChanged("accueil");
      });
    });
    [elements.accueilVolume, elements.accueilSensibilite, elements.accueilFov].forEach(function (el) {
      el.addEventListener("input", function () {
        onControlChanged("accueil");
      });
    });

    [
      elements.pauseQualite,
      elements.pauseMuet,
      elements.pauseInverserY,
      elements.pauseHeadbob,
      elements.pauseDevMode,
    ].forEach(function (el) {
      el.addEventListener("change", function () {
        onControlChanged("pause");
      });
    });
    [elements.pauseVolume, elements.pauseSensibilite, elements.pauseFov].forEach(function (el) {
      el.addEventListener("input", function () {
        onControlChanged("pause");
      });
    });

    if (elements.btnDevBlackHat) {
      elements.btnDevBlackHat.addEventListener("click", function () {
        if (rappels.onDevTrigger) rappels.onDevTrigger("blackhat");
      });
      elements.btnDevSrCables.addEventListener("click", function () {
        if (rappels.onDevTrigger) rappels.onDevTrigger("sr_cables");
      });
      elements.btnDevSrParts.addEventListener("click", function () {
        if (rappels.onDevTrigger) rappels.onDevTrigger("sr_composants");
      });
      elements.btnDevSrReboot.addEventListener("click", function () {
        if (rappels.onDevTrigger) rappels.onDevTrigger("sr_reboot");
      });
      elements.btnDevSrThermal.addEventListener("click", function () {
        if (rappels.onDevTrigger) rappels.onDevTrigger("sr_thermique");
      });
    }

    elements.btnNouvellePartie.addEventListener("click", function () {
      CD.Save.startFresh(() => rappels.onNouvellePartie(elements.selectDifficulte.value));
    });
    elements.btnRegles.addEventListener("click", function () {
      UI.afficherRegles("ecran-accueil");
    });
    elements.btnLexiqueAccueil.addEventListener("click", function () {
      UI.afficherLexique("ecran-accueil");
    });
    elements.btnRetourRegles.addEventListener("click", function () {
      if (ecranAvantRegles === "pause") {
        UI.masquerEcrans();
        UI.afficherPause();
      } else {
        rappels.onRetourDepuisRegles();
      }
    });
    elements.btnRetourLexique.addEventListener("click", function () {
      if (ecranAvantLexique === "pause") {
        UI.masquerEcrans();
        UI.afficherPause();
      } else {
        basculerEcran(ecranAvantLexique);
      }
    });
    elements.lexiqueRecherche.addEventListener("input", function () {
      rendreLexique(elements.lexiqueRecherche.value);
    });

    elements.btnLexiqueJeu.addEventListener("click", function () {
      UI.afficherLexique("ecran-jeu");
    });
    if (elements.btnQuitterOrdinateur) {
      elements.btnQuitterOrdinateur.addEventListener("click", function () {
        if (rappels.onQuitterOrdinateur) rappels.onQuitterOrdinateur(true);
      });
    }
    elements.btnAccueilJeu.addEventListener("click", function () {
      UI.demanderConfirmation("Sauvegarder la campagne et retourner au lobby ?", function () {
        rappels.onRetourAccueilDepuisJeu();
      });
    });

    elements.btnPauseReprendre.addEventListener("click", function () {
      if (rappels.onReprendrePause) rappels.onReprendrePause();
    });
    elements.btnPauseRegles.addEventListener("click", function () {
      UI.masquerPause();
      UI.afficherRegles("pause");
    });
    elements.btnPauseLexique.addEventListener("click", function () {
      UI.masquerPause();
      UI.afficherLexique("pause");
    });
    elements.btnPauseQuitter.addEventListener("click", function () {
      UI.demanderConfirmation("Sauvegarder la campagne et retourner au lobby ?", function () {
        UI.masquerPause();
        rappels.onRetourAccueilDepuisJeu();
      });
    });
    elements.btnTourSuivant.addEventListener("click", function () {
      rappels.onTourSuivant();
    });

    elements.btnRejouer.addEventListener("click", function () {
      CD.Save.startFresh(() => rappels.onNouvellePartie(elements.selectDifficulte.value));
    });
    elements.btnAccueilResultat.addEventListener("click", function () {
      rappels.onRetourAccueilDepuisResultat();
    });

    elements.modaleAnnuler.addEventListener("click", function () {
      fermerModale(true);
    });
    elements.modaleConfirmer.addEventListener("click", function () {
      const rappel = rappelConfirmation;
      fermerModale(false);
      if (rappel) rappel();
    });
    elements.modale.addEventListener("keydown", function (evenement) {
      if (evenement.key === "Escape") fermerModale(true);
    });

    UI.afficherAccueil();
  };

  CD.UI = UI;
})(window, document);
