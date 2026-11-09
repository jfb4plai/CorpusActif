import { etiquetteVisite } from '../lib/visite.js'

// Cachet « Nème visite ». Styles et animation : bloc « Ludification lot 1 » de index.css.
export default function CachetVisite({ n, anime = false }) {
  const etiquette = etiquetteVisite(n)
  if (!etiquette) return null
  return (
    <span role="status" className={`cachet-visite text-base${anime ? ' cachet-anime' : ''}`}>
      {etiquette} visite
    </span>
  )
}
