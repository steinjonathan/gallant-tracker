import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useTicker, RARITIES } from './gameUtils'

// ─── Flag SVG ─────────────────────────────────────────────────────────────────
export function Flag({ rarity = 'bronze', size = 56 }) {
  const r = RARITIES[rarity]
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 56 70"
      style={{ filter: `drop-shadow(0 0 12px ${r.glow}88)` }}>
      <defs>
        <linearGradient id={`flag-${rarity}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={r.glow}/>
          <stop offset="0.5" stopColor={r.color}/>
          <stop offset="1" stopColor={r.color} stopOpacity="0.9"/>
        </linearGradient>
      </defs>
      <rect x="25" y="6" width="3" height="60" rx="1.5" fill="#2a2a2a"/>
      <path d="M28 8 L52 16 L28 26 Z" fill={`url(#flag-${rarity})`} stroke={r.glow} strokeWidth="1"/>
      <path d="M28 10 L45 16 L28 22 Z" fill="#000" opacity="0.15"/>
      <rect x="32" y="11" width="3" height="3" fill="#000" opacity="0.25"/>
      <rect x="38" y="13" width="3" height="3" fill="#000" opacity="0.25"/>
      <rect x="35" y="15" width="3" height="3" fill="#fff" opacity="0.3"/>
      <ellipse cx="26.5" cy="66" rx="10" ry="2" fill="#000" opacity="0.5"/>
      {Array.from({ length: r.stars }).map((_, i) => (
        <circle key={i} cx={14 + i * 7} cy={66} r="1.8" fill={r.glow}/>
      ))}
    </svg>
  )
}

// ─── Particles ────────────────────────────────────────────────────────────────
export function ParticleField({ color, count = 12 }) {
  const particles = useMemo(() =>
    Array.from({ length: count }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 2,
      dur: 0.8 + Math.random() * 1.2,
      size: 2 + Math.random() * 4,
    })), [count])

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>
      {particles.map((p) => (
        <div key={p.id} style={{
          position: 'absolute',
          left: `${p.x}%`, bottom: -10,
          width: p.size, height: p.size,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 8px ${color}`,
          animation: `partFloat ${p.dur}s ease-out ${p.delay}s infinite`,
        }}/>
      ))}
    </div>
  )
}

// ─── Vertical Track ───────────────────────────────────────────────────────────
export function VerticalTrack({ distance, checkpoints, zone, paused, onCollect }) {
  const VISIBLE_KM = 0.8
  const [flashes, setFlashes] = useState([])
  const [scroll, setScroll] = useState(0)
  const prevDist = useRef(0)

  // Detect checkpoint collections
  useEffect(() => {
    checkpoints.forEach((cp) => {
      if (!cp.collected && prevDist.current < cp.distance && distance >= cp.distance) {
        onCollect(cp)
        setFlashes((f) => [...f, { id: cp.id + '-' + Date.now(), rarity: cp.previewRarity, t: Date.now() }])
      }
    })
    prevDist.current = distance
  }, [distance, checkpoints, onCollect])

  // Clean old flashes
  useEffect(() => {
    const t = setInterval(() => setFlashes((f) => f.filter((x) => Date.now() - x.t < 600)), 200)
    return () => clearInterval(t)
  }, [])

  // Scrolling animation
  useTicker((dt) => {
    if (paused) return
    setScroll((s) => s + dt * 120 * (zone.key === 'hard' ? 1.6 : zone.key === 'med' ? 1.2 : 0.9))
  }, !paused)

  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%', overflow: 'hidden',
      background: `radial-gradient(ellipse at 50% 100%, ${zone.color}25 0%, transparent 60%), #050812`,
    }}>
      {/* Zone glow top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 180,
        background: `linear-gradient(to bottom, ${zone.color}40, transparent)`,
        pointerEvents: 'none', zIndex: 1,
        animation: paused ? 'none' : `zonePulse ${zone.key === 'hard' ? 0.6 : zone.key === 'med' ? 0.9 : 1.4}s ease-in-out infinite`,
      }}/>

      {/* Perspective road */}
      <svg viewBox="0 0 300 500" preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 2 }}>
        <defs>
          <linearGradient id="roadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={zone.color} stopOpacity="0.08"/>
            <stop offset="1" stopColor={zone.color} stopOpacity="0.35"/>
          </linearGradient>
          <linearGradient id="edgeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={zone.color} stopOpacity="0.3"/>
            <stop offset="1" stopColor={zone.color} stopOpacity="1"/>
          </linearGradient>
        </defs>
        <path d="M 110 0 L 190 0 L 260 500 L 40 500 Z" fill="url(#roadGrad)"/>
        <path d="M 110 0 L 40 500" stroke="url(#edgeGrad)" strokeWidth="2"/>
        <path d="M 190 0 L 260 500" stroke="url(#edgeGrad)" strokeWidth="2"/>
        {[0,1,2,3,4,5,6,7].map((i) => {
          const t = ((i * 80 + scroll) % 640) / 640
          const y = t * 500
          const w = 2 + t * 10
          const h = 8 + t * 40
          return <rect key={i} x={150 - w/2} y={y} width={w} height={h}
            fill={zone.color} opacity={0.3 + t * 0.6} rx={1}/>
        })}
        {[0,1,2,3,4,5].map((i) => {
          const t = ((i * 100 + scroll) % 600) / 600
          const y = t * 500
          const leftX = 110 - (110 - 40) * t
          const rightX = 190 + (260 - 190) * t
          const w = 10 + t * 30
          return (
            <g key={i} opacity={0.15 + t * 0.35}>
              <rect x={leftX - w} y={y} width={w} height={4 + t*8} fill={zone.color} rx="1"/>
              <rect x={rightX} y={y} width={w} height={4 + t*8} fill={zone.color} rx="1"/>
            </g>
          )
        })}
      </svg>

      {/* Checkpoints */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
        {checkpoints.map((cp) => {
          const deltaKm = cp.distance - distance
          if (deltaKm < -0.05 || deltaKm > VISIBLE_KM) return null
          const t = 1 - (deltaKm / VISIBLE_KM)
          const yPct = t * 100
          const scale = 0.3 + t * 0.9
          const opacity = cp.collected ? 0 : Math.min(1, 0.3 + t * 1.2)
          return (
            <div key={cp.id} style={{
              position: 'absolute',
              top: `${yPct}%`, left: '50%',
              transform: `translate(-50%, -90%) scale(${scale})`,
              opacity, transition: 'opacity 0.2s',
              pointerEvents: 'none',
            }}>
              <Flag rarity={cp.previewRarity} size={48}/>
            </div>
          )
        })}
      </div>

      {/* Collection flashes */}
      {flashes.map((f) => (
        <div key={f.id} style={{
          position: 'absolute', inset: 0, zIndex: 20, pointerEvents: 'none',
          background: `radial-gradient(circle at 50% 60%, ${RARITIES[f.rarity].glow}, transparent 60%)`,
          animation: 'flashBurst 0.5s ease-out forwards',
        }}/>
      ))}

      {/* Rider */}
      <div style={{
        position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
        zIndex: 10, width: 60, height: 60,
        filter: `drop-shadow(0 0 16px ${zone.color})`,
      }}>
        <svg viewBox="0 0 60 60" width="60" height="60">
          <defs>
            <radialGradient id="rider" cx="0.5" cy="0.4">
              <stop offset="0" stopColor="#fff"/>
              <stop offset="0.6" stopColor={zone.color}/>
              <stop offset="1" stopColor={zone.color} stopOpacity="0.2"/>
            </radialGradient>
          </defs>
          <circle cx="30" cy="30" r="18" fill="url(#rider)"/>
          <circle cx="30" cy="30" r="22" fill="none" stroke={zone.color} strokeWidth="2" opacity="0.6">
            <animate attributeName="r" values="18;28;18" dur="1.4s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.8;0;0.8" dur="1.4s" repeatCount="indefinite"/>
          </circle>
          <g transform="translate(15,18)">
            <circle cx="6" cy="18" r="5" fill="none" stroke="#fff" strokeWidth="1.8"/>
            <circle cx="24" cy="18" r="5" fill="none" stroke="#fff" strokeWidth="1.8"/>
            <path d="M6 18 L15 8 L24 18 M15 8 L18 18" stroke="#fff" strokeWidth="1.5" fill="none"/>
          </g>
        </svg>
      </div>

      {zone.key === 'hard' && !paused && <ParticleField color={zone.color}/>}
      {zone.key === 'med'  && !paused && <ParticleField color={zone.color} count={6}/>}
    </div>
  )
}
