# Ludification du progrès, lot 1 : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Donner à l'élève un cachet « Nème visite » à chaque connexion, un bandeau avec petit feu d'artifice à la maîtrise d'une notion, et un tableau « Mes révisions », sans classement ni comparaison.

**Architecture:** La logique pure (jour Bruxelles, libellé de visite, statuts des notions) vit dans `src/lib/` et se teste en Node. `api/chat-init.js` l'appelle et ajoute `revisions` et `visit_count` à sa réponse. Des composants React petits (cachet, feu d'artifice, bandeau, carte « Mes révisions ») sont branchés dans `Chat.jsx`. Une seule nouvelle table, `corpus_visits`.

**Tech Stack:** React 18, Vite 5, Tailwind v3, Vitest 4 (projets `node` et `pages` jsdom), Supabase v2, fonctions Vercel `api/*.js`.

**Spec:** `docs/superpowers/specs/2026-11-09-ludification-voix-webapp-design.md` (section Lot 1).

## Écart par rapport à la spec, à lire en premier

« ✅ Juste » après chaque réponse n'est **pas dans ce lot**. Constat : le modèle ne renvoie que `[NOTION_SUIVANTE]`, `[INDICE]`, `[RÉPONSE]` ou une relance simple (`api/chat.js:85,116-118`). Aucun signal « réponse juste » n'existe. L'ajouter demande de changer le prompt socratique et de le tester sur le vrai modèle. Ce lot livre le bandeau à la maîtrise (signal `[NOTION_SUIVANTE]` existant). « ✅ Juste » reste une décision de JF pour un lot ultérieur.

## Global Constraints

- Orthographe imposée : « 3ème », « 2ème »…, et « 1ère » pour la première visite. Texte du cachet : « Nème visite » (affiché en capitales par CSS).
- Cachet : tombe comme un tampon (0,35 s), clignote 3 fois d'environ 1,1 s, puis reste fixe. Pas de série, pas de « jours consécutifs », pas de 🔥, aucune pénalité d'absence.
- Feu d'artifice : environ 2 s, sans son, ne bloque pas l'écran (`pointer-events: none`). Uniquement pour une notion maîtrisée **sans indice**.
- Notion acquise avec indice : bandeau « ✅ Notion acquise : <notion> », pas de feu d'artifice. Le message « Tu l'as trouvé toi-même… » existant (`Chat.jsx:227-234`) reste inchangé.
- Animations coupées si `prefers-reduced-motion: reduce` ou si la coche « Animations » est décochée. Réglage mémorisé dans `localStorage`, toujours dans un `try/catch`.
- Mention exacte : « Ton enseignant ou ton accompagnant voit tes résultats pour mieux t'aider. Aucun classement. »
- Aucun classement, aucune comparaison, aucun score cumulé visible.
- Texte des nouveaux composants : 16 px minimum (`text-base`), contraste suffisant. Couleurs via `var(--teal)` et `#f97316`.
- Nouvelle table préfixée `corpus_`, RLS activé, `grant` explicites. **La migration n'est jamais appliquée sans accord de JF.**
- Aucune donnée élève dans un `console.log`. Aucune clé côté front.
- Ne pas toucher à `index.html`, `src/main.jsx`, `src/theme-lettre.css` (travail en cours non lié) ; ne jamais faire `git add .`.
- Commits : message terminé par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Branche `feat/ludification-lot1`, jamais poussée sans accord de JF. `npx vite build` doit passer avant tout push.
- Les imports depuis `api/` vers `src/lib/` portent l'extension `.js`.

## Review Focus

- Élève sans code : pas de visite enregistrée, pas de cachet, pas de plantage (Task 1, Task 4).
- Table `corpus_visits` absente (migration non appliquée) : `chat-init` répond quand même, `visit_count` vaut `null`, pas de cachet (Task 1, Task 4).
- Deux ouvertures le même jour : le numéro de visite ne change pas (Task 1).
- Plus de 1000 messages pour un code : la date de maîtrise ne se perd pas, car elle vient d'une requête limitée aux messages acquis (Task 4).
- Notion renommée ou supprimée par l'enseignant après maîtrise : seules les notions du curriculum actuel apparaissent (Task 3).
- `localStorage` bloqué ou `matchMedia` absent : l'écran s'affiche, animations actives par défaut (Task 5).

