import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import BandeauMaitrise from './BandeauMaitrise.jsx'

afterEach(() => { cleanup(); vi.useRealTimers() })

describe('BandeauMaitrise', () => {
  it('sans indice : Notion maîtrisée', () => {
    render(<BandeauMaitrise concept="Additionner" avecIndice={false} onFermer={() => {}} />)
    expect(screen.getByRole('status')).toHaveTextContent('🎯 Notion maîtrisée : Additionner')
  })
  it('avec indice : Notion acquise', () => {
    render(<BandeauMaitrise concept="Additionner" avecIndice onFermer={() => {}} />)
    expect(screen.getByRole('status')).toHaveTextContent('✅ Notion acquise : Additionner')
  })
  it('affiche la mention de suivi', () => {
    render(<BandeauMaitrise concept="Additionner" avecIndice={false} onFermer={() => {}} />)
    expect(screen.getByText('Ton enseignant ou ton accompagnant le voit dans ton suivi.')).toBeInTheDocument()
  })
  it('appelle onFermer après duree ms', () => {
    vi.useFakeTimers()
    const onFermer = vi.fn()
    render(<BandeauMaitrise concept="A" avecIndice={false} onFermer={onFermer} duree={1000} />)
    expect(onFermer).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1000) })
    expect(onFermer).toHaveBeenCalledTimes(1)
  })
  it('appelle onFermer au clic sur Fermer', () => {
    const onFermer = vi.fn()
    render(<BandeauMaitrise concept="A" avecIndice={false} onFermer={onFermer} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
    expect(onFermer).toHaveBeenCalledTimes(1)
  })
})
