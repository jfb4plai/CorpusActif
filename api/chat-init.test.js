import { describe, it, expect, vi, beforeEach } from 'vitest'
import { filtrerNoeudsParcours, trierParPriorite } from './chat-init.js'

describe('filtrerNoeudsParcours', () => {
  it('exclut les nœuds qui sont parents d\'un autre nœud du lot', () => {
    const nodes = [
      { id: 'p1', concept: 'Chapitre 1', definition: '', parent_id: null },
      { id: 'c1', concept: 'Concept 1', definition: 'd1', parent_id: 'p1' },
      { id: 'c2', concept: 'Concept 2', definition: 'd2', parent_id: 'p1' },
      { id: 'o1', concept: 'Notion seule', definition: 'd3', parent_id: null },
    ]
    const out = filtrerNoeudsParcours(nodes)
    expect(out.map(n => n.concept)).toEqual(['Concept 1', 'Concept 2', 'Notion seule'])
  })

  it('sans hiérarchie → renvoie tout', () => {
    const nodes = [
      { id: 'a', concept: 'A', definition: 'x', parent_id: null },
      { id: 'b', concept: 'B', definition: 'y', parent_id: null },
    ]
    expect(filtrerNoeudsParcours(nodes).map(n => n.concept)).toEqual(['A', 'B'])
  })
})

describe('trierParPriorite', () => {
  it('place les concepts essentiels avant les complémentaires', () => {
    const nodes = [
      { concept: 'A', priority: 'complementaire' },
      { concept: 'B', priority: 'essentiel' },
      { concept: 'C', priority: 'complementaire' },
      { concept: 'D', priority: 'essentiel' },
    ]
    expect(trierParPriorite(nodes).map(n => n.concept)).toEqual(['B', 'D', 'A', 'C'])
  })

  it('préserve l\'ordre relatif à priorité égale (tri stable)', () => {
    const nodes = [
      { concept: 'A', priority: 'essentiel' },
      { concept: 'B', priority: 'essentiel' },
      { concept: 'C', priority: 'essentiel' },
    ]
    expect(trierParPriorite(nodes).map(n => n.concept)).toEqual(['A', 'B', 'C'])
  })

  it('traite une priorité absente comme essentiel', () => {
    const nodes = [
      { concept: 'A', priority: 'complementaire' },
      { concept: 'B' },
    ]
    expect(trierParPriorite(nodes).map(n => n.concept)).toEqual(['B', 'A'])
  })
})

// --- Gestionnaire : revisions et visit_count ---
const { state } = vi.hoisted(() => ({ state: {} }))

vi.mock('@anthropic-ai/sdk', () => ({ default: class { messages = { create: vi.fn() } } }))
vi.mock('jose', () => ({ jwtVerify: vi.fn(async () => ({ payload: { space_id: 'S1' } })) }))
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table) => {
      const q = {
        _head: false, _acq: false, _eqs: {},
        select(_c, opts) { if (opts?.head) q._head = true; return q },
        eq(col, val) {
          q._eqs[col] = val
          if (col === 'notion_acquired' && val === true) q._acq = true
          return q
        },
        not() { return q }, limit() { return q },
        order() { return table === 'corpus_curriculum_nodes' ? Promise.resolve({ data: state.nodes }) : q },
        single: async () => ({ data: { name: 'Espace', pedagogical_mode: 'socratique', flashcard_deck_id: null } }),
        upsert: async () => { state.visitCalls.push('upsert'); return { error: state.visitError ? { message: 'absente' } : null } },
        then(resolve) {
          if (table === 'corpus_visits') {
            state.visitCalls.push('count')
            return resolve(state.visitError ? { count: null, error: { message: 'absente' } } : { count: state.visitCount, error: null })
          }
          if (table === 'corpus_messages') {
            if (q._acq) state.acqEqs.push(q._eqs)
            if (q._acq && state.acquiredOnly) return resolve({ data: state.acquiredOnly })
            return resolve({ data: q._acq ? state.messages.filter(m => m.notion_acquired === true) : state.messages })
          }
          return resolve({ data: [] })
        },
      }
      return q
    },
  }),
}))