## File Structure

- Create `src/lib/visite.js` : `jourBruxelles`, `etiquetteVisite`, `enregistrerVisite`.
- Create `src/lib/revisions.js` : `calculerRevisions`, `marquerMaitrisee`, `compterMaitrisees`.
- Create `supabase/migrations/2026-11-09-visits.sql`.
- Create `src/components/useAnimationsActives.js` : hook et fonctions de réglage.
- Create `src/components/CachetVisite.jsx`, `FeuArtifice.jsx`, `BandeauMaitrise.jsx`, `RevisionsCard.jsx`, avec un `.test.jsx` chacun.
- Modify `api/chat-init.js` (réponse enrichie), `api/chat-init.test.js`.
- Modify `src/index.css` (animations du cachet), `src/pages/learner/Chat.jsx`.
- Create `src/pages/learner/Chat.test.jsx`.

---

### Task 1: Logique des visites

**Files:**
- Create: `src/lib/visite.js`
- Test: `src/lib/visite.test.js`

**Interfaces:**
- Produces: `jourBruxelles(date?: Date): string` (format `YYYY-MM-DD`), `etiquetteVisite(n: number): string | null`, `enregistrerVisite(supabase, { space_id, code, jour }): Promise<number | null>`.

- [ ] **Step 0: Créer la branche** : `git switch -c feat/ludification-lot1`. Les modifications non liées de `index.html` et `src/main.jsx` restent non indexées.
- [ ] **Step 1: Écrire les tests qui échouent** dans `src/lib/visite.test.js` :
  - `jourBruxelles(new Date('2026-11-09T23:30:00Z'))` vaut `'2026-11-10'` (hiver, UTC+1) ; `jourBruxelles(new Date('2026-07-01T22:30:00Z'))` vaut `'2026-07-02'` (été, UTC+2) ; `jourBruxelles(new Date('2026-11-09T10:00:00Z'))` vaut `'2026-11-09'`.
  - `etiquetteVisite` : `1` donne `'1ère'`, `2` donne `'2ème'`, `3` donne `'3ème'`, `21` donne `'21ème'` ; `0`, `1.5`, `NaN`, `-2` donnent `null`.
  - `enregistrerVisite` avec un faux client Supabase (objets simulés par `vi.fn`) : (a) `code` null ou vide : renvoie `null` et `from` n'est jamais appelé ; (b) cas nominal : `upsert` reçoit `{ space_id, learner_code: 'E01', visit_day: '2026-11-09' }` avec les options `{ onConflict: 'space_id,learner_code,visit_day', ignoreDuplicates: true }`, puis le comptage (`select('id', { count: 'exact', head: true })` filtré sur `space_id` et `learner_code`) renvoie `3`, la fonction renvoie `3` ; (c) `upsert` renvoie `{ error }` : renvoie `null` sans lever d'exception ; (d) le comptage renvoie `{ error }` : renvoie `null`.
- [ ] **Step 2: Lancer** `npx vitest run src/lib/visite.test.js`. Attendu : échec (module introuvable).
- [ ] **Step 3: Implémenter** les trois fonctions dans `src/lib/visite.js`. `jourBruxelles` : `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' })`. `enregistrerVisite` ne journalise jamais le code élève.
- [ ] **Step 4: Relancer.** Attendu : tous les tests passent.
- [ ] **Step 5: Commit** : `git add src/lib/visite.js src/lib/visite.test.js` puis `git commit -m "feat: logique des visites (jour Bruxelles, libellé, enregistrement)"`.

---

### Task 2: Migration `corpus_visits` (écrite, pas appliquée)

**Files:**
- Create: `supabase/migrations/2026-11-09-visits.sql`

- [ ] **Step 1: Écrire la migration** avec ce contenu exact, sur le modèle de `2026-08-28-quiz-attempts.sql` (en-tête « À EXÉCUTER MANUELLEMENT dans Supabase → SQL Editor, projet `dfoaumjleqtxjeaplnna`, AVANT déploiement ») :

