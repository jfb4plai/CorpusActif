// Logique des visites élèves : jour civil de Bruxelles, libellé, enregistrement.
// Ne jamais journaliser le code élève.

const FORMAT_JOUR = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Brussels',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function jourBruxelles(date = new Date()) {
  return FORMAT_JOUR.format(date) // en-CA donne YYYY-MM-DD
}

export function etiquetteVisite(n) {
  if (!Number.isInteger(n) || n < 1) return null
  return n === 1 ? '1ère' : `${n}ème`
}

// Enregistre la visite du jour (idempotent) et renvoie le nombre total de visites, ou null.
export async function enregistrerVisite(supabase, { space_id, code, jour }) {
  if (!code) return null
  try {
    const { error } = await supabase
      .from('corpus_visits')
      .upsert(
        { space_id, learner_code: code, visit_day: jour },
        { onConflict: 'space_id,learner_code,visit_day', ignoreDuplicates: true }
      )
    if (error) return null
    const { count, error: errCount } = await supabase
      .from('corpus_visits')
      .select('id', { count: 'exact', head: true })
      .eq('space_id', space_id)
      .eq('learner_code', code)
    if (errCount || typeof count !== 'number') return null
    return count
  } catch {
    return null
  }
}