import handler from './chat-init.js'

const NODES = ['N1', 'N2', 'N3', 'N4'].map((c, i) => ({ id: `n${i}`, concept: c, definition: '', parent_id: null, priority: 'essentiel' }))
const appeler = async (body) => {
  const res = { status: vi.fn(() => res), json: vi.fn(() => res), end: vi.fn() }
  await handler({ method: 'POST', body: { token: 't', ...body } }, res)
  return res
}

describe('handler chat-init (curriculum)', () => {
  beforeEach(() => {
    state.nodes = NODES
    state.visitCalls = []
    state.acqEqs = []
    state.acquiredOnly = null
    state.visitError = false
    state.visitCount = 2
    state.messages = [
      { notion_concept: 'N3', notion_acquired: false, created_at: '2026-11-03T10:00:00Z' },
      { notion_concept: 'N2', notion_acquired: true, created_at: '2026-11-02T10:00:00Z' },
      { notion_concept: 'N1', notion_acquired: true, created_at: '2026-11-01T10:00:00Z' },
    ]
  })

  it('renvoie visit_count et revisions, champs existants inchangés', async () => {
    const res = await appeler({ learner_code: 'E01' })
    expect(res.status).toHaveBeenCalledWith(200)
    const out = res.json.mock.calls[0][0]
    expect(out.visit_count).toBe(2)
    expect(out.revisions.map(r => r.statut)).toEqual(['maitrisee', 'maitrisee', 'en_cours', 'a_venir'])
    expect(out.notions.map(n => n.concept)).toEqual(['N1', 'N2', 'N3', 'N4'])
    expect(out.previous_notions).toHaveLength(3)
    expect(out.last_session_date).toBe('2026-11-03T10:00:00Z')
    expect(out.has_curriculum).toBe(true)
  })

  it('sans learner_code : visit_count null, tout a_venir, corpus_visits non appelé', async () => {
    const res = await appeler({})
    const out = res.json.mock.calls[0][0]
    expect(out.visit_count).toBeNull()
    expect(out.revisions.map(r => r.statut)).toEqual(['a_venir', 'a_venir', 'a_venir', 'a_venir'])
    expect(state.visitCalls).toEqual([])
  })

  it('table corpus_visits absente : 200, visit_count null, revisions calculées', async () => {
    state.visitError = true
    const res = await appeler({ learner_code: 'E01' })
    expect(res.status).toHaveBeenCalledWith(200)
    const out = res.json.mock.calls[0][0]
    expect(out.visit_count).toBeNull()
    expect(out.revisions.map(r => r.statut)).toEqual(['maitrisee', 'maitrisee', 'en_cours', 'a_venir'])
  })

  it('requête des acquis : portée space_id et learner_code', async () => {
    await appeler({ learner_code: 'E01' })
    expect(state.acqEqs).toHaveLength(1)
    expect(state.acqEqs[0]).toMatchObject({ space_id: 'S1', learner_code: 'E01', notion_acquired: true })
  })

  it('la maîtrise vient de la requête des acquis même si la requête principale est tronquée', async () => {
    state.messages = [{ notion_concept: 'N3', notion_acquired: false, created_at: '2026-11-03T10:00:00Z' }]
    state.acquiredOnly = [
      { notion_concept: 'N1', created_at: '2026-10-01T10:00:00Z' },
      { notion_concept: 'N2', created_at: '2026-10-02T10:00:00Z' },
    ]
    const res = await appeler({ learner_code: 'E01' })
    const out = res.json.mock.calls[0][0]
    expect(out.revisions.map(r => r.statut)).toEqual(['maitrisee', 'maitrisee', 'en_cours', 'a_venir'])
    expect(out.revisions[0].maitriseLe).toBe('2026-10-01T10:00:00Z')
    expect(out.revisions[1].maitriseLe).toBe('2026-10-02T10:00:00Z')
  })
})