```sql
create table corpus_visits (
  id uuid primary key default gen_random_uuid(),
  space_id uuid references corpus_spaces on delete cascade not null,
  learner_code text not null,
  visit_day date not null,
  created_at timestamptz default now(),
  unique (space_id, learner_code, visit_day)
);
alter table corpus_visits enable row level security;
create policy "corpus_visits_owner" on corpus_visits
  for select using (space_id in (select id from corpus_spaces where user_id = auth.uid()));
create policy "corpus_visits_service" on corpus_visits
  for insert with check (true);
grant select on public.corpus_visits to authenticated;
grant select, insert, update, delete on public.corpus_visits to service_role;
```

- [ ] **Step 2: Vérifier** : `grep -c "enable row level security" supabase/migrations/2026-11-09-visits.sql` renvoie `1` ; `grep -c "grant" ...` renvoie `2`.
- [ ] **Step 3: Commit** le fichier. **Ne pas l'appliquer.** Dire à JF dans le compte rendu final qu'il l'applique lui-même dans le SQL Editor, ou donne son accord pour que ce soit fait.

---

### Task 3: Statuts des notions

**Files:**
- Create: `src/lib/revisions.js`
- Test: `src/lib/revisions.test.js`

**Interfaces:**
- Produces: type `Revision = { concept: string, statut: 'maitrisee' | 'en_cours' | 'a_venir', maitriseLe: string | null }` ; `calculerRevisions(notions: {concept: string}[], messages: {notion_concept: string, notion_acquired: boolean | null, created_at: string}[]): Revision[]` ; `marquerMaitrisee(revisions: Revision[], concept: string, iso: string): Revision[]` ; `compterMaitrisees(revisions: Revision[]): { maitrisees: number, total: number }`.

- [ ] **Step 1: Écrire les tests** :
  - Ordre et contenu : l'ordre de `notions` est conservé ; un concept sans message est `a_venir` avec `maitriseLe: null` ; un concept avec seulement `notion_acquired: false` ou `null` est `en_cours`.
  - Un concept avec un message `notion_acquired: true` est `maitrisee` ; `maitriseLe` est le **plus ancien** `created_at` parmi les messages acquis.
  - Une maîtrise n'est jamais retirée : acquis puis un message plus récent `false` reste `maitrisee`.
  - Les messages dont le concept n'est pas dans `notions` sont ignorés (notion supprimée ou renommée).
  - `marquerMaitrisee` passe une notion `en_cours` ou `a_venir` à `maitrisee` avec la date donnée, ne change pas la date d'une notion déjà maîtrisée, laisse inchangé un concept inconnu, ne modifie pas le tableau d'entrée.
  - `compterMaitrisees([...])` renvoie `{ maitrisees: 2, total: 4 }` sur le jeu de l'exemple de la spec.
- [ ] **Step 2: Lancer** `npx vitest run src/lib/revisions.test.js`. Attendu : échec.
- [ ] **Step 3: Implémenter** les trois fonctions pures dans `src/lib/revisions.js`.
- [ ] **Step 4: Relancer.** Attendu : réussite.
- [ ] **Step 5: Commit** `src/lib/revisions.js` et son test.

---

### Task 4: `chat-init` renvoie `revisions` et `visit_count`

**Files:**
- Modify: `api/chat-init.js` (bloc `if (nodes.length > 0)`, lignes 76 à 118 environ)
- Test: `api/chat-init.test.js`

**Interfaces:**
- Consumes: `enregistrerVisite`, `jourBruxelles` (Task 1), `calculerRevisions` (Task 3).
- Produces: la réponse 200 du cas « curriculum présent » gagne `revisions: Revision[]` et `visit_count: number | null`. Les autres réponses ne changent pas.

- [ ] **Step 1: Écrire les tests du gestionnaire** dans `api/chat-init.test.js`, avec `vi.mock` sur `@anthropic-ai/sdk`, `@supabase/supabase-js` (client simulé) et `jose` (`jwtVerify` renvoie `{ payload: { space_id: 'S1' } }`), et un objet `res` simulé (`status`, `json`). Cas :
  - Code `E01`, curriculum de 4 notions, messages : 2 notions acquises, 1 notion avec `notion_acquired: false`, 1 sans message, `corpus_visits` renvoyant un comptage de `2` : la réponse contient `visit_count: 2` et `revisions` de statuts `['maitrisee','maitrisee','en_cours','a_venir']`.
  - Sans `learner_code` : `visit_count: null`, tous les statuts `a_venir`, aucun appel à `corpus_visits`.
  - Table `corpus_visits` absente (le client simulé renvoie une erreur sur `corpus_visits`) : statut 200, `visit_count: null`, `revisions` toujours calculées.
  - Les champs existants (`previous_notions`, `last_session_date`, `notions`) sont inchangés.
