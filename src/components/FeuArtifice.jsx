import { useEffect, useRef } from 'react'

const COULEURS = ['#0f6e56', '#f97316', '#fbbf24', '#38bdf8', '#e879f9']
const POINTS = [[0.5, 0.45], [0.25, 0.6], [0.75, 0.55]] // 3 bouquets
const PAS_BOUQUET_MS = 220
const PARTICULES = 34

function bouquet(pts, x, y) {
  for (let i = 0; i < PARTICULES; i++) {
    const a = Math.random() * 6.283
    const s = 1.6 + Math.random() * 3.2
    pts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 60 + Math.random() * 25, c: COULEURS[i % 5] })
  }
}

// Feu d'artifice décoratif (aucun son). onFin est appelé une fois après `duree` ms.
export default function FeuArtifice({ actif, duree = 2200, onFin }) {
  const canvasRef = useRef(null)
  const onFinRef = useRef(onFin)
  useEffect(() => { onFinRef.current = onFin }, [onFin])

  useEffect(() => {
    if (!actif) return undefined
    const cv = canvasRef.current
    const ctx = cv && cv.getContext ? cv.getContext('2d') : null // null sous jsdom
    let raf = 0
    let pts = []
    let lances = 0
    const t0 = Date.now()
    if (cv) {
      cv.width = window.innerWidth
      cv.height = window.innerHeight
    }

    function boucle() {
      const ecoule = Date.now() - t0
      while (lances < POINTS.length && ecoule >= lances * PAS_BOUQUET_MS) {
        bouquet(pts, POINTS[lances][0] * cv.width, POINTS[lances][1] * cv.height)
        lances++
      }
      ctx.clearRect(0, 0, cv.width, cv.height)
      pts = pts.filter((p) => p.l > 0)
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.l--
        ctx.globalAlpha = Math.min(1, p.l / 25)
        ctx.fillStyle = p.c
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2.8, 0, 6.283)
        ctx.fill()
      }
      if (pts.length || lances < POINTS.length) raf = requestAnimationFrame(boucle)
    }
    if (ctx) raf = requestAnimationFrame(boucle)

    const minuteur = setTimeout(() => { if (onFinRef.current) onFinRef.current() }, duree)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(minuteur)
    }
  }, [actif, duree])

  if (!actif) return null
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 50 }}
    />
  )
}
