import { compterMaitrisees } from '../lib/revisions.js'
import CachetVisite from './CachetVisite.jsx'

const STATUTS = {
  maitrisee: { picto: '✅', libelle: 'Maîtrisée', couleur: 'var(--teal)' },
  en_cours: { picto: '🔄', libelle: 'En cours', couleur: '#f97316' },
  a_venir: { picto: '⚪', libelle: 'À venir', couleur: '#4b5563' },
}

const formaterDate = (iso) =>
  new Date(iso).toLocaleDateString('fr-BE', { day: 'numeric', month: 'short', timeZone: 'Europe/Brussels' })

// Carte « Mes révisions » : progression par notion. Pas de classement ni de points.
export default function RevisionsCard({ revisions, visite, animationsActives, onAnimationsChange }) {
  if (!revisions || revisions.length === 0) return null
  const { maitrisees, total } = compterMaitrisees(revisions)
  const pct = total === 0 ? 0 : Math.round((maitrisees / total) * 100)

  return (
    <section className="plai-card text-base" aria-label="Mes révisions">
      <h2 className="text-base" style={{ fontWeight: 700 }}>Mes révisions</h2>
      {visite !== null && visite !== undefined && (
        <p className="text-base"><CachetVisite n={visite} anime={animationsActives} /></p>
      )}
      <p className="text-base">{maitrisees} sur {total} maîtrisées</p>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Notions maîtrisées"
        style={{ background: '#e5e7eb', borderRadius: 8, height: 12, margin: '4px 0 10px' }}
      >
        <div style={{ width: `${pct}%`, height: 12, background: 'var(--teal)', borderRadius: 8, transition: animationsActives ? 'width .8s' : 'none' }} />
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {revisions.map((r) => {
          const s = STATUTS[r.statut] || STATUTS.a_venir
          return (
            <li key={r.concept} className="text-base" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid var(--border)' }}>
              <span aria-hidden="true">{s.picto}</span>
              <span style={{ flex: 1 }}>
                {r.concept}
                {r.statut === 'maitrisee' && r.maitriseLe && (
                  <span className="text-base" style={{ display: 'block', color: '#4b5563' }}>Maîtrisée le {formaterDate(r.maitriseLe)}</span>
                )}
              </span>
              <span className="text-base" style={{ border: `2px solid ${s.couleur}`, color: s.couleur === '#f97316' ? '#9a3412' : s.couleur, borderRadius: 999, padding: '2px 10px', fontWeight: 600 }}>
                {s.libelle}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-base" style={{ color: '#4b5563' }}>
        Ton enseignant ou ton accompagnant voit tes résultats pour mieux t'aider. Aucun classement.
      </p>
      <label className="text-base" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input id="revisions-animations" aria-describedby="revisions-animations-aide" className="w-5 h-5" type="checkbox" checked={animationsActives} onChange={(e) => onAnimationsChange(e.target.checked)} />
        Animations
      </label>
      <p id="revisions-animations-aide" className="text-base" style={{ color: '#4b5563' }}>Décoche pour supprimer le cachet qui clignote et le feu d'artifice.</p>
    </section>
  )
}
