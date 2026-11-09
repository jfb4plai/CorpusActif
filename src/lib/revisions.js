// Statuts des notions d'un espace : a_venir, en_cours, maitrisee.
// Une maîtrise acquise n'est jamais retirée. Fonctions pures.

export function calculerRevisions(notions, messages) {
  const plusAncienAcquis = new Map()
  const vus = new Set()
  for (const m of messages) {
    vus.add(m.notion_concept)
    if (m.notion_acquired === true) {
      const prec = plusAncienAcquis.get(m.notion_concept)
      if (prec === undefined || m.created_at < prec) plusAncienAcquis.set(m.notion_concept, m.created_at)
    }
  }
  return notions.map(({ concept }) => {
    if (plusAncienAcquis.has(concept)) return { concept, statut: 'maitrisee', maitriseLe: plusAncienAcquis.get(concept) }
    if (vus.has(concept)) return { concept, statut: 'en_cours', maitriseLe: null }
    return { concept, statut: 'a_venir', maitriseLe: null }
  })
}

export function marquerMaitrisee(revisions, concept, iso) {
  return revisions.map((r) =>
    r.concept === concept && r.statut !== 'maitrisee' ? { ...r, statut: 'maitrisee', maitriseLe: iso } : r
  )
}

export function compterMaitrisees(revisions) {
  return { maitrisees: revisions.filter((r) => r.statut === 'maitrisee').length, total: revisions.length }
}
