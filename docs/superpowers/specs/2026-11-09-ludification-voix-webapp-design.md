# CorpusActif : ludification du progrès, aides vocales, webapp Android

Date : 2026-11-09. Statut : brouillon à valider par JF. Rien n'est codé.

## Intention

CorpusActif sert à **étudier et revoir les cours propres à l'élève**, à partir des supports de l'enseignant. Un accompagnant PLAI peut initier l'espace en y déposant les supports à approfondir.

Cible : élèves de fin de primaire et du secondaire, dont des élèves à difficultés de langage ou d'écriture.

Ce lot répond à trois besoins :
1. L'élève doit **sentir qu'il progresse** et savoir que son enseignant ou son accompagnant en tient compte pour l'aider.
2. Chaque **connexion** doit être encouragée, la **maîtrise d'une notion** doit être célébrée.
3. Des élèves doivent pouvoir **écouter** le texte et **dicter** leurs réponses, par une simple coche. L'app doit aussi s'installer sur un GSM Android comme un raccourci.

Ce qui rend l'outil singulier : la progression ne dépend que de **l'élève lui-même**. Il n'y a jamais de classement, de comparaison ni de point accumulé.

## Objectifs, hors-objectifs, anti-objectifs

**Objectifs**
- Cachet « Nème visite » à chaque connexion.
- Retour immédiat quand une notion est maîtrisée (bandeau + petit feu d'artifice).
- Tableau « Mes révisions » : liste des notions du curriculum avec leur statut et la date de maîtrise.
- Coche « Lecture à voix haute » et coche « Dictée ».
- Webapp installable sur Android.

**Hors-objectifs (ne pas construire)**
- Rendu des formules (dérivées, intégrales) : chantier à part.
- Application native.
- Reconnaissance vocale cloud intégrée.
- Vue parent du progrès (« à voir pour les parents »).

**Anti-objectifs (échec même si ça marche techniquement)**
- Tout classement, toute comparaison entre élèves, tout score cumulé visible, toute série à perdre (pas de 🔥, pas de « jours consécutifs »).
- Une animation qui gêne un élève TDAH ou photosensible.
- Une donnée personnelle de plus que le code anonyme.
- Une phrase d'interface fausse (voir « ton enseignant voit tes résultats »).

## Décision prise par JF (2026-11-09) : jauge supprimée

JF a suivi la recommandation ci-dessous : le bandeau « 🎯 Notion maîtrisée » est conservé, la jauge de 3 points est supprimée. « ✅ Juste » est hors lot 1 : aucun signal de réponse juste n'existe dans le modèle (`api/chat.js` n'émet que `[NOTION_SUIVANTE]`, `[INDICE]`, `[RÉPONSE]` ou une relance simple) ; l'ajouter demande un changement du prompt socratique testé sur le vrai modèle, décision reportée à JF.

## Arbitrage de départ (conservé pour mémoire)

La spec `2026-06-06-bookends-ludiques.md` décide : **« Aucun élément visuel de progression pendant la session »**, avec appui RISS : Tricot 1998 (charge extrinsèque), Bofala 2022 et Gernigon 1998 (surjustification : éviter les points visibles en continu).

