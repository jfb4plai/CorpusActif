import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, cleanup, act } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import FeuArtifice from './FeuArtifice.jsx'

beforeEach(() => vi.useFakeTimers())
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks() })

describe('FeuArtifice', () => {
  it('inactif : ne rend rien et ne programme aucun minuteur', () => {
    const spy = vi.spyOn(globalThis, 'setTimeout')
    const { container } = render(<FeuArtifice actif={false} onFin={() => {}} />)
    expect(container).toBeEmptyDOMElement()
    expect(spy).not.toHaveBeenCalled()
  })
  it('actif : canvas aria-hidden et pointer-events none, sans planter si getContext est null', () => {
    const { container } = render(<FeuArtifice actif onFin={() => {}} />)
    const cv = container.querySelector('canvas')
    expect(cv).toHaveAttribute('aria-hidden', 'true')
    expect(cv.style.pointerEvents).toBe('none')
  })
  it('appelle onFin une seule fois après duree ms', () => {
    const onFin = vi.fn()
    render(<FeuArtifice actif duree={1000} onFin={onFin} />)
    act(() => { vi.advanceTimersByTime(999) })
    expect(onFin).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(5000) })
    expect(onFin).toHaveBeenCalledTimes(1)
  })
  it('au démontage annule sans appeler onFin', () => {
    const onFin = vi.fn()
    const { unmount } = render(<FeuArtifice actif duree={1000} onFin={onFin} />)
    unmount()
    act(() => { vi.advanceTimersByTime(5000) })
    expect(onFin).not.toHaveBeenCalled()
  })
})
