/*
 * CYBER DEFENDER — Security Operations Center
 * data.js — Événements, décisions, protections et lexique pédagogique.
 *
 * Règle importante : ce fichier ne contient AUCUNE logique de jeu, seulement
 * des données. Ajouter un nouvel événement ou une nouvelle protection ici ne
 * nécessite aucune modification du moteur (voir README.md pour un exemple).
 *
 * Chaque décision porte un champ "qualite" (optimal | acceptable | mauvais).
 * L'expérience attribuée à une décision découle de cette qualité, via la
 * table CD.Config.xpParQualite (principe DRY : une seule règle d'XP pour
 * les 135 décisions du jeu, au lieu de la répéter partout).
 *
 * Le champ "typeMenace" d'un événement (null, une chaîne, ou un tableau de
 * chaînes) indique quelles protections de la boutique peuvent réduire les
 * pertes causées par ses décisions. "null" signifie qu'aucune protection
 * achetable n'a d'effet sur cet événement : c'est volontaire pour certaines
 * situations (zero-day, espionnage, crise nationale...) où seuls le
 * jugement et l'organisation font la différence, pas un simple achat.
 */
(function (global) {
  "use strict";

  const CD = global.CD || {};
  global.CD = CD;

  CD.Data = {
    // ------------------------------------------------------------------
    // PROTECTIONS (boutique)
    // ------------------------------------------------------------------
    protections: [
      {
        id: "antivirus",
        nom: "Antivirus",
        prix: 120,
        typeMenaceCible: "malware",
        reduction: 0.25,
        description: "Réduit de 25 % les dégâts associés aux logiciels malveillants."
      },
      {
        id: "parefeu",
        nom: "Pare-feu",
        prix: 150,
        typeMenaceCible: "intrusion",
        reduction: 0.2,
        description: "Réduit de 20 % les dégâts associés aux intrusions réseau."
      },
      {
        id: "sauvegardes",
        nom: "Sauvegardes",
        prix: 180,
        typeMenaceCible: "ransomware",
        reduction: 0.4,
        description: "Réduit de 40 % les pertes de disponibilité et d'intégrité liées aux rançongiciels."
      },
      {
        id: "antiddos",
        nom: "Protection anti-DDoS",
        prix: 200,
        typeMenaceCible: "ddos",
        reduction: 0.5,
        description: "Réduit de 50 % les pertes de disponibilité associées aux attaques DDoS."
      },
      {
        id: "sensibilisation",
        nom: "Sensibilisation des utilisateurs",
        prix: 100,
        typeMenaceCible: "ingenierie_sociale",
        reduction: 0.3,
        description: "Réduit de 30 % les dégâts liés aux erreurs humaines et à l'ingénierie sociale."
      },
      {
        id: "ids",
        nom: "Système de détection des intrusions",
        prix: 220,
        typeMenaceCible: "intrusion",
        reduction: 0.25,
        description: "Réduit de 25 % les conséquences des intrusions détectables."
      }
    ],

    // ------------------------------------------------------------------
    // LEXIQUE PÉDAGOGIQUE
    // ------------------------------------------------------------------
    lexique: [
      { terme: "Cybersécurité", categorie: "prevention", definition: "Ensemble des moyens techniques et organisationnels permettant de protéger les systèmes d'information contre les menaces numériques." },
      { terme: "Disponibilité", categorie: "prevention", definition: "Capacité à accéder aux données et aux services au moment où l'on en a besoin." },
      { terme: "Intégrité", categorie: "prevention", definition: "Garantie que les données restent exactes, complètes et non modifiées de manière non autorisée." },
      { terme: "Confidentialité", categorie: "prevention", definition: "Garantie que seules les personnes autorisées peuvent accéder aux informations." },
      { terme: "Management des risques", categorie: "prevention", definition: "Démarche consistant à identifier, évaluer et traiter les risques pesant sur un système d'information." },
      { terme: "Chiffrement", categorie: "prevention", definition: "Transformation de données pour les rendre illisibles sans une clé de déchiffrement." },
      { terme: "Protection technique", categorie: "prevention", definition: "Mesure de sécurité reposant sur des outils, comme un pare-feu ou un antivirus." },
      { terme: "Protection non technique", categorie: "prevention", definition: "Mesure de sécurité reposant sur l'organisation et les comportements humains, comme une procédure ou une formation." },
      { terme: "Sensibilisation des utilisateurs", categorie: "prevention", definition: "Ensemble des actions visant à informer les utilisateurs des bonnes pratiques de sécurité." },
      { terme: "Ingénierie sociale", categorie: "menaces", definition: "Manipulation psychologique visant à pousser une personne à révéler une information ou à réaliser une action." },
      { terme: "Rançongiciel (ransomware)", categorie: "menaces", definition: "Logiciel malveillant qui rend les données illisibles et réclame le paiement d'une rançon pour les débloquer." },
      { terme: "Déni de service (DoS)", categorie: "menaces", definition: "Attaque visant à rendre un service indisponible en le saturant de requêtes." },
      { terme: "Déni de service distribué (DDoS)", categorie: "menaces", definition: "Attaque par déni de service menée simultanément depuis un grand nombre de sources différentes." },
      { terme: "Botnet", categorie: "menaces", definition: "Réseau d'appareils infectés et contrôlés à distance par un attaquant, souvent à l'insu de leurs propriétaires." },
      { terme: "Machine zombie", categorie: "menaces", definition: "Appareil infecté et contrôlé à distance, le plus souvent membre d'un botnet." },
      { terme: "Attaque persistante avancée (APT)", categorie: "menaces", definition: "Attaque discrète et prolongée, menée par un groupe disposant de ressources importantes." },
      { terme: "Hacker", categorie: "menaces", definition: "Terme désignant une personne aux compétences informatiques avancées ; il ne désigne pas systématiquement un individu malveillant." },
      { terme: "Signature d'attaque", categorie: "detection", definition: "Ensemble de caractéristiques connues permettant d'identifier une attaque déjà répertoriée." },
      { terme: "Comportement anormal", categorie: "detection", definition: "Activité qui s'écarte du fonctionnement habituel d'un système et qui peut révéler un incident." },
      { terme: "Faux positif", categorie: "detection", definition: "Alerte de sécurité déclenchée alors qu'aucune menace réelle n'est présente." },
      { terme: "Faux négatif", categorie: "detection", definition: "Menace réelle qui n'a pas été détectée par le système de sécurité." },
      { terme: "Vulnérabilité zero-day", categorie: "detection", definition: "Faille de sécurité inconnue des éditeurs, exploitée avant qu'un correctif n'existe." },
      { terme: "Réponse technique", categorie: "detection", definition: "Ensemble des actions informatiques menées pour contenir et corriger un incident." },
      { terme: "Réponse opérationnelle", categorie: "detection", definition: "Coordination des équipes et des moyens sur le terrain pour gérer un incident." },
      { terme: "Réponse stratégique", categorie: "detection", definition: "Décisions prises au niveau de la direction pour piloter la gestion d'une crise." },
      { terme: "ANSSI", categorie: "detection", definition: "Agence nationale de la sécurité des systèmes d'information, autorité française de référence en cybersécurité." },
      { terme: "Cellule interministérielle de crise", categorie: "detection", definition: "Structure réunissant plusieurs ministères pour coordonner la réponse à une crise majeure." },
      { terme: "Plan Piranet", categorie: "detection", definition: "Plan gouvernemental français organisant la réaction de l'État face à une cyberattaque majeure visant la Nation." },
      { terme: "Asymétrie attaquant-défenseur", categorie: "detection", definition: "Principe selon lequel un attaquant n'a besoin de réussir qu'une seule intrusion, quand les défenseurs doivent se protéger contre toutes." }
    ],

    // ------------------------------------------------------------------
    // ÉVÉNEMENTS (15 par axe, 45 au total)
    // ------------------------------------------------------------------
    evenements: [

      // ===================== AXE 1 : PRÉVENTION =====================
      {
        id: "prev_mots_de_passe", titre: "Mots de passe trop simples", axe: "prevention",
        difficulte: 1, typeMenace: null, indicateursConcernes: ["confidentialite"],
        description: "Un audit interne révèle que plusieurs employés utilisent des mots de passe très simples, parfois identiques d'un compte à l'autre.",
        decisions: [
          { id: "a", texte: "Imposer une politique de mots de passe robustes et déployer un gestionnaire de mots de passe pour toute l'entreprise.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 3 }, impactBudget: -80, explication: "Une politique forte associée à un outil adapté réduit durablement le risque, sans reposer sur la seule bonne volonté des employés." },
          { id: "b", texte: "Envoyer un rappel par email sur les bonnes pratiques de création de mot de passe.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -3 }, impactBudget: -20, explication: "Un simple rappel sensibilise un temps, mais sans contrainte technique les mauvaises habitudes reviennent vite." },
          { id: "c", texte: "Ignorer le signalement : cela n'a jamais posé de problème jusqu'ici.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -20 }, impactBudget: 0, explication: "Des mots de passe faibles restent l'une des portes d'entrée les plus exploitées par les attaquants." }
        ],
        explicationPedagogique: "La confidentialité repose d'abord sur le contrôle des accès : un mot de passe faible annule l'effet de toutes les autres protections techniques."
      },
      {
        id: "prev_mises_a_jour", titre: "Mises à jour en retard", axe: "prevention",
        difficulte: 2, typeMenace: "malware", indicateursConcernes: ["integrite", "disponibilite"],
        description: "Plusieurs postes de travail n'ont pas appliqué les derniers correctifs de sécurité depuis des semaines.",
        decisions: [
          { id: "a", texte: "Planifier le déploiement immédiat des correctifs sur l'ensemble du parc informatique.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -100, explication: "Corriger rapidement les vulnérabilités connues referme la porte avant qu'elle ne soit exploitée." },
          { id: "b", texte: "Mettre à jour uniquement les postes jugés les plus exposés.", qualite: "acceptable", effets: { disponibilite: -4, integrite: -5, confidentialite: 0 }, impactBudget: -36, explication: "Une mise à jour partielle réduit le risque sans le supprimer sur les postes laissés de côté." },
          { id: "c", texte: "Reporter les mises à jour pour ne pas perturber les équipes.", qualite: "mauvais", effets: { disponibilite: -10, integrite: -15, confidentialite: 0 }, impactBudget: 0, explication: "Chaque jour de retard laisse une vulnérabilité connue exploitable par un logiciel malveillant." }
        ],
        explicationPedagogique: "Les mises à jour corrigent des vulnérabilités déjà publiques : les retarder laisse une porte ouverte que des logiciels malveillants savent exploiter."
      },
      {
        id: "prev_chiffrement_portables", titre: "Ordinateurs portables non chiffrés", axe: "prevention",
        difficulte: 3, typeMenace: null, indicateursConcernes: ["confidentialite"],
        description: "Des ordinateurs portables contenant des données clients circulent hors des locaux sans chiffrement du disque.",
        decisions: [
          { id: "a", texte: "Activer le chiffrement intégral du disque sur tous les portables nomades.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 3 }, impactBudget: -120, explication: "Un disque chiffré reste illisible même en cas de perte ou de vol du matériel." },
          { id: "b", texte: "Chiffrer uniquement les portables des commerciaux, les plus souvent en déplacement.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -9 }, impactBudget: -44, explication: "Protéger les appareils les plus exposés réduit le risque sans le couvrir entièrement." },
          { id: "c", texte: "Considérer que le risque de vol est trop faible pour agir.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -31 }, impactBudget: 0, explication: "Un vol ou une simple perte suffit à exposer toutes les données du disque." }
        ],
        explicationPedagogique: "Le chiffrement rend les données illisibles en cas de perte ou de vol du matériel : sans lui, la confidentialité dépend uniquement de la chance."
      },
      {
        id: "prev_droits_acces", titre: "Droits d'accès excessifs", axe: "prevention",
        difficulte: 2, typeMenace: null, indicateursConcernes: ["confidentialite", "integrite"],
        description: "Un audit montre que de nombreux employés disposent de droits d'administrateur dont ils n'ont pas besoin au quotidien.",
        decisions: [
          { id: "a", texte: "Appliquer le principe du moindre privilège et revoir l'ensemble des droits d'accès.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 2 }, impactBudget: -100, explication: "Limiter les droits au strict nécessaire réduit les conséquences possibles d'un compte compromis." },
          { id: "b", texte: "Retirer les droits d'administrateur uniquement aux nouveaux arrivants.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -4, confidentialite: -5 }, impactBudget: -36, explication: "Une correction partielle laisse subsister le risque sur les comptes déjà en place." },
          { id: "c", texte: "Laisser les droits en l'état : cela demande trop de temps à corriger.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -10, confidentialite: -15 }, impactBudget: 0, explication: "Plus un compte a de droits, plus les conséquences sont lourdes s'il est un jour compromis." }
        ],
        explicationPedagogique: "Le principe du moindre privilège limite les conséquences d'une compromission : un compte aux droits restreints cause, au pire, des dégâts restreints."
      },
      {
        id: "prev_wifi_invites", titre: "Réseau Wi-Fi invités non séparé", axe: "prevention",
        difficulte: 1, typeMenace: "intrusion", indicateursConcernes: ["confidentialite", "disponibilite"],
        description: "Le réseau Wi-Fi proposé aux visiteurs n'est pas isolé du réseau interne de l'entreprise.",
        decisions: [
          { id: "a", texte: "Créer un réseau Wi-Fi invité totalement cloisonné du réseau interne.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 2 }, impactBudget: -80, explication: "Un réseau séparé empêche un visiteur, malveillant ou non, d'atteindre les systèmes internes." },
          { id: "b", texte: "Changer simplement le mot de passe du Wi-Fi invité régulièrement.", qualite: "acceptable", effets: { disponibilite: -3, integrite: 0, confidentialite: -4 }, impactBudget: -28, explication: "Changer le mot de passe limite l'accès dans le temps mais ne cloisonne pas les réseaux." },
          { id: "c", texte: "Garder un seul réseau pour tout le monde, c'est plus simple à gérer.", qualite: "mauvais", effets: { disponibilite: -8, integrite: 0, confidentialite: -11 }, impactBudget: 0, explication: "Sans séparation, n'importe quel appareil connecté au Wi-Fi invité peut potentiellement atteindre le réseau interne." }
        ],
        explicationPedagogique: "Un réseau invité non cloisonné transforme un simple accès Wi-Fi en porte d'entrée possible vers les systèmes internes."
      },
      {
        id: "prev_budget_sensibilisation", titre: "Faut-il financer une campagne anti-hameçonnage ?", axe: "prevention",
        difficulte: 3, typeMenace: "ingenierie_sociale", indicateursConcernes: ["confidentialite"],
        description: "La direction demande s'il faut investir dans une campagne de sensibilisation au phishing pour l'ensemble du personnel.",
        decisions: [
          { id: "a", texte: "Financer une campagne complète avec simulations de phishing et formation.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 4 }, impactBudget: -120, explication: "Une formation accompagnée de mises en situation réelles ancre durablement les bons réflexes." },
          { id: "b", texte: "Organiser une seule session d'information générale, moins coûteuse.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -9 }, impactBudget: -44, explication: "Une information ponctuelle sensibilise, mais son effet s'estompe rapidement sans répétition." },
          { id: "c", texte: "Refuser l'investissement : la sensibilisation n'est pas jugée prioritaire.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -31 }, impactBudget: 0, explication: "La majorité des incidents impliquent une erreur humaine qu'une formation aurait pu éviter." }
        ],
        explicationPedagogique: "La protection non technique, comme la sensibilisation, complète les outils techniques : elle agit sur la cause la plus fréquente des incidents, l'erreur humaine."
      },
      {
        id: "prev_sauvegardes_non_testees", titre: "Sauvegardes jamais testées", axe: "prevention",
        difficulte: 3, typeMenace: "ransomware", indicateursConcernes: ["disponibilite", "integrite"],
        description: "Les sauvegardes sont réalisées chaque nuit, mais personne n'a jamais vérifié qu'elles pouvaient réellement être restaurées.",
        decisions: [
          { id: "a", texte: "Organiser un test de restauration complet et documenter la procédure.", qualite: "optimal", effets: { disponibilite: 2, integrite: 2, confidentialite: 0 }, impactBudget: -120, explication: "Seul un test réel garantit qu'une sauvegarde sera utilisable le jour où elle sera nécessaire." },
          { id: "b", texte: "Vérifier rapidement qu'un seul fichier peut être restauré.", qualite: "acceptable", effets: { disponibilite: -5, integrite: -4, confidentialite: 0 }, impactBudget: -44, explication: "Un test partiel rassure sans garantir que l'ensemble du système pourra être restauré." },
          { id: "c", texte: "Faire confiance au système de sauvegarde sans le vérifier.", qualite: "mauvais", effets: { disponibilite: -17, integrite: -14, confidentialite: 0 }, impactBudget: 0, explication: "Une sauvegarde non testée peut se révéler corrompue au pire des moments, lors d'une restauration en urgence." }
        ],
        explicationPedagogique: "Une sauvegarde n'a de valeur que si sa restauration a été vérifiée : sans test, sa fiabilité reste une simple supposition."
      },
      {
        id: "prev_byod", titre: "Appareils personnels sur le réseau", axe: "prevention",
        difficulte: 2, typeMenace: null, indicateursConcernes: ["confidentialite", "disponibilite"],
        description: "Plusieurs employés souhaitent connecter leurs smartphones et ordinateurs personnels au réseau de l'entreprise.",
        decisions: [
          { id: "a", texte: "Mettre en place une politique d'usage encadrée, avec un réseau dédié et des règles claires.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 2 }, impactBudget: -100, explication: "Un cadre clair permet l'usage d'appareils personnels sans perdre le contrôle du réseau." },
          { id: "b", texte: "Autoriser les connexions au cas par cas, sans règle écrite.", qualite: "acceptable", effets: { disponibilite: -4, integrite: 0, confidentialite: -5 }, impactBudget: -36, explication: "Une tolérance informelle laisse place à des pratiques inégales et difficiles à contrôler." },
          { id: "c", texte: "Laisser chacun connecter librement son matériel personnel.", qualite: "mauvais", effets: { disponibilite: -10, integrite: 0, confidentialite: -15 }, impactBudget: 0, explication: "Un appareil personnel échappe totalement au contrôle de l'entreprise et devient un point d'entrée difficile à surveiller." }
        ],
        explicationPedagogique: "Un appareil non maîtrisé par l'entreprise élargit la surface d'attaque sans que l'entreprise puisse en contrôler l'état de sécurité."
      },
      {
        id: "prev_acces_prestataire", titre: "Accès distant demandé par un prestataire", axe: "prevention",
        difficulte: 4, typeMenace: "intrusion", indicateursConcernes: ["confidentialite", "integrite"],
        description: "Un prestataire externe demande un accès distant complet au système d'information pour une opération de maintenance.",
        decisions: [
          { id: "a", texte: "Fournir un accès temporaire, limité au strict nécessaire et surveillé, révoqué après l'intervention.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 3 }, impactBudget: -140, explication: "Un accès limité dans le temps et dans son périmètre réduit fortement le risque en cas de problème chez le prestataire." },
          { id: "b", texte: "Accorder un accès complet mais changer le mot de passe juste après l'intervention.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -6, confidentialite: -7 }, impactBudget: -52, explication: "Changer le mot de passe après coup ne protège pas contre ce qui a pu se produire pendant l'accès complet." },
          { id: "c", texte: "Accorder un accès complet et permanent pour éviter d'y revenir plus tard.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -15, confidentialite: -21 }, impactBudget: 0, explication: "Un accès permanent et complet reste un risque en continu, bien après la fin de l'intervention." }
        ],
        explicationPedagogique: "Un accès externe doit toujours être limité dans le temps et dans son périmètre : la confiance accordée à un tiers ne dispense pas du contrôle."
      },
      {
        id: "prev_mfa", titre: "Authentification à plusieurs facteurs", axe: "prevention",
        difficulte: 3, typeMenace: null, indicateursConcernes: ["confidentialite"],
        description: "La question se pose d'imposer l'authentification à plusieurs facteurs sur les comptes sensibles de l'entreprise.",
        decisions: [
          { id: "a", texte: "Déployer l'authentification à plusieurs facteurs sur tous les comptes sensibles.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 4 }, impactBudget: -120, explication: "Même un mot de passe volé devient inutilisable sans le second facteur d'authentification." },
          { id: "b", texte: "L'activer uniquement sur le compte de la direction.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -9 }, impactBudget: -44, explication: "Protéger un seul compte laisse les autres comptes sensibles exposés au même risque." },
          { id: "c", texte: "Ne rien changer : un mot de passe a toujours suffi jusqu'ici.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -31 }, impactBudget: 0, explication: "Un mot de passe seul reste vulnérable au vol d'identifiants, quelle que soit sa complexité." }
        ],
        explicationPedagogique: "L'authentification à plusieurs facteurs figure parmi les protections les plus efficaces pour un coût de mise en œuvre limité."
      },
      {
        id: "prev_postes_partages", titre: "Session Windows partagée", axe: "prevention",
        difficulte: 1, typeMenace: null, indicateursConcernes: ["confidentialite", "integrite"],
        description: "Plusieurs employés d'un même atelier se connectent avec la même session Windows, sans compte individuel.",
        decisions: [
          { id: "a", texte: "Créer un compte individuel par employé avec verrouillage automatique de session.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -80, explication: "Un compte individuel permet de savoir qui a fait quoi, et un verrouillage automatique limite les accès non désirés." },
          { id: "b", texte: "Demander simplement de verrouiller la session en quittant le poste.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -3, confidentialite: -4 }, impactBudget: -28, explication: "Une consigne non technique dépend entièrement de la discipline de chacun." },
          { id: "c", texte: "Laisser la session ouverte en permanence, c'est plus pratique.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -8, confidentialite: -11 }, impactBudget: 0, explication: "Sans compte individuel, impossible de savoir qui a réalisé une action donnée sur ce poste." }
        ],
        explicationPedagogique: "La traçabilité des actions, rendue possible par des comptes individuels, est une composante essentielle de la sécurité et de la responsabilisation."
      },
      {
        id: "prev_classification_donnees", titre: "Absence de classification des données", axe: "prevention",
        difficulte: 4, typeMenace: null, indicateursConcernes: ["confidentialite"],
        description: "L'entreprise ne distingue pas ses documents publics de ses documents strictement confidentiels : tout est stocké de la même manière.",
        decisions: [
          { id: "a", texte: "Mettre en place une classification des données avec des règles d'accès adaptées à chaque niveau.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 4 }, impactBudget: -140, explication: "Classer les données permet de concentrer les protections les plus strictes là où elles sont réellement nécessaires." },
          { id: "b", texte: "Classer uniquement les documents financiers, jugés les plus sensibles.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -10 }, impactBudget: -52, explication: "Une classification partielle laisse d'autres informations sensibles sans protection adaptée." },
          { id: "c", texte: "Ne rien classer : cela prendrait trop de temps.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -36 }, impactBudget: 0, explication: "Sans classification, les informations les plus sensibles ne sont pas mieux protégées que les autres." }
        ],
        explicationPedagogique: "Classer les données selon leur sensibilité permet d'adapter le niveau de protection à l'importance réelle de chaque information."
      },
      {
        id: "prev_plan_reprise", titre: "Pas de plan de reprise d'activité", axe: "prevention",
        difficulte: 4, typeMenace: null, indicateursConcernes: ["disponibilite"],
        description: "L'entreprise n'a formalisé aucun plan permettant de redémarrer ses services essentiels après un incident majeur.",
        decisions: [
          { id: "a", texte: "Rédiger et tester un plan de reprise d'activité couvrant les services critiques.", qualite: "optimal", effets: { disponibilite: 4, integrite: 0, confidentialite: 0 }, impactBudget: -140, explication: "Un plan testé permet de redémarrer les services essentiels rapidement et sans improvisation." },
          { id: "b", texte: "Rédiger un plan sommaire, sans le tester.", qualite: "acceptable", effets: { disponibilite: -10, integrite: 0, confidentialite: 0 }, impactBudget: -52, explication: "Un plan non testé peut contenir des erreurs qui n'apparaîtront qu'au pire moment." },
          { id: "c", texte: "Considérer qu'on avisera le jour où un incident surviendra.", qualite: "mauvais", effets: { disponibilite: -36, integrite: 0, confidentialite: 0 }, impactBudget: 0, explication: "Improviser une reprise d'activité en pleine crise coûte un temps précieux, souvent démesuré." }
        ],
        explicationPedagogique: "Un plan de reprise d'activité préparé à l'avance permet de retrouver un fonctionnement normal bien plus vite qu'une improvisation en pleine crise."
      },
      {
        id: "prev_licences_expirees", titre: "Logiciels en version non supportée", axe: "prevention",
        difficulte: 2, typeMenace: "malware", indicateursConcernes: ["integrite", "disponibilite"],
        description: "Plusieurs logiciels critiques de l'entreprise utilisent des versions qui ne reçoivent plus aucun correctif de sécurité.",
        decisions: [
          { id: "a", texte: "Migrer les logiciels concernés vers des versions encore maintenues.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -100, explication: "Une version maintenue continue de recevoir des correctifs face aux nouvelles vulnérabilités découvertes." },
          { id: "b", texte: "Isoler ces logiciels sur un réseau séparé en attendant une migration future.", qualite: "acceptable", effets: { disponibilite: -4, integrite: -5, confidentialite: 0 }, impactBudget: -36, explication: "L'isolement réduit l'exposition sans supprimer le problème de fond." },
          { id: "c", texte: "Continuer à les utiliser normalement : ils fonctionnent très bien.", qualite: "mauvais", effets: { disponibilite: -10, integrite: -15, confidentialite: 0 }, impactBudget: 0, explication: "Un logiciel non maintenu accumule des vulnérabilités connues de tous, y compris des attaquants." }
        ],
        explicationPedagogique: "Un logiciel qui ne reçoit plus de correctif devient une faiblesse connue et documentée, de plus en plus facile à exploiter avec le temps."
      },
      {
        id: "prev_revue_annuelle", titre: "Revue annuelle du budget sécurité", axe: "prevention",
        difficulte: 5, typeMenace: null, indicateursConcernes: ["disponibilite", "integrite", "confidentialite"],
        description: "La direction doit décider du niveau d'investissement global en cybersécurité pour l'année à venir.",
        decisions: [
          { id: "a", texte: "Proposer un budget ambitieux couvrant prévention, détection et formation.", qualite: "optimal", effets: { disponibilite: 2, integrite: 2, confidentialite: 2 }, impactBudget: -160, explication: "Un investissement équilibré sur les trois piliers de la sécurité renforce durablement la posture globale de l'entreprise." },
          { id: "b", texte: "Proposer un budget minimal, centré sur les outils déjà en place.", qualite: "acceptable", effets: { disponibilite: -5, integrite: -5, confidentialite: -5 }, impactBudget: -60, explication: "Un budget minimal maintient l'existant mais ne comble aucune des lacunes identifiées." },
          { id: "c", texte: "Proposer de ne rien changer pour ne pas dépasser le budget de l'an dernier.", qualite: "mauvais", effets: { disponibilite: -14, integrite: -14, confidentialite: -14 }, impactBudget: 0, explication: "Un budget figé ne suit pas l'évolution des menaces, qui ne cessent de se perfectionner." }
        ],
        explicationPedagogique: "La cybersécurité est un investissement continu : un budget insuffisant fragilise progressivement les trois piliers de la sécurité."
      },

      // ===================== AXE 2 : MENACES ET CYBERATTAQUES =====================
      {
        id: "men_saturation_serveur", titre: "Saturation du serveur", axe: "menaces",
        difficulte: 1, typeMenace: "ddos", indicateursConcernes: ["disponibilite"],
        description: "Le site de l'entreprise reçoit un nombre inhabituellement élevé de requêtes et devient difficilement accessible.",
        decisions: [
          { id: "a", texte: "Activer la protection anti-DDoS disponible et analyser l'origine du trafic.", qualite: "optimal", effets: { disponibilite: 2, integrite: 0, confidentialite: 0 }, impactBudget: -80, explication: "Filtrer le trafic malveillant à la source est la réponse la plus directe à une saturation volontaire." },
          { id: "b", texte: "Augmenter temporairement les ressources du serveur pour absorber le pic.", qualite: "acceptable", effets: { disponibilite: -4, integrite: 0, confidentialite: 0 }, impactBudget: -28, explication: "Ajouter des ressources atténue le symptôme sans s'attaquer à l'origine du trafic anormal." },
          { id: "c", texte: "Attendre que le trafic redescende de lui-même.", qualite: "mauvais", effets: { disponibilite: -20, integrite: 0, confidentialite: 0 }, impactBudget: 0, explication: "Ne rien faire prolonge l'indisponibilité du service aussi longtemps que l'attaque dure." }
        ],
        explicationPedagogique: "Une attaque par déni de service vise à rendre un service indisponible en le saturant de requêtes : la disponibilité est l'indicateur directement concerné."
      },
      {
        id: "men_rancongiciel", titre: "Rançongiciel", axe: "menaces",
        difficulte: 3, typeMenace: "ransomware", indicateursConcernes: ["disponibilite", "integrite"],
        description: "Plusieurs employés signalent que leurs fichiers sont devenus illisibles et qu'un message réclame le paiement d'une rançon.",
        decisions: [
          { id: "a", texte: "Isoler immédiatement les équipements touchés et préparer une restauration depuis les sauvegardes.", qualite: "optimal", effets: { disponibilite: -4, integrite: -3, confidentialite: 0 }, impactBudget: -120, explication: "L'isolement stoppe la propagation pendant que la restauration permet de retrouver les données sans payer." },
          { id: "b", texte: "Couper temporairement certains services pour limiter la propagation, sans isoler tout de suite.", qualite: "acceptable", effets: { disponibilite: -11, integrite: -9, confidentialite: 0 }, impactBudget: -44, explication: "Une réaction partielle ralentit la propagation mais la laisse se poursuivre un temps." },
          { id: "c", texte: "Payer la rançon pour récupérer les fichiers au plus vite.", qualite: "mauvais", effets: { disponibilite: -14, integrite: -25, confidentialite: 0 }, impactBudget: -250, explication: "Payer ne garantit ni la récupération des données ni l'absence d'une nouvelle attaque, et finance l'activité criminelle." }
        ],
        explicationPedagogique: "Isoler rapidement les équipements limite la propagation d'un rançongiciel ; le paiement d'une rançon reste déconseillé, sans garantie de résultat."
      },
      {
        id: "men_phishing_clique", titre: "Clic sur un lien d'hameçonnage", axe: "menaces",
        difficulte: 1, typeMenace: "ingenierie_sociale", indicateursConcernes: ["confidentialite", "integrite"],
        description: "Un employé signale avoir cliqué sur un lien suspect reçu par email et avoir saisi ses identifiants sur une page inhabituelle.",
        decisions: [
          { id: "a", texte: "Faire changer immédiatement les identifiants concernés et vérifier l'activité du compte.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 1 }, impactBudget: -80, explication: "Changer les identifiants avant qu'ils ne soient exploités empêche l'attaquant d'accéder au compte." },
          { id: "b", texte: "Demander à l'employé de surveiller lui-même son compte dans les jours suivants.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -3, confidentialite: -5 }, impactBudget: -28, explication: "Une simple surveillance par l'utilisateur peut laisser passer une activité suspecte." },
          { id: "c", texte: "Ne rien faire : l'employé dit ne pas avoir remarqué de problème ensuite.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -8, confidentialite: -13 }, impactBudget: 0, explication: "Des identifiants volés peuvent être exploités discrètement, bien après le signalement initial." }
        ],
        explicationPedagogique: "Un signalement rapide permet de limiter les conséquences d'une erreur humaine, qui reste l'un des vecteurs d'attaque les plus courants."
      },
      {
        id: "men_infection_malware", titre: "Infection par un logiciel malveillant", axe: "menaces",
        difficulte: 2, typeMenace: "malware", indicateursConcernes: ["integrite", "disponibilite"],
        description: "Un poste de travail se comporte anormalement lentement et lance des processus inconnus en arrière-plan.",
        decisions: [
          { id: "a", texte: "Isoler le poste du réseau et lancer une analyse antivirus complète.", qualite: "optimal", effets: { disponibilite: 1, integrite: 2, confidentialite: 0 }, impactBudget: -100, explication: "Isoler le poste avant d'agir empêche le logiciel malveillant de se propager au reste du réseau." },
          { id: "b", texte: "Redémarrer simplement le poste en espérant que cela règle le problème.", qualite: "acceptable", effets: { disponibilite: -4, integrite: -5, confidentialite: 0 }, impactBudget: -36, explication: "Un redémarrage peut masquer temporairement les symptômes sans supprimer la cause." },
          { id: "c", texte: "Laisser l'employé continuer à travailler normalement sur ce poste.", qualite: "mauvais", effets: { disponibilite: -10, integrite: -15, confidentialite: 0 }, impactBudget: 0, explication: "Un poste infecté laissé en activité peut contaminer d'autres équipements connectés au même réseau." }
        ],
        explicationPedagogique: "Isoler un poste infecté avant d'agir est une règle de base de la réponse technique face à un logiciel malveillant."
      },
      {
        id: "men_ddos_distribue", titre: "Attaque DDoS distribuée", axe: "menaces",
        difficulte: 3, typeMenace: "ddos", indicateursConcernes: ["disponibilite"],
        description: "Le trafic anormal provient cette fois de milliers d'adresses IP différentes à travers le monde, rendant le filtrage plus complexe qu'un simple pic de charge.",
        decisions: [
          { id: "a", texte: "Activer la protection anti-DDoS et répartir le trafic sur plusieurs points d'entrée.", qualite: "optimal", effets: { disponibilite: 3, integrite: 0, confidentialite: 0 }, impactBudget: -120, explication: "Répartir et filtrer le trafic à grande échelle est nécessaire face à une attaque provenant de milliers de sources." },
          { id: "b", texte: "Bloquer manuellement les adresses IP les plus actives, une par une.", qualite: "acceptable", effets: { disponibilite: -8, integrite: 0, confidentialite: 0 }, impactBudget: -44, explication: "Bloquer au cas par cas reste très lent face à des milliers de sources simultanées." },
          { id: "c", texte: "Tenter d'augmenter les ressources serveur sans traiter la cause du problème.", qualite: "mauvais", effets: { disponibilite: -31, integrite: 0, confidentialite: 0 }, impactBudget: -30, explication: "Ajouter des ressources sans filtrer le trafic malveillant ne suffit généralement pas à stopper une attaque distribuée." }
        ],
        explicationPedagogique: "Une attaque distribuée (DDoS) provient d'un grand nombre de sources à la fois : elle nécessite des outils de filtrage adaptés, pas seulement davantage de ressources."
      },
      {
        id: "men_botnet", titre: "Détection d'un botnet interne", axe: "menaces",
        difficulte: 3, typeMenace: "malware", indicateursConcernes: ["integrite", "disponibilite"],
        description: "Plusieurs postes de l'entreprise échangent un trafic réseau suspect avec des serveurs inconnus à l'étranger, signe probable d'un botnet.",
        decisions: [
          { id: "a", texte: "Isoler les postes concernés, identifier le logiciel malveillant responsable et le supprimer.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -120, explication: "Supprimer la cause de l'infection empêche les postes de continuer à agir comme des machines zombies." },
          { id: "b", texte: "Bloquer uniquement le trafic vers les serveurs identifiés comme suspects.", qualite: "acceptable", effets: { disponibilite: -5, integrite: -6, confidentialite: 0 }, impactBudget: -44, explication: "Bloquer le trafic limite les échanges mais laisse le logiciel malveillant actif sur les postes." },
          { id: "c", texte: "Ignorer le signalement : les postes fonctionnent normalement par ailleurs.", qualite: "mauvais", effets: { disponibilite: -13, integrite: -18, confidentialite: 0 }, impactBudget: 0, explication: "Des machines zombies actives peuvent être utilisées pour attaquer d'autres cibles sans que l'entreprise le sache." }
        ],
        explicationPedagogique: "Un poste intégré à un botnet (« machine zombie ») est contrôlé à distance à l'insu de son propriétaire, souvent pour attaquer d'autres cibles."
      },
      {
        id: "men_tentative_intrusion", titre: "Tentatives de connexion suspectes", axe: "menaces",
        difficulte: 2, typeMenace: "intrusion", indicateursConcernes: ["confidentialite", "integrite"],
        description: "Le pare-feu enregistre de nombreuses tentatives de connexion échouées depuis une même adresse IP inconnue.",
        decisions: [
          { id: "a", texte: "Bloquer l'adresse à l'origine des tentatives et renforcer la surveillance du pare-feu.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 2 }, impactBudget: -100, explication: "Bloquer la source stoppe immédiatement les tentatives et prévient une intrusion future." },
          { id: "b", texte: "Surveiller la situation sans bloquer l'adresse pour l'instant.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -4, confidentialite: -5 }, impactBudget: -36, explication: "Une simple surveillance laisse la possibilité à l'attaquant de poursuivre ses tentatives." },
          { id: "c", texte: "Ne pas s'en inquiéter : ces tentatives ont toutes échoué jusqu'ici.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -10, confidentialite: -15 }, impactBudget: 0, explication: "Des tentatives répétées, même échouées, indiquent souvent la préparation d'une intrusion plus sérieuse." }
        ],
        explicationPedagogique: "Un pare-feu bien surveillé permet de détecter et de bloquer une tentative d'intrusion réseau avant qu'elle n'aboutisse."
      },
      {
        id: "men_identifiants_voles", titre: "Identifiants retrouvés dans une fuite publique", axe: "menaces",
        difficulte: 2, typeMenace: "intrusion", indicateursConcernes: ["confidentialite"],
        description: "Une recherche montre que des identifiants professionnels de l'entreprise circulent dans une fuite de données publiée après le piratage d'un service tiers.",
        decisions: [
          { id: "a", texte: "Forcer le changement immédiat des mots de passe concernés et vérifier les connexions récentes.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 3 }, impactBudget: -100, explication: "Changer les identifiants compromis empêche leur réutilisation, qu'elle soit déjà en cours ou à venir." },
          { id: "b", texte: "Prévenir les employés concernés et leur demander de changer leur mot de passe.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -7 }, impactBudget: -36, explication: "Laisser l'initiative aux employés retarde la correction et dépend de leur réactivité." },
          { id: "c", texte: "Ne rien faire : la fuite concerne un service externe, pas l'entreprise elle-même.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -25 }, impactBudget: 0, explication: "La réutilisation d'un même mot de passe sur plusieurs services transforme une fuite externe en risque direct pour l'entreprise." }
        ],
        explicationPedagogique: "Des identifiants divulgués lors du piratage d'un service tiers restent dangereux s'ils sont réutilisés ailleurs, y compris pour l'entreprise."
      },
      {
        id: "men_defacement", titre: "Défiguration du site web", axe: "menaces",
        difficulte: 2, typeMenace: "intrusion", indicateursConcernes: ["integrite", "disponibilite"],
        description: "La page d'accueil du site de l'entreprise a été remplacée par un message revendiqué par un attaquant.",
        decisions: [
          { id: "a", texte: "Mettre le site hors ligne, restaurer une version saine et corriger la faille exploitée.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -100, explication: "Corriger la faille d'origine, en plus de restaurer le site, évite que l'attaque ne se reproduise immédiatement." },
          { id: "b", texte: "Remettre rapidement l'ancienne page sans chercher la faille utilisée.", qualite: "acceptable", effets: { disponibilite: -4, integrite: -6, confidentialite: 0 }, impactBudget: -36, explication: "Restaurer l'apparence du site sans corriger la faille laisse la porte ouverte à une nouvelle attaque." },
          { id: "c", texte: "Laisser le site tel quel, le temps de trouver quelqu'un pour s'en occuper.", qualite: "mauvais", effets: { disponibilite: -13, integrite: -15, confidentialite: 0 }, impactBudget: 0, explication: "Un site défiguré nuit à l'image de l'entreprise tant qu'il reste visible en l'état." }
        ],
        explicationPedagogique: "Corriger uniquement les conséquences visibles d'une intrusion, sans traiter la faille d'origine, expose à la même attaque dans un futur proche."
      },
      {
        id: "men_espionnage", titre: "Transferts inhabituels de documents", axe: "menaces",
        difficulte: 4, typeMenace: "espionnage", indicateursConcernes: ["confidentialite"],
        description: "Le système repère des transferts inhabituels de documents confidentiels vers un compte personnel, en dehors des horaires de travail.",
        decisions: [
          { id: "a", texte: "Lancer une investigation interne formelle et restreindre immédiatement l'accès aux documents concernés.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 3 }, impactBudget: -140, explication: "Restreindre l'accès pendant l'investigation limite l'ampleur possible d'une fuite en cours." },
          { id: "b", texte: "Demander simplement des explications à la personne concernée.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -9 }, impactBudget: -52, explication: "Une simple discussion ne permet ni de confirmer ni d'écarter réellement le risque." },
          { id: "c", texte: "Considérer qu'il s'agit sûrement d'une erreur, sans chercher plus loin.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -36 }, impactBudget: 0, explication: "Ignorer un signe d'exfiltration laisse le temps à une fuite de données de se poursuivre, voire de s'aggraver." }
        ],
        explicationPedagogique: "L'espionnage industriel vise à obtenir des informations sensibles au profit d'un tiers : sa discrétion le rend difficile à repérer sans vigilance constante."
      },
      {
        id: "men_chaine_approvisionnement", titre: "Logiciel tiers compromis", axe: "menaces",
        difficulte: 4, typeMenace: "malware", indicateursConcernes: ["integrite", "disponibilite"],
        description: "L'éditeur d'un logiciel utilisé par l'entreprise annonce qu'une mise à jour récente de son produit contenait un code malveillant.",
        decisions: [
          { id: "a", texte: "Désinstaller la mise à jour concernée sur tous les postes et vérifier l'absence de compromission.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -140, explication: "Agir sur l'ensemble du parc dès l'annonce limite le temps d'exposition au code malveillant." },
          { id: "b", texte: "Désinstaller la mise à jour uniquement sur les postes jugés critiques.", qualite: "acceptable", effets: { disponibilite: -5, integrite: -7, confidentialite: 0 }, impactBudget: -52, explication: "Une correction partielle laisse d'autres postes exposés au même code malveillant." },
          { id: "c", texte: "Attendre les instructions de l'éditeur avant d'agir.", qualite: "mauvais", effets: { disponibilite: -15, integrite: -21, confidentialite: 0 }, impactBudget: 0, explication: "Attendre sans agir prolonge l'exposition pendant que le code malveillant reste actif sur le parc informatique." }
        ],
        explicationPedagogique: "Une attaque par la chaîne d'approvisionnement compromet un fournisseur de confiance pour atteindre ensuite tous ses clients en une seule fois."
      },
      {
        id: "men_cryptojacking", titre: "Processeurs anormalement sollicités", axe: "menaces",
        difficulte: 1, typeMenace: "malware", indicateursConcernes: ["disponibilite"],
        description: "Plusieurs serveurs tournent en permanence à pleine charge sans raison métier apparente, ralentissant les services de l'entreprise.",
        decisions: [
          { id: "a", texte: "Identifier et supprimer le programme de minage de cryptomonnaie installé à l'insu de l'entreprise.", qualite: "optimal", effets: { disponibilite: 2, integrite: 0, confidentialite: 0 }, impactBudget: -80, explication: "Supprimer le programme responsable fait disparaître la cause réelle du ralentissement." },
          { id: "b", texte: "Redémarrer les serveurs concernés sans rechercher la cause exacte.", qualite: "acceptable", effets: { disponibilite: -4, integrite: 0, confidentialite: 0 }, impactBudget: -28, explication: "Un redémarrage peut soulager temporairement la charge, sans empêcher le programme de redémarrer aussi." },
          { id: "c", texte: "Ajouter des serveurs supplémentaires pour compenser la lenteur.", qualite: "mauvais", effets: { disponibilite: -20, integrite: 0, confidentialite: 0 }, impactBudget: -60, explication: "Ajouter des ressources sans traiter la cause ne fait qu'augmenter les coûts, sans résoudre le problème." }
        ],
        explicationPedagogique: "Le cryptojacking détourne la puissance de calcul de l'entreprise à l'insu de ses responsables, souvent sans autre signe visible qu'un ralentissement général."
      },
      {
        id: "men_fraude_president", titre: "Demande de virement urgent", axe: "menaces",
        difficulte: 4, typeMenace: "ingenierie_sociale", indicateursConcernes: ["confidentialite"],
        description: "Un email, signé du nom du dirigeant de l'entreprise, demande à la comptabilité d'effectuer en urgence et en toute discrétion un virement important.",
        decisions: [
          { id: "a", texte: "Vérifier la demande directement auprès du dirigeant par un autre canal avant tout virement.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 2 }, impactBudget: -140, explication: "Une vérification par un canal indépendant, comme un appel téléphonique, déjoue la grande majorité de ces tentatives." },
          { id: "b", texte: "Demander une confirmation par email avant d'exécuter le virement.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -7 }, impactBudget: -52, explication: "Une confirmation par le même canal que celui utilisé par l'attaquant n'apporte pas de garantie réelle." },
          { id: "c", texte: "Exécuter le virement rapidement pour respecter l'urgence demandée.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -18 }, impactBudget: -400, explication: "L'urgence est précisément le levier utilisé par l'attaquant pour empêcher toute vérification." }
        ],
        explicationPedagogique: "Cette technique d'ingénierie sociale, souvent appelée « fraude au président », joue sur l'urgence et l'autorité : seule une vérification par un canal indépendant permet de la déjouer."
      },
      {
        id: "men_apt_detectee", titre: "Présence prolongée détectée dans le système", axe: "menaces",
        difficulte: 5, typeMenace: "intrusion", indicateursConcernes: ["confidentialite", "integrite"],
        description: "Une analyse approfondie révèle des traces indiquant qu'un groupe d'attaquants sophistiqués est peut-être présent dans le système depuis plusieurs mois, sans avoir déclenché d'alerte.",
        decisions: [
          { id: "a", texte: "Lancer une investigation complète avec un spécialiste externe avant toute action qui alerterait l'attaquant.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 2 }, impactBudget: -160, explication: "Comprendre toute l'étendue de la présence de l'attaquant avant d'agir évite qu'il ne se dissimule plus profondément." },
          { id: "b", texte: "Couper immédiatement tous les accès suspects dès leur détection.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -9, confidentialite: -10 }, impactBudget: -60, explication: "Une coupure précipitée peut alerter un attaquant sophistiqué, qui peut alors effacer ses traces ou se replier ailleurs." },
          { id: "c", texte: "Se contenter de renforcer la surveillance sans action immédiate.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -25, confidentialite: -31 }, impactBudget: 0, explication: "Laisser un groupe d'attaquants présent sans agir leur laisse le temps d'étendre leur accès au système." }
        ],
        explicationPedagogique: "Une attaque persistante avancée (APT) est menée par un groupe disposant de ressources importantes et cherchant à rester indétectable le plus longtemps possible : elle illustre pourquoi aucun outil acheté ne suffit à lui seul face à un attaquant déterminé."
      },
      {
        id: "men_attaque_combinee", titre: "Attaque combinée", axe: "menaces",
        difficulte: 5, typeMenace: ["ingenierie_sociale", "ransomware"], indicateursConcernes: ["disponibilite", "integrite", "confidentialite"],
        description: "Un email d'hameçonnage a permis à un attaquant d'obtenir un premier accès, utilisé ensuite pour déployer un rançongiciel sur plusieurs serveurs.",
        decisions: [
          { id: "a", texte: "Isoler immédiatement les serveurs touchés, couper l'accès initial exploité et lancer la restauration depuis les sauvegardes.", qualite: "optimal", effets: { disponibilite: -5, integrite: -4, confidentialite: -2 }, impactBudget: -160, explication: "Traiter à la fois la cause initiale et sa conséquence empêche l'attaquant de revenir par le même chemin." },
          { id: "b", texte: "Traiter uniquement le rançongiciel sans rechercher comment l'attaquant est entré.", qualite: "acceptable", effets: { disponibilite: -12, integrite: -11, confidentialite: -7 }, impactBudget: -60, explication: "Traiter seulement la conséquence la plus visible laisse la cause initiale intacte." },
          { id: "c", texte: "Redémarrer les serveurs touchés sans isoler ni investiguer.", qualite: "mauvais", effets: { disponibilite: -28, integrite: -25, confidentialite: -17 }, impactBudget: 0, explication: "Redémarrer sans isoler ni investiguer laisse l'attaquant libre de poursuivre son action." }
        ],
        explicationPedagogique: "Une attaque combine souvent plusieurs techniques : traiter seulement la conséquence la plus visible, sans corriger la cause initiale, laisse la porte ouverte à une nouvelle attaque."
      },

      // ===================== AXE 3 : DÉTECTION ET GESTION DE CRISE =====================
      {
        id: "det_faux_positif", titre: "Fausse alerte ou véritable incident ?", axe: "detection",
        difficulte: 1, typeMenace: null, indicateursConcernes: ["disponibilite"],
        description: "Le système de détection signale une activité inhabituelle qui correspond en réalité à une opération de maintenance planifiée mais mal documentée.",
        decisions: [
          { id: "a", texte: "Vérifier rapidement auprès de l'équipe technique avant de prendre une décision.", qualite: "optimal", effets: { disponibilite: 2, integrite: 0, confidentialite: 0 }, impactBudget: -80, explication: "Une vérification rapide évite d'agir inutilement tout en restant prêt si l'alerte s'avérait réelle." },
          { id: "b", texte: "Interrompre temporairement les services concernés par précaution.", qualite: "acceptable", effets: { disponibilite: -7, integrite: 0, confidentialite: 0 }, impactBudget: -28, explication: "Interrompre un service par précaution évite un risque, mais cause une indisponibilité pour rien dans ce cas précis." },
          { id: "c", texte: "Ignorer l'alerte sans vérifier : ce sont probablement encore des faux positifs.", qualite: "mauvais", effets: { disponibilite: -20, integrite: 0, confidentialite: 0 }, impactBudget: 0, explication: "Ignorer systématiquement les alertes fait courir le risque de manquer, un jour, un véritable incident." }
        ],
        explicationPedagogique: "Un faux positif déclenche une alerte sans menace réelle : il doit être vérifié sans excès de précipitation, mais jamais ignoré par principe."
      },
      {
        id: "det_faux_negatif", titre: "Une attaque passée inaperçue", axe: "detection",
        difficulte: 3, typeMenace: null, indicateursConcernes: ["integrite", "confidentialite"],
        description: "En analysant un incident récent, l'équipe découvre qu'une intrusion plus ancienne n'avait jamais été détectée par le système de surveillance.",
        decisions: [
          { id: "a", texte: "Revoir les règles de détection pour couvrir ce type d'attaque et auditer la période concernée.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 2 }, impactBudget: -120, explication: "Corriger la règle de détection manquante évite qu'un même type d'attaque ne passe à nouveau inaperçu." },
          { id: "b", texte: "Corriger uniquement la faille découverte, sans revoir les règles de détection.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -6, confidentialite: -5 }, impactBudget: -44, explication: "Corriger la faille sans revoir la détection laisse la même catégorie d'attaque indétectable à l'avenir." },
          { id: "c", texte: "Considérer l'incident clos puisqu'il appartient au passé.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -17, confidentialite: -14 }, impactBudget: 0, explication: "Ne pas corriger la limite de détection expose à ce qu'une attaque similaire passe de nouveau inaperçue." }
        ],
        explicationPedagogique: "Un faux négatif est une attaque réelle qui n'a pas été détectée : il révèle une limite du système de surveillance qu'il faut corriger."
      },
      {
        id: "det_zero_day", titre: "Vulnérabilité zero-day exploitée", axe: "detection",
        difficulte: 4, typeMenace: null, indicateursConcernes: ["integrite", "disponibilite"],
        description: "Une vulnérabilité jusque-là inconnue, pour laquelle aucun correctif n'existe encore, est activement exploitée sur un logiciel utilisé par l'entreprise.",
        decisions: [
          { id: "a", texte: "Mettre en place des mesures de contournement temporaires et suivre de près les annonces de l'éditeur.", qualite: "optimal", effets: { disponibilite: 0, integrite: 1, confidentialite: 0 }, impactBudget: -140, explication: "Des mesures de contournement réduisent le risque en attendant un correctif, qui n'existe pas encore par définition." },
          { id: "b", texte: "Surveiller la situation sans modifier la configuration en attendant un correctif officiel.", qualite: "acceptable", effets: { disponibilite: -6, integrite: -8, confidentialite: 0 }, impactBudget: -52, explication: "Attendre sans agir laisse la vulnérabilité pleinement exploitable jusqu'à la sortie d'un correctif." },
          { id: "c", texte: "Continuer à utiliser le logiciel normalement en attendant le correctif.", qualite: "mauvais", effets: { disponibilite: -18, integrite: -21, confidentialite: 0 }, impactBudget: 0, explication: "Utiliser normalement un logiciel activement ciblé maximise l'exposition pendant toute la durée de la crise." }
        ],
        explicationPedagogique: "Une vulnérabilité zero-day n'a, par définition, pas encore de correctif : aucune protection achetée ne peut l'empêcher complètement, seules des mesures de contournement limitent le risque."
      },
      {
        id: "det_comportement_anormal", titre: "Comportement réseau inhabituel", axe: "detection",
        difficulte: 2, typeMenace: "intrusion", indicateursConcernes: ["confidentialite"],
        description: "Le système de détection signale qu'un compte se connecte à des horaires inhabituels et consulte des fichiers qu'il ne consulte jamais d'ordinaire.",
        decisions: [
          { id: "a", texte: "Suspendre temporairement le compte et vérifier son activité avec l'utilisateur concerné.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 2 }, impactBudget: -100, explication: "Suspendre le compte le temps de la vérification empêche toute action supplémentaire si le compte est réellement compromis." },
          { id: "b", texte: "Surveiller le compte de plus près sans le suspendre.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -5 }, impactBudget: -36, explication: "Une surveillance renforcée permet de réagir, mais seulement après que d'autres actions ont déjà eu lieu." },
          { id: "c", texte: "Mettre cela sur le compte d'une erreur du système de détection.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -15 }, impactBudget: 0, explication: "Ignorer systématiquement les signaux de détection revient à se priver de toute alerte précoce." }
        ],
        explicationPedagogique: "Un comportement anormal n'est pas une preuve d'attaque, mais un signal à vérifier rapidement avant d'en tirer une conclusion."
      },
      {
        id: "det_triage_alertes", titre: "Trop d'alertes en même temps", axe: "detection",
        difficulte: 1, typeMenace: null, indicateursConcernes: ["integrite", "disponibilite"],
        description: "Le centre opérationnel de sécurité reçoit un grand nombre d'alertes simultanées et doit décider lesquelles traiter en priorité.",
        decisions: [
          { id: "a", texte: "Prioriser les alertes selon leur gravité et les indicateurs qu'elles concernent.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 0 }, impactBudget: -80, explication: "Un triage par gravité concentre les efforts là où le risque réel est le plus élevé." },
          { id: "b", texte: "Traiter les alertes dans l'ordre d'arrivée, sans les prioriser.", qualite: "acceptable", effets: { disponibilite: -4, integrite: -5, confidentialite: 0 }, impactBudget: -28, explication: "Traiter sans prioriser peut retarder la prise en charge d'une alerte réellement critique." },
          { id: "c", texte: "Traiter uniquement la dernière alerte reçue et laisser les autres de côté.", qualite: "mauvais", effets: { disponibilite: -10, integrite: -13, confidentialite: 0 }, impactBudget: 0, explication: "Laisser des alertes de côté sans analyse revient à ignorer des incidents potentiellement graves." }
        ],
        explicationPedagogique: "Toutes les alertes ne se valent pas : un triage par gravité permet de concentrer les efforts là où le risque est le plus élevé."
      },
      {
        id: "det_analyse_journaux", titre: "Analyse des journaux système", axe: "detection",
        difficulte: 1, typeMenace: null, indicateursConcernes: ["integrite"],
        description: "Après un ralentissement inexpliqué, l'équipe doit décider du temps à consacrer à l'analyse des journaux système pour comprendre ce qui s'est passé.",
        decisions: [
          { id: "a", texte: "Analyser en détail les journaux des serveurs concernés sur toute la période du ralentissement.", qualite: "optimal", effets: { disponibilite: 0, integrite: 3, confidentialite: 0 }, impactBudget: -80, explication: "Une analyse complète des journaux permet de comprendre réellement la cause du ralentissement." },
          { id: "b", texte: "Parcourir rapidement les journaux des dernières heures seulement.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -6, confidentialite: 0 }, impactBudget: -28, explication: "Une analyse partielle peut manquer des événements survenus plus tôt dans la période concernée." },
          { id: "c", texte: "Ne pas analyser les journaux : le ralentissement a fini par disparaître de lui-même.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -20, confidentialite: 0 }, impactBudget: 0, explication: "Ne pas comprendre la cause d'un incident empêche de savoir s'il risque de se reproduire." }
        ],
        explicationPedagogique: "Les journaux système conservent la trace des événements passés : une analyse insuffisante laisse passer des signes avant-coureurs d'un futur incident."
      },
      {
        id: "det_signalement_anssi", titre: "Faut-il alerter l'ANSSI ?", axe: "detection",
        difficulte: 4, typeMenace: null, indicateursConcernes: ["disponibilite", "confidentialite"],
        description: "Un incident de sécurité touche plusieurs services critiques de l'entreprise et dépasse les capacités habituelles de l'équipe technique interne.",
        decisions: [
          { id: "a", texte: "Signaler formellement l'incident à l'ANSSI et suivre ses recommandations.", qualite: "optimal", effets: { disponibilite: 3, integrite: 0, confidentialite: 2 }, impactBudget: -140, explication: "L'ANSSI apporte un appui technique et une coordination précieuse face à un incident qui dépasse les capacités internes." },
          { id: "b", texte: "Gérer l'incident en interne tout en informant l'ANSSI de manière informelle.", qualite: "acceptable", effets: { disponibilite: -7, integrite: 0, confidentialite: -6 }, impactBudget: -52, explication: "Une information informelle ne permet pas de bénéficier pleinement de l'appui technique disponible." },
          { id: "c", texte: "Gérer l'incident seul, sans impliquer d'acteur extérieur.", qualite: "mauvais", effets: { disponibilite: -20, integrite: 0, confidentialite: -17 }, impactBudget: 0, explication: "Gérer seul un incident qui dépasse ses capacités internes retarde une réponse efficace." }
        ],
        explicationPedagogique: "L'ANSSI, l'Agence nationale de la sécurité des systèmes d'information, apporte un appui technique lorsqu'un incident dépasse les capacités d'une seule entreprise."
      },
      {
        id: "det_communication_crise", titre: "Communiquer sur une fuite de données", axe: "detection",
        difficulte: 3, typeMenace: null, indicateursConcernes: ["confidentialite"],
        description: "Une fuite de données personnelles de clients a été confirmée et doit être communiquée aux personnes concernées et aux autorités compétentes.",
        decisions: [
          { id: "a", texte: "Informer rapidement et clairement les personnes concernées ainsi que l'autorité compétente, avec les mesures prises.", qualite: "optimal", effets: { disponibilite: 0, integrite: 0, confidentialite: 3 }, impactBudget: -120, explication: "Une communication rapide et transparente limite la perte de confiance et respecte les obligations légales." },
          { id: "b", texte: "Informer uniquement l'autorité compétente, sans communication publique immédiate.", qualite: "acceptable", effets: { disponibilite: 0, integrite: 0, confidentialite: -9 }, impactBudget: -44, explication: "Informer l'autorité sans prévenir les personnes concernées ne couvre qu'une partie de la responsabilité de l'entreprise." },
          { id: "c", texte: "Attendre d'en savoir plus avant de communiquer quoi que ce soit.", qualite: "mauvais", effets: { disponibilite: 0, integrite: 0, confidentialite: -31 }, impactBudget: 0, explication: "Retarder la communication prolonge l'exposition des personnes concernées et peut aggraver la perte de confiance." }
        ],
        explicationPedagogique: "La réponse stratégique à une crise inclut la communication : une transparence rapide limite la perte de confiance et répond aux obligations légales envers les personnes concernées."
      },
      {
        id: "det_isolement_serveur", titre: "Isoler un serveur compromis", axe: "detection",
        difficulte: 3, typeMenace: "intrusion", indicateursConcernes: ["disponibilite", "integrite"],
        description: "Un serveur de production montre des signes clairs de compromission et continue de fonctionner normalement, visible par tous les utilisateurs.",
        decisions: [
          { id: "a", texte: "Isoler immédiatement le serveur du réseau tout en préparant la bascule vers un serveur de secours.", qualite: "optimal", effets: { disponibilite: -3, integrite: 2, confidentialite: 0 }, impactBudget: -120, explication: "Isoler tout en anticipant la continuité du service limite à la fois la propagation et l'impact sur les utilisateurs." },
          { id: "b", texte: "Isoler le serveur sans prévoir de solution de remplacement immédiate.", qualite: "acceptable", effets: { disponibilite: -10, integrite: -6, confidentialite: 0 }, impactBudget: -44, explication: "Isoler sans solution de remplacement stoppe la menace mais interrompt le service plus longtemps que nécessaire." },
          { id: "c", texte: "Laisser le serveur fonctionner le temps de trouver une solution plus tard.", qualite: "mauvais", effets: { disponibilite: -8, integrite: -25, confidentialite: 0 }, impactBudget: 0, explication: "Laisser un serveur compromis actif permet à l'attaquant de poursuivre son action sans être interrompu." }
        ],
        explicationPedagogique: "La réponse technique immédiate consiste à contenir un incident sans attendre, tout en anticipant la continuité du service pour limiter son impact."
      },
      {
        id: "det_exercice_crise", titre: "Organiser un exercice de crise", axe: "detection",
        difficulte: 2, typeMenace: null, indicateursConcernes: ["disponibilite"],
        description: "La direction propose d'organiser un exercice simulé de gestion de crise cyber pour tester la réaction de l'entreprise.",
        decisions: [
          { id: "a", texte: "Organiser un exercice complet impliquant toutes les équipes concernées.", qualite: "optimal", effets: { disponibilite: 4, integrite: 0, confidentialite: 0 }, impactBudget: -100, explication: "Un exercice complet permet de tester les procédures avant un véritable incident, quand les erreurs ne coûtent rien." },
          { id: "b", texte: "Organiser un exercice restreint à l'équipe informatique uniquement.", qualite: "acceptable", effets: { disponibilite: -4, integrite: 0, confidentialite: 0 }, impactBudget: -36, explication: "Un exercice restreint laisse les autres équipes, pourtant concernées par une vraie crise, non préparées." },
          { id: "c", texte: "Reporter l'exercice : l'activité normale de l'entreprise est jugée prioritaire.", qualite: "mauvais", effets: { disponibilite: -25, integrite: 0, confidentialite: 0 }, impactBudget: 0, explication: "Reporter indéfiniment un exercice de préparation laisse l'entreprise non entraînée face à une vraie crise." }
        ],
        explicationPedagogique: "Un exercice de gestion de crise permet de tester les procédures avant un véritable incident, quand les erreurs ne coûtent rien."
      },
      {
        id: "det_cellule_crise", titre: "Cyberattaque d'ampleur nationale", axe: "detection",
        difficulte: 5, typeMenace: null, indicateursConcernes: ["disponibilite", "integrite", "confidentialite"],
        description: "Une cyberattaque touche simultanément plusieurs infrastructures critiques fictives au niveau national, dont certains services de l'entreprise dépendent directement.",
        decisions: [
          { id: "a", texte: "Suivre les consignes de la cellule interministérielle de crise et coordonner la réponse technique, opérationnelle et stratégique en interne.", qualite: "optimal", effets: { disponibilite: 2, integrite: 2, confidentialite: 2 }, impactBudget: -160, explication: "Se rattacher à la coordination nationale permet de bénéficier d'informations et de moyens qu'une entreprise seule n'a pas." },
          { id: "b", texte: "Agir uniquement sur le plan technique, sans suivre la coordination nationale proposée.", qualite: "acceptable", effets: { disponibilite: -10, integrite: -9, confidentialite: -8 }, impactBudget: -60, explication: "Agir seul sur le plan technique ignore les informations et les décisions prises au niveau national." },
          { id: "c", texte: "Continuer à fonctionner normalement en attendant que la situation nationale se résolve d'elle-même.", qualite: "mauvais", effets: { disponibilite: -28, integrite: -25, confidentialite: -22 }, impactBudget: 0, explication: "Ignorer une crise d'ampleur nationale qui touche directement les services dont l'entreprise dépend aggrave sa propre situation." }
        ],
        explicationPedagogique: "Face à une crise majeure, une cellule interministérielle de crise coordonne l'action de l'État au niveau technique, opérationnel et stratégique, avec un rôle de pilotage du Premier ministre."
      },
      {
        id: "det_plan_piranet", titre: "Activation du plan Piranet", axe: "detection",
        difficulte: 5, typeMenace: null, indicateursConcernes: ["disponibilite"],
        description: "Une attaque de grande ampleur contre des infrastructures vitales amène les autorités à envisager l'activation du plan Piranet, auquel l'entreprise pourrait être associée.",
        decisions: [
          { id: "a", texte: "Désigner un interlocuteur dédié et préparer l'entreprise à appliquer les mesures demandées par les autorités.", qualite: "optimal", effets: { disponibilite: 3, integrite: 0, confidentialite: 0 }, impactBudget: -160, explication: "Se préparer à l'avance permet d'appliquer rapidement les mesures demandées si le plan est activé." },
          { id: "b", texte: "Attendre des instructions plus précises avant de préparer quoi que ce soit.", qualite: "acceptable", effets: { disponibilite: -8, integrite: 0, confidentialite: 0 }, impactBudget: -60, explication: "Attendre sans se préparer retarde la capacité de l'entreprise à réagir une fois les instructions reçues." },
          { id: "c", texte: "Considérer que ce plan ne concerne que l'État et non l'entreprise.", qualite: "mauvais", effets: { disponibilite: -28, integrite: 0, confidentialite: 0 }, impactBudget: 0, explication: "Une entreprise liée à des infrastructures sensibles peut être directement concernée par l'activation de ce plan." }
        ],
        explicationPedagogique: "Le plan Piranet organise la réponse de l'État face à une cyberattaque majeure visant la Nation ; une entreprise liée à des infrastructures sensibles peut y être directement associée."
      },
      {
        id: "det_post_mortem", titre: "Analyse après incident", axe: "detection",
        difficulte: 2, typeMenace: null, indicateursConcernes: ["integrite"],
        description: "Un incident vient d'être résolu et l'équipe doit décider du temps à consacrer à son analyse a posteriori.",
        decisions: [
          { id: "a", texte: "Réaliser une analyse complète de l'incident et en tirer des mesures correctives documentées.", qualite: "optimal", effets: { disponibilite: 0, integrite: 3, confidentialite: 0 }, impactBudget: -100, explication: "Une analyse complète permet de comprendre les causes réelles et d'éviter qu'un incident similaire ne se reproduise." },
          { id: "b", texte: "Rédiger un compte-rendu rapide sans analyse approfondie des causes.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -4, confidentialite: 0 }, impactBudget: -36, explication: "Un compte-rendu rapide garde une trace de l'incident, sans en tirer de véritables enseignements." },
          { id: "c", texte: "Passer directement à autre chose : l'incident est réglé.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -13, confidentialite: 0 }, impactBudget: 0, explication: "Ne rien analyser après un incident prive l'entreprise des enseignements qui auraient pu éviter sa répétition." }
        ],
        explicationPedagogique: "Une analyse après incident, ou post-mortem, permet de comprendre les causes réelles d'un incident et d'éviter qu'il ne se reproduise."
      },
      {
        id: "det_surface_attaque", titre: "Audit de la surface d'attaque", axe: "detection",
        difficulte: 3, typeMenace: null, indicateursConcernes: ["confidentialite", "integrite"],
        description: "Un consultant propose de réaliser un audit complet de tous les points d'entrée possibles du système d'information, rappelant qu'un attaquant n'a besoin que d'une seule faille pour réussir.",
        decisions: [
          { id: "a", texte: "Financer l'audit complet et corriger les failles identifiées par ordre de priorité.", qualite: "optimal", effets: { disponibilite: 0, integrite: 2, confidentialite: 2 }, impactBudget: -120, explication: "Un audit complet permet de couvrir l'ensemble des points d'entrée, là où l'attaquant ne cherche qu'une seule faille." },
          { id: "b", texte: "Limiter l'audit aux systèmes jugés les plus visibles depuis l'extérieur.", qualite: "acceptable", effets: { disponibilite: 0, integrite: -5, confidentialite: -6 }, impactBudget: -44, explication: "Un audit partiel laisse des points d'entrée moins visibles, mais potentiellement tout aussi exploitables, non couverts." },
          { id: "c", texte: "Refuser l'audit, jugé trop coûteux pour un bénéfice incertain.", qualite: "mauvais", effets: { disponibilite: 0, integrite: -14, confidentialite: -17 }, impactBudget: 0, explication: "Sans audit, l'entreprise ignore l'étendue réelle de ses points d'entrée possibles." }
        ],
        explicationPedagogique: "Cette situation illustre l'asymétrie entre attaquants et défenseurs : l'attaquant ne doit trouver qu'une seule faille quand les défenseurs doivent toutes les couvrir."
      },
      {
        id: "det_bilan_annuel", titre: "Bilan annuel de gestion de crise", axe: "detection",
        difficulte: 4, typeMenace: null, indicateursConcernes: ["disponibilite", "integrite", "confidentialite"],
        description: "L'année se termine : la direction demande un bilan des incidents traités afin de préparer les priorités de sécurité de l'année suivante.",
        decisions: [
          { id: "a", texte: "Présenter un bilan détaillé par axe pédagogique et proposer des priorités concrètes pour l'année suivante.", qualite: "optimal", effets: { disponibilite: 2, integrite: 2, confidentialite: 2 }, impactBudget: -140, explication: "Un bilan détaillé par axe permet d'orienter précisément les priorités de sécurité de l'année suivante." },
          { id: "b", texte: "Présenter un bilan général, sans proposer de priorités précises.", qualite: "acceptable", effets: { disponibilite: -6, integrite: -6, confidentialite: -6 }, impactBudget: -52, explication: "Un bilan général informe, mais n'aide pas vraiment à choisir où investir en priorité." },
          { id: "c", texte: "Considérer que l'année s'est plutôt bien passée et ne rien changer.", qualite: "mauvais", effets: { disponibilite: -18, integrite: -18, confidentialite: -18 }, impactBudget: 0, explication: "Ne tirer aucun enseignement des incidents de l'année revient à répéter les mêmes erreurs l'année suivante." }
        ],
        explicationPedagogique: "Tirer les enseignements de chaque incident permet d'orienter les priorités de sécurité futures plutôt que de les choisir au hasard."
      }
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
