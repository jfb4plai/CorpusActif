import { useEffect } from 'react'

// Bandeau affiché quand une notion est maîtrisée (sans indice) ou acquise (avec indice).
export default function BandeauMaitrise({ concept, avecIndice, onFermer, duree = 6000 }) {
  useEffect(() => {
    const t = setTimeout(onFermer, duree)
    return () => clearTimeout(t)
  }, [onFermer, duree])

  return (
    <div
      role="status"
      className="text-base"
      style={{ background: '#111827', color: '#fff', borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}
    >
      <div style={{ flex: 1 }}>
        <strong className="text-base" style={{ display: 'block' }}>
          {avecIndice ? `✅ Notion acquise : ${concept}` : `🎯 Notion maîtrisée : ${concept}`}
        </strong>
        <span className="text-base">Ton enseignant ou ton accompagnant le voit dans ton suivi.</span>
      </div>
      <button
        type="button"
        onClick={onFermer}
        className="text-base"
        style={{ background: 'transparent', color: '#fff', border: '1px solid #fff', borderRadius: 8, padding: '4px 12px', minHeight: 44, cursor: 'pointer' }}
      >
        Fermer
      </button>
    </div>
  )
}