La demande actuelle ajoute du **retour en direct pendant l'apprentissage**. Les deux ne sont pas compatibles en l'état. Ma recommandation (l'arbitrage est à JF) :
- « ✅ Juste » après une réponse (rétroaction immédiate, appuyée par Tremblay 2025, W4410983326, dans la même spec) : recommandé à l'origine, mais **hors lot 1** (aucun signal de réponse juste dans le modèle, voir la décision ci-dessus).
- **Garder** le bandeau « 🎯 Notion maîtrisée » : il tombe à la frontière entre deux notions, donc pas pendant la tâche cognitive.
- **Supprimer** la jauge de 3 points dans l'en-tête de la maquette : c'est un compteur visible en continu, exactement ce que la spec de juin écarte.

## Contraintes constatées dans le code (2026-11-09)

- **Maîtrise d'une notion** : `corpus_messages.notion_acquired` est un booléen, par message. Aucun historique de « maîtrisée avec indice ». Les « 3 bonnes réponses de suite » de la maquette n'existent pas dans le code : ne pas les créer, c'est le mode socratique qui décide (`api/chat-init.js`, `api/chat.js`).
- **Date de maîtrise** : dérivable du `created_at` du premier message avec `notion_acquired = true` pour ce code, cet espace et ce concept.
- **Activation** : les bilans (rappel, carte de notions) ne s'activent que si l'espace a un curriculum défini par l'enseignant et est en mode socratique (`api/chat-init.js:67`, `Chat.jsx:74`). La ludification suit la même règle.
- **Rappel d'ouverture existant** : carte « Bon retour » dans `ChatMessage.jsx` (`isRecap`), alimentée par `previous_notions` et `last_session_date`. Le tableau « Mes révisions » doit **étendre** cette carte, pas la doubler.
- **Identité de l'élève** : le jeton `/chat/:token` contient parfois le code ; sinon l'élève tape un code libre d'au moins 2 caractères (`Chat.jsx:506`). Rien ne l'authentifie : quiconque tape le code d'un autre voit ses données. Contrainte existante, à ne pas aggraver.
- **Visites** : `corpus_sessions` est créée avec le lien, pas à chaque connexion, donc elle ne compte pas les visites.
- **Base partagée** : toute nouvelle table est préfixée `corpus_`, avec `grant` explicite, RLS, et aucune migration appliquée sans accord de JF.
- **Travail en cours non lié** : `index.html` et `src/main.jsx` ont des modifications non validées (polices, `theme-lettre.css`). Ne pas y toucher.
- **Branding et accessibilité** : teal #0f6e56, orange #f97316, texte 16 px minimum, contraste suffisant. Chaque coche porte un libellé, un exemple et un texte d'aide sur son effet.
- **Sécurité** : aucune clé côté front, aucun `console.log` de données élève.

## Lot 1 : ludification

**Comportement**
1. **Cachet de visite.** À chaque ouverture de la session, un cachet « 3ÈME VISITE » (le texte exact est « 3ème », voulu par JF) tombe comme un tampon, clignote 3 fois (environ 1 s chacune) puis reste fixe. Pas de visite perdue, jamais de pénalité pour une absence.
2. **Visite** = un jour calendaire (fuseau Europe/Brussels) où le code se connecte à l'espace, compté à l'appel de `chat-init`. Choix de l'auteur : nouvelle table `corpus_visits (space_id, learner_code, visit_day)` avec clé unique, insertion « ne rien faire en cas de doublon », puis compte des lignes. **Accord de JF requis avant migration.**
3. **Notion maîtrisée** : quand `notion_acquired` passe à vrai pour une notion, bandeau « 🎯 Notion maîtrisée : <notion>. Ton enseignant le voit dans ton tableau. » et feu d'artifice d'environ 2 s, sans son, qui ne bloque pas l'écran.
4. **Mes révisions** : liste du curriculum avec ✅ Maîtrisée (+ date), 🔄 En cours (messages présents, pas encore maîtrisée), ⚪ À venir (jamais abordée), et une barre « N sur M ». Affichée à l'ouverture (extension de la carte de rappel) et consultable depuis un bouton de l'en-tête.
5. **Mention enseignant** : « Ton enseignant ou ton accompagnant voit tes résultats pour mieux t'aider. Aucun classement. » Constat : `Dashboard.jsx` contient déjà la section « Détail par apprenant » (matrice notion × code, pour le suivi individuel et l'accompagnement PLAI). La mention est donc vraie pour le propriétaire de l'espace ; rien à construire.

**Existant** : « ✅ Juste » est hors lot 1 : aucun signal de réponse juste n'existe dans le modèle (voir le plan). `Chat.jsx:195` calcule déjà en mémoire `mastered` / `acquired_with_hint` par notion pendant la session : le bandeau s'appuie dessus. Choix de l'auteur : pour `acquired_with_hint`, bandeau « ✅ Notion acquise » sans feu d'artifice ; feu d'artifice seulement pour `mastered` (sans indice).

