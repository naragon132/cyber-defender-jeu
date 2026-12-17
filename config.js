/*
 * CYBER DEFENDER — Security Operations Center
 * config.js — Paramètres généraux, difficulté, valeurs initiales et équilibrage.
 *
 * Règle importante : ce fichier est le SEUL endroit où doivent se trouver les
 * valeurs numériques de réglage du jeu (durées, prix, seuils, formules...).
 * Pour rééquilibrer le jeu, il suffit de modifier les valeurs ci-dessous :
 * aucune autre partie du code n'a besoin d'être touchée.
 *
 * Ce fichier s'attache à un espace de noms commun (CD) afin d'éviter toute
 * variable globale dispersée. Il fonctionne aussi bien dans un navigateur
 * (window) que dans Node.js (globalThis), ce qui permet d'écrire des tests
 * automatisés du moteur de jeu hors navigateur.
 */
(function (global) {
  "use strict";

  const CD = global.CD || {};
  global.CD = CD;

  CD.Config = {
    chateau: {
      prix: { edge: 120, aegis: 105, sand: 160, lens: 75 },
      recharges: { KeyF: 5, KeyC: 8, KeyV: 3, KeyX: 4, KeyL: 6 },
      recompenses: {
        sceau: [65, 40],
        fragment: [35, 15],
        gardien: [18, 8],
        miroir: [48, 22],
        graal: [350, 150],
      },
      portee: 2.38,
      porteeGivre: 3.05,
      protection: 2.25,
      protectionRenforcee: 4,
      scan: 4,
      scanRenforce: 8,
      porteeOnde: 6.7,
      etourdissement: 4.2,
      ralentiSablier: 0.7,
      vitesseRuee: 11,
      dureeRuee: 0.24,
      neutralisation: 3.75,
      neutralisationLongue: 6,
    },
    // Les durées sont exprimées en secondes actives.
    service: {
      duree: 30 * 60,
      premierObjectif: 3,
      objectifMax: 5,
      nuitsCampagne: 3,
      recuperation: 15,
      premierDossier: [185, 380],
      dossierSuivant: [410, 720],
      repitPC: [120, 235],
      visiteInitiale: 0.35,
      arrivee: [24, 78],
      presence: [50, 90],
      absence: [65, 145],
      prixPieces: { psu: 70, hdd: 55, ram: 35, fan: 25, nic: 45 },
      prixEquipements: { cut: 95, probe: 125, guard: 160, pulsar: 240, nocturne: 60 },
      urgenceRelais: 85,
      prolongation: 45,
      primeRelais: 140,
      primeTardive: 70,
      xpRelais: 65,
      primeBaie: 95,
      primeOffice: 50,
      xpOffice: 25,
    },

    // Nombre maximal de dossiers par nuit.
    totalTours: 3,

    // Les trois phases pédagogiques. Chaque tour appartient à une seule phase,
    // qui détermine l'axe pédagogique dans lequel l'événement du tour est pioché.
    phases: [
      { id: 1, debut: 1, fin: 1, nom: "Prévention", axe: "prevention" },
      { id: 2, debut: 2, fin: 2, nom: "Menaces et attaques", axe: "menaces" },
      { id: 3, debut: 3, fin: 3, nom: "Détection et gestion de crise", axe: "detection" },
    ],

    // Nombre d'événements distincts tirés par axe pédagogique pour une partie
    // (1 événement par axe et par nuit).
    evenementsParAxe: 1,

    // Indicateurs de sécurité au lancement d'une partie. Ils restent toujours
    // compris entre 0 et 100 pendant la partie (voir engine.js).
    statsInitiales: {
      disponibilite: 100,
      integrite: 100,
      confidentialite: 100,
    },

    // Les trois niveaux de difficulté proposés au lancement.
    // multiplicateurDegats s'applique UNIQUEMENT aux pertes d'indicateurs :
    // il ne modifie jamais les prix, les gains positifs ou l'expérience gagnée.
    difficulteParDefaut: "normal",
    difficultes: {
      facile: { nom: "Facile", multiplicateurDegats: 0.75, budgetInitial: 1200 },
      normal: { nom: "Normal", multiplicateurDegats: 1, budgetInitial: 1000 },
      expert: { nom: "Expert", multiplicateurDegats: 1.25, budgetInitial: 800 },
    },

    // Expérience attribuée selon la qualité de la décision choisie par le joueur.
    // Centraliser cette règle ici évite de répéter la valeur dans chacun des
    // 45 événements (principe DRY).
    xpParQualite: {
      optimal: 100,
      acceptable: 50,
      mauvais: 0,
    },

    // Allocation versée au joueur à la fin de chaque tour terminé, à condition
    // que la partie ne vienne pas de se terminer par une défaite sur ce tour.
    allocationFinTour: 40,

    // Réduction maximale cumulée que peuvent apporter plusieurs protections
    // appliquées au même dégât (voir engine.js : calculerReductionProtection).
    plafondReductionCumul: 0.7,

    // Formule de score, volontairement simple et modifiable :
    // score = expérience + (moyenne des 3 indicateurs x multiplicateurIndicateurs)
    //                     + (budget restant x multiplicateurBudget)
    score: {
      multiplicateurIndicateurs: 10,
      multiplicateurBudget: 0.1,
    },

    // Grades finaux. Classés du seuil le plus haut au plus bas : le premier
    // seuil atteint par le score l'emporte (voir engine.js : calculerGrade).
    grades: [
      { seuil: 2300, grade: "S" },
      { seuil: 1900, grade: "A" },
      { seuil: 1500, grade: "B" },
      { seuil: 1000, grade: "C" },
      { seuil: 0, grade: "D" },
    ],

    // Clés utilisées pour la sauvegarde locale (voir section 22 du cahier des
    // charges : uniquement meilleurs scores et préférences, aucune donnée
    // personnelle).
    stockage: {
      meilleursScores: "cyberdefender_scores_v5",
      preferences: "cyberdefender_preferences",
    },

    // Paramètres caméra FPS (v3.0)
    camera: {
      sensibiliteDefaut: 1.0,
      sensibiliteBase: 0.0021,
      pitchMaxRad: (89 * Math.PI) / 180,
      fovDefaut: 70,
      fovMin: 60,
      fovMax: 100,
      mouvementTeteDefaut: true,
      inverserYDefaut: false,
      seuilPicSouris: 180,
    },

    // Paramètres centralisés des événements dynamiques (v3.0)
    evenementsDynamiques: {
      blackHat: {
        delaiMin: 340,
        delaiMax: 570,
        cooldownMin: 600,
        cooldownMax: 960,
        dureeMin: 16,
        dureeMax: 26,
        menacesParDifficulte: { facile: 3, normal: 5, expert: 8 },
        bonusBudgetClean: 45,
        xpParMenace: 15,
      },
      serverRepair: {
        delaiMin: 85,
        delaiMax: 165,
        cooldownMin: 180,
        cooldownMax: 300,
        multiplicateurFrequence: { facile: 1.25, normal: 1.0, expert: 0.78 },
        intervallePenalite: 18,
        penaliteDisponibilite: 2,
        recompenseDisponibilite: 12,
        recompenseXp: 60,
      },
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