- [ ] **Step 2: Lancer** `npx vitest run api/chat-init.test.js`. Attendu : les nouveaux cas échouent, les anciens passent.
- [ ] **Step 3: Implémenter** : après la requête existante `prevMsgs`, ajouter une seconde requête limitée aux messages `notion_acquired = true` de ce code et de cet espace (colonnes `notion_concept, created_at`), pour que la date de maîtrise survive à la limite de 1000 lignes. Appeler `enregistrerVisite(supabase, { space_id, code, jour: jourBruxelles() })` seulement si `code` existe. Passer `[...prevMsgs, ...messagesAcquis]` à `calculerRevisions(nodes, …)`. Importer avec l'extension `.js`.
- [ ] **Step 4: Relancer** `npx vitest run api/chat-init.test.js`. Attendu : tout passe.
- [ ] **Step 5: Commit** `api/chat-init.js` et son test.

---

### Task 5: Réglage des animations

**Files:**
- Create: `src/components/useAnimationsActives.js`
- Test: `src/components/useAnimationsActives.test.jsx`

**Interfaces:**
- Produces: `animationsActives({ preferReduit: boolean, reglage: 'on' | 'off' | null }): boolean` ; `lireReglage(storage?): 'on' | 'off' | null` ; `ecrireReglage(on: boolean, storage?): void` ; hook `useAnimationsActives(): { actives: boolean, setActives: (on: boolean) => void }`.

- [ ] **Step 1: Écrire les tests** : `animationsActives` renvoie `false` si `preferReduit` est vrai (quel que soit `reglage`), `false` si `reglage === 'off'`, `true` sinon ; `lireReglage` renvoie `null` quand `getItem` ou le getter de `localStorage` lève une exception ; `ecrireReglage` ne lève jamais ; le hook, rendu avec `renderHook`, renvoie `actives: true` quand `window.matchMedia` n'existe pas et que le stockage est vide, `false` quand le stockage contient `'off'`, et `setActives(false)` écrit `'off'` puis bascule `actives`.
- [ ] **Step 2: Lancer** le fichier. Attendu : échec.
- [ ] **Step 3: Implémenter** dans `src/components/useAnimationsActives.js`. Clé de stockage : `corpusactif.animations`. Le hook lit `matchMedia('(prefers-reduced-motion: reduce)')` seulement si `matchMedia` existe.
- [ ] **Step 4: Relancer.** Attendu : réussite.
- [ ] **Step 5: Commit** les deux fichiers.

---

### Task 6: Cachet de visite et feu d'artifice

**Files:**
- Create: `src/components/CachetVisite.jsx`, `src/components/FeuArtifice.jsx`
- Modify: `src/index.css` (ajouter un bloc `/* Ludification lot 1 */`)
- Test: `src/components/CachetVisite.test.jsx`, `src/components/FeuArtifice.test.jsx`

**Interfaces:**
- Consumes: `etiquetteVisite` (Task 1).
- Produces: `<CachetVisite n={number} anime={boolean} />` ; `<FeuArtifice actif={boolean} duree={number = 2200} onFin={() => void} />`.

- [ ] **Step 1: Écrire les tests** :
  - `CachetVisite` : avec `n={3}` affiche le texte `3ème visite` dans un élément `role="status"` ; avec `n={1}` affiche `1ère visite` ; avec `n={0}` ou `n={null}` ne rend rien ; la classe `cachet-anime` est présente si `anime` est vrai et absente sinon.
  - `FeuArtifice` : avec `actif={false}` ne rend rien et ne programme aucun minuteur ; avec `actif` : rend un `canvas` en `aria-hidden="true"` avec `pointer-events: none` ; ne plante pas quand `getContext` renvoie `null` (cas jsdom) ; appelle `onFin` une seule fois après `duree` ms (minuteurs simulés) ; au démontage annule l'animation sans appeler `onFin`.
