import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import CachetVisite from './CachetVisite.jsx'

afterEach(cleanup)

describe('CachetVisite', () => {
  it('affiche 3ème visite dans un role=status', () => {
    render(<CachetVisite n={3} anime={false} />)
    expect(screen.getByRole('status')).toHaveTextContent('3ème visite')
  })
  it('affiche 1ère visite', () => {
    render(<CachetVisite n={1} anime={false} />)
    expect(screen.getByRole('status')).toHaveTextContent('1ère visite')
  })
  it('ne rend rien pour 0 ou null', () => {
    const { container, rerender } = render(<CachetVisite n={0} anime={false} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<CachetVisite n={null} anime={false} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('classe cachet-anime selon anime', () => {
    const { rerender } = render(<CachetVisite n={2} anime />)
    expect(screen.getByRole('status')).toHaveClass('cachet-anime')
    rerender(<CachetVisite n={2} anime={false} />)
    expect(screen.getByRole('status')).not.toHaveClass('cachet-anime')
  })
})
