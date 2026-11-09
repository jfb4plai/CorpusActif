import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Chat from './Chat.jsx'

const b64url = (o) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const JETON = `${b64url({ alg: 'none' })}.${b64url({
  space_id: 'S1', learner_code: 'E01', pedagogical_mode: 'socratique', space_name: 'Fractions',
})}.sig`

const NOTIONS = [
  { concept: 'Fractions égales', definition: 'd1' },
  { concept: 'Comparer', definition: 'd2' },
]
const REVISIONS = [
  { concept: 'Fractions égales', statut: 'a_venir', maitriseLe: null },
  { concept: 'Comparer', statut: 'maitrisee', maitriseLe: '2026-11-04T10:00:00Z' },
]

function installerFetch({ revisions = REVISIONS, visit_count = 3, reponses = [] } = {}) {
  // 'absent' = champ omis de la réponse (ancienne API)
  const file = [...reponses]
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (url === '/api/chat-init') {
      const data = { notions: NOTIONS, total: 2, has_curriculum: true }
      if (revisions !== 'absent') data.revisions = revisions
      if (visit_count !== 'absent') data.visit_count = visit_count
      return { ok: true, json: async () => data }
    }
    if (url === '/api/chat') {
      return { ok: true, json: async () => ({ answer: file.shift() ?? 'Relance', pedagogical_mode: 'socratique' }) }
    }
    return { ok: true, json: async () => ({}) }
  }))
}

const rendre = () =>
  render(
    <MemoryRouter initialEntries={[`/chat/${JETON}`]}>
      <Routes><Route path="/chat/:token" element={<Chat />} /></Routes>
    </MemoryRouter>
  )

async function envoyer(texte) {
  const champ = screen.getByPlaceholderText('Pose ta question…')
  await waitFor(() => expect(champ).not.toBeDisabled(), { timeout: 4000 })
  fireEvent.change(champ, { target: { value: texte } })
  fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  try { localStorage.clear() } catch { /* ignoré */ }
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('Chat : révisions et visite', () => {
  it('affiche le bouton, le cachet et la progression', async () => {
    installerFetch()
    rendre()
    const bouton = await screen.findByRole('button', { name: 'Mes révisions' })
    expect(bouton).toHaveAttribute('aria-expanded', 'true')
    expect(await screen.findByText('3ème visite')).toBeInTheDocument()
    expect(screen.getByText('1 sur 2 maîtrisées')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }))
    expect(screen.queryByText('1 sur 2 maîtrisées')).toBeNull()
    expect(bouton).toHaveAttribute('aria-expanded', 'false')
  })

  it('visit_count null : aucun cachet', async () => {
    installerFetch({ visit_count: null })
    rendre()
    expect(await screen.findByText('1 sur 2 maîtrisées')).toBeInTheDocument()
    expect(screen.queryByText(/visite$/)).toBeNull()
  })

  it('revisions vides : ni carte ni bouton', async () => {
    installerFetch({ revisions: [] })
    rendre()
    await screen.findByText(/Ce parcours comporte 2 notions/)
    expect(screen.queryByRole('button', { name: 'Mes révisions' })).toBeNull()
    expect(screen.queryByText(/maîtrisées$/)).toBeNull()
  })

  it('champs absents (ancienne API) : ne plante pas', async () => {
    installerFetch({ revisions: 'absent', visit_count: 'absent' })
    rendre()
    await screen.findByText(/Ce parcours comporte 2 notions/)
    expect(screen.queryByRole('button', { name: 'Mes révisions' })).toBeNull()
  })
})

describe('Chat : acquisition', () => {
  it('maîtrise directe : bandeau 🎯, feu d\'artifice, carte mise à jour', async () => {
    installerFetch({ reponses: ['[NOTION_SUIVANTE] Bravo'] })
    const { container } = rendre()
    await screen.findByText('1 sur 2 maîtrisées')
    fireEvent.click(await screen.findByRole('button', { name: /Oui, j'ai déjà vu ça/ }))
    await envoyer('ma réponse')
    expect(await screen.findByText('🎯 Notion maîtrisée : Fractions égales')).toBeInTheDocument()
    expect(container.querySelector('canvas')).not.toBeNull()
    expect(screen.getByText('2 sur 2 maîtrisées')).toBeInTheDocument()
  })

  it('acquisition après indice : bandeau ✅, pas de feu', async () => {
    installerFetch({ reponses: ['[INDICE] Pense à ceci', '[NOTION_SUIVANTE] Bravo'] })
    const { container } = rendre()
    fireEvent.click(await screen.findByRole('button', { name: /Oui, j'ai déjà vu ça/ }))
    await envoyer('je ne sais pas')
    await screen.findByText('Pense à ceci')
    await envoyer('ah oui')
    expect(await screen.findByText('✅ Notion acquise : Fractions égales')).toBeInTheDocument()
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.getByText(/Tu l'as trouvé toi-même/)).toBeInTheDocument()
  })

  it('animations désactivées : bandeau 🎯 sans feu', async () => {
    localStorage.setItem('corpusactif.animations', 'off')
    installerFetch({ reponses: ['[NOTION_SUIVANTE] Bravo'] })
    const { container } = rendre()
    fireEvent.click(await screen.findByRole('button', { name: /Oui, j'ai déjà vu ça/ }))
    await envoyer('ma réponse')
    expect(await screen.findByText('🎯 Notion maîtrisée : Fractions égales')).toBeInTheDocument()
    expect(container.querySelector('canvas')).toBeNull()
  })

  it('deux maîtrises successives relancent le feu', async () => {
    installerFetch({ reponses: ['[NOTION_SUIVANTE] Bravo', '[NOTION_SUIVANTE] Bravo'] })
    const { container } = rendre()
    fireEvent.click(await screen.findByRole('button', { name: /Oui, j'ai déjà vu ça/ }))
    await envoyer('r1')
    await waitFor(() => expect(container.querySelector('canvas')).not.toBeNull())
    await waitFor(() => expect(container.querySelector('canvas')).toBeNull(), { timeout: 4000 })
    fireEvent.click(await screen.findByRole('button', { name: 'Passer' }))
    await screen.findAllByText(/Notion 2\/2/, {}, { timeout: 4000 })
    await envoyer('r2')
    await waitFor(() => expect(container.querySelector('canvas')).not.toBeNull())
  }, 15000)
})