**Visites** (choix de l'auteur) : le jour Europe/Brussels est calculé côté serveur dans `chat-init`. Un code libre non authentifié peut gonfler le compteur d'un autre : accepté, le compteur encourage et n'évalue rien. Migration `corpus_visits` distincte des migrations du lot 2.

**Réduction des animations** : le cachet et le feu d'artifice s'arrêtent si l'appareil demande de réduire les animations ou si la coche « Animations » est décochée. Ils sont remplacés par un affichage fixe.

**Maquette de référence** : `.superpowers/brainstorm/1183-1794216137/content/direct-et-tableau-v2.html` (jetable, à ne pas réutiliser telle quelle).

## Lot 2 : lecture à voix haute et dictée

**Qui active** : tout le monde. L'élève coche lui-même. L'enseignant ou l'accompagnant peut préactiver pour un élève (colonnes sur `corpus_learner_codes`, valeurs par défaut transmises à l'élève par l'API). Le parent, sans compte, coche sur l'appareil. L'état de l'appareil prime sur la valeur du serveur une fois que l'élève a changé le réglage.

**Lecture (T2S)** : via la synthèse vocale du navigateur, locale, voix `fr-BE` si disponible puis `fr-FR`. Coche « Lecture à voix haute » : lit chaque nouveau message de l'IA et ajoute un bouton « Réécouter » par message. Pas de nouvelle donnée envoyée à un tiers.

**Dictée (S2T)** : la reconnaissance vocale native des navigateurs peut envoyer l'audio à Google ou Microsoft, ce qui contredit l'argument RGPD du code anonyme. Décision de JF : **en v1, pas de micro intégré**. La coche « Dictée » affiche un guide court vers la dictée du clavier de l'appareil ou, sur PC, vers VolubilActif lancé avant la séance. Le texte dicté arrive dans la zone de réponse, modifiable avant envoi.

**Périmètre de la préactivation** (choix de l'auteur) : colonnes sur `corpus_learner_codes`, transmission par l'API, et un simple interrupteur par code dans la section « Détail par apprenant » de `Dashboard.jsx`. Migration séparée de `corpus_visits`.

**Hors v1** : micro intégré. Il exigerait de tester le traitement local sur Chrome Android, Edge PC et Safari iPad avec de vrais appareils d'élèves. Non vérifié aujourd'hui.

**Références** (reprises des specs antérieures, validées dans le corpus RISS à l'époque, à revérifier avant d'être écrites dans l'app) : Davodeau 2023 (dumas-05497857, la dictée compense la dysgraphie mais pas la dysorthographie), Laurent 2017 (tel-01989866), Gelin (hal-02798545, hal-03898401 : la reconnaissance vocale se dégrade sur les voix d'enfants).

## Lot 3 : webapp installable sur Android

- Ajouter un manifeste, des icônes carrées 192 et 512 px (le logo PLAI n'est pas carré, ratio d'environ 2,56:1, ne jamais l'étirer), un mode d'affichage autonome et la couleur teal. Constat : aujourd'hui `public/` ne contient ni manifeste ni service worker.
- Le service worker n'est pas nécessaire : l'IA exige une connexion.
- Constat : les liens expirent après 30 jours par défaut (`api/qr.js:13`, `expires_days`).
- **Décision de JF** : durée de vie portée à **60 jours** (au lieu de 30), et lien **réactivable par l'initiateur** de l'espace (enseignant, accompagnant ; les parents seulement si le lot 4 leur donne un accès).
- **Contrainte pour le builder (non vérifiée)** : le jeton est un JWT avec une date d'expiration propre (`api/qr.js`, `setExpirationTime`). Pour qu'une réactivation garde le **même lien**, donc le même raccourci Android, la validation côté serveur doit se fonder sur `corpus_sessions.expires_at` et non sur l'expiration du JWT. À lire dans `api/chat.js` avant de planifier. Si ce n'est pas possible, la réactivation produit un nouveau lien et l'élève doit refaire son raccourci : il faudra le dire à JF.
- La réactivation est une action de l'initiateur dans l'interface d'administration (bouton sur le lien ou le code concerné). Rien n'est réactivable par l'élève.

## Lot 4 : initiation par un accompagnant ou un parent

Lot de cadrage, pas de construction : lire comment un espace est créé et attribué (`Spaces`, RLS `auth.uid() = user_id`) et décrire ce qu'il faut pour qu'un accompagnant PLAI initie l'espace. Les parents sont reportés. Livrable : une courte note avec les écarts et le coût.

## Ce qui reste au builder

- Découpage en tâches, tests (Vitest), choix de l'emplacement exact des composants.
- Nom et forme du bouton d'accès à « Mes révisions ».
- Choix d'implémentation du feu d'artifice (canvas ou CSS), tant que les contraintes d'accessibilité sont tenues.
- Messages d'erreur et textes d'aide des coches, en respectant le guidage contextuel PLAI.

## Ordre

Lot 1, puis lot 2, puis lot 3, puis lot 4. Les lots 1 à 3 sont indépendants du lot 4 (choix de l'auteur) ; si le cadrage du lot 4 modifie les droits RLS, on revoit les lots précédents à ce moment. Le build local (`npx vite build`) passe avant tout push. Test de la génération IA avec `vercel dev`, pas `vite dev`.
