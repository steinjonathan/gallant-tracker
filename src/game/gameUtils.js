import { useRef, useEffect } from 'react'

// ─── Zone system (baseado em potência, FTP ~230W) ────────────────────────────
export const ZONES = {
  easy: { key: 'easy', label: 'FÁCIL',   min: 0,   max: 160, color: '#2BD37A', glow: '#15E66E', ring: '#15E66E' },
  med:  { key: 'med',  label: 'MÉDIO',   min: 160, max: 260, color: '#FFC533', glow: '#FFD84D', ring: '#FFD84D' },
  hard: { key: 'hard', label: 'INTENSO', min: 260, max: 999, color: '#FF3B5C', glow: '#FF4E6E', ring: '#FF4E6E' },
}

export function zoneForWatts(w) {
  if (!w || w < ZONES.easy.max) return ZONES.easy
  if (w < ZONES.med.max) return ZONES.med
  return ZONES.hard
}

// ─── Raridades ───────────────────────────────────────────────────────────────
export const RARITIES = {
  bronze:   { name: 'BRONZE',  base: 50,  color: '#CD7F32', glow: '#FF9A4D', stars: 1 },
  silver:   { name: 'PRATA',   base: 120, color: '#D9E0E6', glow: '#FFFFFF', stars: 2 },
  gold:     { name: 'OURO',    base: 260, color: '#FFD84D', glow: '#FFE866', stars: 3 },
  platinum: { name: 'PLATINA', base: 500, color: '#7CE0FF', glow: '#A8F0FF', stars: 4 },
}

export function rarityForAvgWatts(w) {
  if (w < 140) return 'bronze'
  if (w < 220) return 'silver'
  if (w < 290) return 'gold'
  return 'platinum'
}

export function pointsForCollection(rarity, avgWatts) {
  const base = RARITIES[rarity].base
  const bonus = Math.round(avgWatts * 0.6)
  return base + bonus
}

// ─── Gera checkpoints a cada spacingKm ao longo da pista ─────────────────────
export function generateTrack(totalKm = 20, spacingKm = 0.4) {
  const pts = []
  for (let d = spacingKm; d <= totalKm; d += spacingKm) {
    const seed = Math.floor(d * 17) % 10
    let previewRarity = 'bronze'
    if (seed > 2) previewRarity = 'silver'
    if (seed > 6) previewRarity = 'gold'
    if (seed > 8) previewRarity = 'platinum'
    pts.push({
      id: `cp-${d.toFixed(2)}`,
      distance: parseFloat(d.toFixed(2)),
      previewRarity,
      collected: false,
    })
  }
  return pts
}

// ─── useTicker — rAF 60fps ────────────────────────────────────────────────────
export function useTicker(cb, running = true) {
  const cbRef = useRef(cb)
  cbRef.current = cb
  useEffect(() => {
    if (!running) return
    let raf, prev = performance.now()
    const loop = (now) => {
      const dt = (now - prev) / 1000
      prev = now
      cbRef.current(dt, now)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])
}

// ─── Formatters ──────────────────────────────────────────────────────────────
export function fmtTime(s) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = Math.floor(s % 60)
  if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
  return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
}
export function fmtDist(km) { return (km || 0).toFixed(2) }
export function fmtInt(n)   { return Math.round(n || 0).toString() }
export function fmtVal(n, decimals = 1) {
  if (n == null) return '—'
  return Number(n).toFixed(decimals)
}