- [ ] **Step 2: Lancer** les deux fichiers. Attendu : échec.
- [ ] **Step 3: Implémenter** les deux composants. Cachet : bordure double orange foncé, fond `#fff7ed`, capitales par CSS, rotation de -6 degrés ; les keyframes `tampon` (0,35 s) et `clignote` (1,1 s, 3 répétitions) vont dans `src/index.css`, avec un bloc `@media (prefers-reduced-motion: reduce)` qui supprime l'animation. Feu d'artifice : trois bouquets de particules sur un canvas plein écran, couleurs `#0f6e56`, `#f97316`, `#fbbf24`, `#38bdf8`, `#e879f9`.
- [ ] **Step 4: Relancer.** Attendu : réussite.
- [ ] **Step 5: Commit** les cinq fichiers.

---

### Task 7: Bandeau de maîtrise et carte « Mes révisions »

**Files:**
- Create: `src/components/BandeauMaitrise.jsx`, `src/components/RevisionsCard.jsx`
- Test: `src/components/BandeauMaitrise.test.jsx`, `src/components/RevisionsCard.test.jsx`

**Interfaces:**
- Consumes: `Revision`, `compterMaitrisees` (Task 3), `CachetVisite` (Task 6).
- Produces: `<BandeauMaitrise concept={string} avecIndice={boolean} onFermer={() => void} duree={number = 6000} />` ; `<RevisionsCard revisions={Revision[]} visite={number | null} animationsActives={boolean} onAnimationsChange={(on: boolean) => void} />`.

- [ ] **Step 1: Écrire les tests** :
  - `BandeauMaitrise` : sans indice, affiche `🎯 Notion maîtrisée : Additionner` ; avec indice, affiche `✅ Notion acquise : Additionner` ; `role="status"` ; le texte « Ton enseignant ou ton accompagnant le voit dans ton suivi. » ; `onFermer` est appelé après `duree` ms (minuteurs simulés) et au clic sur le bouton `Fermer`.
  - `RevisionsCard` : liste vide ne rend rien ; pour 4 notions (2 maîtrisées, 1 en cours, 1 à venir) affiche « 2 sur 4 maîtrisées », une barre `role="progressbar"` avec `aria-valuenow` 50, les libellés texte `Maîtrisée`, `En cours`, `À venir` (en plus des pictos ✅ 🔄 ⚪), la date `Maîtrisée le 4 nov.` pour une notion de date `2026-11-04T10:00:00Z` (le test cherche `/4 nov/`) ; la phrase exacte « Ton enseignant ou ton accompagnant voit tes résultats pour mieux t'aider. Aucun classement. » ; la case `Animations` coche selon `animationsActives`, appelle `onAnimationsChange(false)` au clic, avec le texte d'aide « Décoche pour supprimer le cachet qui clignote et le feu d'artifice. » ; `CachetVisite` présent si `visite` n'est pas `null`, absent sinon.
  - Interdits : le texte rendu de `RevisionsCard` ne contient ni `🔥`, ni `série`, ni `points`, et `classement` n'apparaît que dans la phrase de la mention.
- [ ] **Step 2: Lancer** les deux fichiers. Attendu : échec.
- [ ] **Step 3: Implémenter** les deux composants, texte en `text-base` minimum, couleurs `var(--teal)` et `#f97316`. Date formatée avec `toLocaleDateString('fr-BE', { day: 'numeric', month: 'short', timeZone: 'Europe/Brussels' })`.
- [ ] **Step 4: Relancer.** Attendu : réussite.
- [ ] **Step 5: Commit** les quatre fichiers.

---

### Task 8: Brancher dans `Chat.jsx`

**Files:**
- Modify: `src/pages/learner/Chat.jsx` (init lignes 81-111, acquisition lignes 209-241, en-tête ligne 531, rendu des messages lignes 560-585)
- Test: `src/pages/learner/Chat.test.jsx` (nouveau)

**Interfaces:**
- Consumes: `marquerMaitrisee` (Task 3), `useAnimationsActives` (Task 5), `FeuArtifice` (Task 6), `BandeauMaitrise`, `RevisionsCard` (Task 7), champs `revisions` et `visit_count` de `/api/chat-init` (Task 4).

