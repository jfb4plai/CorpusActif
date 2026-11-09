import { describe, it, expect, afterEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { animationsActives, lireReglage, ecrireReglage, useAnimationsActives } from './useAnimationsActives.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  try { localStorage.clear() } catch { /* ignore */ }
})

describe('animationsActives', () => {
  it('false si preferReduit, quel que soit reglage', () => {
    for (const reglage of ['on', 'off', null]) {
      expect(animationsActives({ preferReduit: true, reglage })).toBe(false)
    }
  })
  it('false si reglage off', () => {
    expect(animationsActives({ preferReduit: false, reglage: 'off' })).toBe(false)
  })
  it('true sinon', () => {
    expect(animationsActives({ preferReduit: false, reglage: 'on' })).toBe(true)
    expect(animationsActives({ preferReduit: false, reglage: null })).toBe(true)
  })
})

describe('lireReglage / ecrireReglage', () => {
  it('null si getItem lève', () => {
    expect(lireReglage({ getItem() { throw new Error('x') } })).toBeNull()
  })
  it('null si le getter localStorage lève', () => {
    vi.stubGlobal('localStorage', undefined)
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('bloqué') } })
    expect(lireReglage()).toBeNull()
    expect(() => ecrireReglage(true)).not.toThrow()
  })
  it('ecrireReglage ne lève jamais', () => {
    expect(() => ecrireReglage(false, { setItem() { throw new Error('plein') } })).not.toThrow()
  })
})

describe('useAnimationsActives', () => {
  it('true sans matchMedia et stockage vide', () => {
    const { result } = renderHook(() => useAnimationsActives())
    expect(result.current.actives).toBe(true)
  })
  it('false quand le stockage contient off', () => {
    localStorage.setItem('corpusactif.animations', 'off')
    const { result } = renderHook(() => useAnimationsActives())
    expect(result.current.actives).toBe(false)
  })
  it('setActives(false) écrit off et bascule', () => {
    const { result } = renderHook(() => useAnimationsActives())
    act(() => result.current.setActives(false))
    expect(localStorage.getItem('corpusactif.animations')).toBe('off')
    expect(result.current.actives).toBe(false)
  })
})
