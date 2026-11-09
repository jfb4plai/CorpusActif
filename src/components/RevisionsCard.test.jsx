import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import RevisionsCard from './RevisionsCard.jsx'

afterEach(cleanup)

const revisions = [
  { concept: 'Fractions égales', statut: 'maitrisee', maitriseLe: '2026-11-04T10:00:00Z' },
  { concept: "Fraction d'un nombre", statut: 'maitrisee', maitriseLe: '2026-11-06T10:00:00Z' },
  { concept: 'Additionner', statut: 'en_cours', maitriseLe: null },
  { concept: 'Comparer', statut: 'a_venir', maitriseLe: null },
]
const rendre = (props = {}) =>
  render(<RevisionsCard revisions={revisions} visite={3} animationsActives onAnimationsChange={() => {}} {...props} />)

describe('RevisionsCard', () => {
  it('liste vide ne rend rien', () => {
    const { container } = render(<RevisionsCard revisions={[]} visite={null} animationsActives onAnimationsChange={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('compteur et barre de progression', () => {
    rendre()
    expect(screen.getByText(/2 sur 4 maîtrisées/)).toBeInTheDocument()
    const barre = screen.getByRole('progressbar')
    expect(barre).toHaveAttribute('aria-valuenow', '50')
    expect(barre).toHaveAttribute('aria-valuemin', '0')
    expect(barre).toHaveAttribute('aria-valuemax', '100')
  })
  it('libellés texte et pictos', () => {
    const { container } = rendre()
    expect(screen.getAllByText('Maîtrisée')).toHaveLength(2)
    expect(screen.getByText('En cours')).toBeInTheDocument()
    expect(screen.getByText('À venir')).toBeInTheDocument()
    for (const p of ['✅', '🔄', '⚪']) expect(container.textContent).toContain(p)
  })
  it('date de maîtrise', () => {
    rendre()
    expect(screen.getByText(/Maîtrisée le 4 nov/)).toBeInTheDocument()
    expect(screen.getByText(/4 nov/)).toBeInTheDocument()
  })
  it('mention exacte, sans classement ni gamification', () => {
    const { container } = rendre()
    expect(screen.getByText("Ton enseignant ou ton accompagnant voit tes résultats pour mieux t'aider. Aucun classement.")).toBeInTheDocument()
    const t = container.textContent
    expect(t).not.toContain('🔥')
    expect(t).not.toMatch(/série/i)
    expect(t).not.toMatch(/points/i)
    expect(t.match(/classement/gi)).toHaveLength(1)
  })
  it('case Animations', () => {
    const onAnimationsChange = vi.fn()
    rendre({ onAnimationsChange })
    const c = screen.getByRole('checkbox', { name: /Animations/ })
    expect(c).toBeChecked()
    fireEvent.click(c)
    expect(onAnimationsChange).toHaveBeenCalledWith(false)
    expect(screen.getByText('Décoche pour supprimer le cachet qui clignote et le feu d\'artifice.')).toBeInTheDocument()
  })
  it('case Animations décochée', () => {
    rendre({ animationsActives: false })
    expect(screen.getByRole('checkbox', { name: /Animations/ })).not.toBeChecked()
  })
  it('CachetVisite présent si visite non null, absent sinon', () => {
    rendre({ visite: 3 })
    expect(screen.getByText(/3ème visite/)).toBeInTheDocument()
    cleanup()
    rendre({ visite: null })
    expect(screen.queryByText(/visite/)).toBeNull()
  })
  it('barre sans transition quand les animations sont désactivées', () => {
    rendre({ animationsActives: false })
    expect(screen.getByRole('progressbar').firstChild.style.transition).toBe('none')
    cleanup()
    rendre({ animationsActives: true })
    expect(screen.getByRole('progressbar').firstChild.style.transition).toContain('width')
  })
})
