import { describe, it, expect } from 'vitest'
import { calculerRevisions, marquerMaitrisee, compterMaitrisees } from './revisions.js'

const msg = (concept, acquired, created_at) => ({ notion_concept: concept, notion_acquired: acquired, created_at })

describe('calculerRevisions', () => {
  it('conserve l ordre ; sans message = a_venir ; false/null = en_cours', () => {
    const notions = [{ concept: 'A' }, { concept: 'B' }, { concept: 'C' }]
    const r = calculerRevisions(notions, [msg('B', false, '2026-01-01T10:00:00Z'), msg('C', null, '2026-01-02T10:00:00Z')])
    expect(r).toEqual([
      { concept: 'A', statut: 'a_venir', maitriseLe: null },
      { concept: 'B', statut: 'en_cours', maitriseLe: null },
      { concept: 'C', statut: 'en_cours', maitriseLe: null },
    ])
  })
  it('acquis = maitrisee, date = plus ancien created_at acquis', () => {
    const r = calculerRevisions([{ concept: 'A' }], [
      msg('A', true, '2026-03-05T10:00:00Z'),
      msg('A', true, '2026-03-01T10:00:00Z'),
      msg('A', false, '2026-02-01T10:00:00Z'),
    ])
    expect(r).toEqual([{ concept: 'A', statut: 'maitrisee', maitriseLe: '2026-03-01T10:00:00Z' }])
  })
  it('ne retire jamais une maitrise', () => {
    const r = calculerRevisions([{ concept: 'A' }], [msg('A', true, '2026-03-01T10:00:00Z'), msg('A', false, '2026-04-01T10:00:00Z')])
    expect(r[0].statut).toBe('maitrisee')
    expect(r[0].maitriseLe).toBe('2026-03-01T10:00:00Z')
  })
  it('ignore les concepts hors notions', () => {
    const r = calculerRevisions([{ concept: 'A' }], [msg('Z', true, '2026-03-01T10:00:00Z')])
    expect(r).toEqual([{ concept: 'A', statut: 'a_venir', maitriseLe: null }])
  })
})

describe('marquerMaitrisee', () => {
  const base = [
    { concept: 'A', statut: 'en_cours', maitriseLe: null },
    { concept: 'B', statut: 'a_venir', maitriseLe: null },
    { concept: 'C', statut: 'maitrisee', maitriseLe: '2026-01-01T00:00:00Z' },
  ]
  it('passe en_cours et a_venir a maitrisee avec la date', () => {
    const iso = '2026-05-05T00:00:00Z'
    const r = marquerMaitrisee(marquerMaitrisee(base, 'A', iso), 'B', iso)
    expect(r[0]).toEqual({ concept: 'A', statut: 'maitrisee', maitriseLe: iso })
    expect(r[1]).toEqual({ concept: 'B', statut: 'maitrisee', maitriseLe: iso })
  })
  it('ne change pas la date d une notion deja maitrisee', () => {
    expect(marquerMaitrisee(base, 'C', '2026-05-05T00:00:00Z')[2].maitriseLe).toBe('2026-01-01T00:00:00Z')
  })
  it('laisse inchange un concept inconnu', () => {
    expect(marquerMaitrisee(base, 'Z', '2026-05-05T00:00:00Z')).toEqual(base)
  })
  it('ne modifie pas l entree', () => {
    const copie = JSON.parse(JSON.stringify(base))
    marquerMaitrisee(base, 'A', '2026-05-05T00:00:00Z')
    expect(base).toEqual(copie)
  })
})

describe('compterMaitrisees', () => {
  it('compte maitrisees et total', () => {
    const r = [
      { concept: 'A', statut: 'maitrisee', maitriseLe: '2026-01-01T00:00:00Z' },
      { concept: 'B', statut: 'maitrisee', maitriseLe: '2026-01-02T00:00:00Z' },
      { concept: 'C', statut: 'en_cours', maitriseLe: null },
      { concept: 'D', statut: 'a_venir', maitriseLe: null },
    ]
    expect(compterMaitrisees(r)).toEqual({ maitrisees: 2, total: 4 })
  })
})
