-- Visites élèves : une ligne par élève et par jour civil (Bruxelles) de connexion.
-- Sert au compteur « 1ère / 2ème / ... visite » affiché à l'élève.
-- Écriture réservée au serveur (service role) ; lecture par le propriétaire de l'espace.
--
-- À EXÉCUTER MANUELLEMENT dans Supabase → SQL Editor, projet dfoaumjleqtxjeaplnna
-- (projet CorpusActif, celui pointé par SUPABASE_URL, où vivent les tables corpus_*),
-- AVANT déploiement de cette branche. Ce n'est PAS le projet FlashFWB.
-- Sans la table, src/lib/visite.js renvoie null (le compteur de visites n'apparaît pas).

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
  for insert to service_role with check (true);
grant select on public.corpus_visits to authenticated;
grant select, insert, update, delete on public.corpus_visits to service_role;
revoke insert, update, delete on public.corpus_visits from anon, authenticated;
-- select grantee, privilege_type from information_schema.role_table_grants where table_name='corpus_visits';
