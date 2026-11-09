import { useState, useCallback } from 'react'

const CLE = 'corpusactif.animations'

export function animationsActives({ preferReduit, reglage }) {
  if (preferReduit) return false
  if (reglage === 'off') return false
  return true
}

export function lireReglage(storage) {
  try {
    const s = storage ?? localStorage
    const v = s.getItem(CLE)
    return v === 'on' || v === 'off' ? v : null
  } catch {
    return null
  }
}

export function ecrireReglage(on, storage) {
  try {
    const s = storage ?? localStorage
    s.setItem(CLE, on ? 'on' : 'off')
  } catch {
    /* stockage indisponible : réglage non persisté */
  }
}

function lirePreferReduit() {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function useAnimationsActives() {
  const [reglage, setReglage] = useState(() => lireReglage())
  const [preferReduit] = useState(lirePreferReduit)
  const setActives = useCallback((on) => {
    ecrireReglage(on)
    setReglage(on ? 'on' : 'off')
  }, [])
  return { actives: animationsActives({ preferReduit, reglage }), setActives }
}