- [ ] **Step 1: Écrire le test d'intégration** `Chat.test.jsx` : `MemoryRouter` sur `/chat/<jeton>`, où le jeton est un faux JWT dont la charge utile (base64url) contient `{ space_id: 'S1', learner_code: 'E01', pedagogical_mode: 'socratique', space_name: 'Fractions' }` ; `fetch` simulé renvoie pour `/api/chat-init` un curriculum de 2 notions, `has_curriculum: true`, `revisions` (1 maîtrisée avec date, 1 à venir) et `visit_count: 3`. Attendu : le bouton `Mes révisions` est présent, la carte affiche `3ème visite` et `1 sur 2 maîtrisées`. Deuxième cas, `visit_count: null` : aucun cachet. Troisième cas, `revisions: []` : ni carte ni bouton `Mes révisions`.
- [ ] **Step 2: Lancer** `npx vitest run src/pages/learner/Chat.test.jsx`. Attendu : échec.
- [ ] **Step 3: Implémenter dans `Chat.jsx`** :
  - états `revisions`, `visite`, `revisionsOuvert` (vrai à l'arrivée des données si `revisions.length > 0`), `bandeau` (`{ concept, avecIndice } | null`), `feu` (booléen) ; hook `useAnimationsActives()`.
  - dans le `.then` de `chat-init` : mémoriser `data.revisions` et `data.visit_count`, et **ne plus injecter** le message `isRecap` (bloc lignes 93-102). La branche `isRecap` de `ChatMessage.jsx` et ses tests restent inchangés (code mort à retirer dans un nettoyage ultérieur).
  - à l'acquisition (`isNotionAcquired`, avec `currentConcept` défini) : `setRevisions(r => marquerMaitrisee(r, currentConcept, new Date().toISOString()))` ; `setBandeau({ concept: currentConcept, avecIndice: hintsForCurrentNotion > 0 })` ; `setFeu(true)` seulement si `hintsForCurrentNotion === 0` et `actives`.
  - en-tête : bouton `Mes révisions` (visible si `revisions.length > 0`, `aria-expanded`) qui bascule `revisionsOuvert` ; la carte `RevisionsCard` s'affiche en tête de la zone de messages quand `revisionsOuvert` est vrai, avec un bouton `Masquer`.
  - en fin de rendu : `<FeuArtifice actif={feu} onFin={() => setFeu(false)} />` et `{bandeau && <BandeauMaitrise … onFermer={() => setBandeau(null)} />}`.
- [ ] **Step 4: Relancer** `npx vitest run`. Attendu : toute la suite passe.
- [ ] **Step 5: Commit** `Chat.jsx` et `Chat.test.jsx`.

---

### Task 9: Vérifications finales et remise

**Files:**
- Modify: `docs/superpowers/specs/2026-11-09-ludification-voix-webapp-design.md` (corriger la mention « ✅ Juste »)

- [ ] **Step 1: Corriger la spec** : dans le Lot 1, remplacer « ✅ Juste à créer » par « ✅ Juste : hors lot 1, aucun signal de réponse juste n'existe dans le modèle (voir le plan) ».
- [ ] **Step 2: Lancer** `npx vitest run`. Attendu : 0 échec ; noter le nombre total de tests.
- [ ] **Step 3: Lancer** `npx vite build`. Attendu : build sans erreur.
- [ ] **Step 4: Lancer** `npx eslint src api`. Attendu : aucune nouvelle erreur.
- [ ] **Step 5: Recette à faire par JF** (non automatisable ici), avec `vercel dev` et la migration appliquée, depuis `C:\Users\jfbeg\OneDrive\claude-workspace\corpusactif` : (a) ouvrir un lien élève avec code : cachet « 1ère visite » ; (b) recharger le même jour : le numéro ne change pas ; (c) mener une notion à `[NOTION_SUIVANTE]` sans indice : bandeau 🎯 et feu d'artifice, la ligne passe à ✅ ; (d) avec un indice : bandeau ✅ sans feu ; (e) décocher « Animations » : plus de clignotement ni de feu ; (f) réglage « réduire les animations » de l'appareil ; (g) sur GSM : lisibilité et boutons. Le sous-agent ne peut pas faire (a) à (g) sans la migration ni un jeton réel.
- [ ] **Step 6: Commit** la spec corrigée. Ne pas pousser.
