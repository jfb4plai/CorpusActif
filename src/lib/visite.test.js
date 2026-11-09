import { describe, it, expect, vi } from 'vitest'
import { jourBruxelles, etiquetteVisite, enregistrerVisite } from './visite.js'

describe('jourBruxelles', () => {
  it('hiver UTC+1', () => {
    expect(jourBruxelles(new Date('2026-11-09T23:30:00Z'))).toBe('2026-11-10')
  })
  it('été UTC+2', () => {
    expect(jourBruxelles(new Date('2026-07-01T22:30:00Z'))).toBe('2026-07-02')
  })
  it('journée normale', () => {
    expect(jourBruxelles(new Date('2026-11-09T10:00:00Z'))).toBe('2026-11-09')
  })
})

describe('etiquetteVisite', () => {
  it('libellés', () => {
    expect(etiquetteVisite(1)).toBe('1ère')
    expect(etiquetteVisite(2)).toBe('2ème')
    expect(etiquetteVisite(3)).toBe('3ème')
    expect(etiquetteVisite(21)).toBe('21ème')
  })
  it('invalides', () => {
    for (const v of [0, 1.5, NaN, -2]) expect(etiquetteVisite(v)).toBeNull()
  })
})

function faux({ upsertRes = { error: null }, countRes = { count: 3, error: null } } = {}) {
  const eq2 = vi.fn().mockResolvedValue(countRes)
  const eq1 = vi.fn().mockReturnValue({ eq: eq2 })
  const select = vi.fn().mockReturnValue({ eq: eq1 })
  const upsert = vi.fn().mockResolvedValue(upsertRes)
  const from = vi.fn().mockReturnValue({ upsert, select })
  return { from, upsert, select, eq1, eq2 }
}

describe('enregistrerVisite', () => {
  it('code absent ou vide : null, from jamais appelé', async () => {
    const s = faux()
    expect(await enregistrerVisite(s, { space_id: 'sp', code: null, jour: '2026-11-09' })).toBeNull()
    expect(await enregistrerVisite(s, { space_id: 'sp', code: '', jour: '2026-11-09' })).toBeNull()
    expect(s.from).not.toHaveBeenCalled()
  })
  it('cas nominal', async () => {
    const s = faux()
    const n = await enregistrerVisite(s, { space_id: 'sp', code: 'E01', jour: '2026-11-09' })
    expect(s.from).toHaveBeenCalledWith('corpus_visits')
    expect(s.upsert).toHaveBeenCalledWith(
      { space_id: 'sp', learner_code: 'E01', visit_day: '2026-11-09' },
      { onConflict: 'space_id,learner_code,visit_day', ignoreDuplicates: true }
    )
    expect(s.select).toHaveBeenCalledWith('id', { count: 'exact', head: true })
    expect(s.eq1).toHaveBeenCalledWith('space_id', 'sp')
    expect(s.eq2).toHaveBeenCalledWith('learner_code', 'E01')
    expect(n).toBe(3)
  })
  it('erreur upsert : null sans exception', async () => {
    const s = faux({ upsertRes: { error: { message: 'x' } } })
    expect(await enregistrerVisite(s, { space_id: 'sp', code: 'E01', jour: '2026-11-09' })).toBeNull()
  })
  it('erreur comptage : null', async () => {
    const s = faux({ countRes: { count: null, error: { message: 'x' } } })
    expect(await enregistrerVisite(s, { space_id: 'sp', code: 'E01', jour: '2026-11-09' })).toBeNull()
  })
})
