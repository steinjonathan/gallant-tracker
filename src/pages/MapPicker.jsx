import { useState, useMemo } from 'react'
import { MAPS, profileFor, segmentColor } from '../game/maps'

// 2D elevation profile SVG
function AltimetryChart({ map, distance, height = 56 }) {
  const prof = useMemo(() => profileFor(map), [map])
  const W = 360, H = height
  const padY = 6
  const range = Math.max(60, prof.maxE - prof.minE)

  const xFor = (d) => (d / prof.totalD) * W
  const yFor = (e) => H - padY - ((e - prof.minE) / range) * (H - padY * 2)

  const pathPts = prof.points
  const pathD = pathPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.d).toFixed(1)} ${yFor(p.e).toFixed(1)}`).join(' ')
  const fillD = `${pathD} L ${W} ${H} L 0 ${H} Z`

  const riderX = Math.min(W, xFor(Math.min(distance, prof.totalD)))
  let riderE = 0
  for (let i = 1; i < pathPts.length; i++) {
    if (distance <= pathPts[i].d) {
      const a = pathPts[i - 1], b = pathPts[i]
      const t = (distance - a.d) / Math.max(0.001, b.d - a.d)
      riderE = a.e + t * (b.e - a.e)
      break
    }
    riderE = pathPts[i].e
  }
  const riderY = yFor(riderE)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      style={{ width: '100%', height, display: 'block' }}>
      <defs>
        <linearGradient id={`alt-fill-${map.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={map.accent} stopOpacity="0.6"/>
          <stop offset="1" stopColor={map.accent} stopOpacity="0.05"/>
        </linearGradient>
        <linearGradient id={`alt-done-${map.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5"/>
          <stop offset="1" stopColor="#fff" stopOpacity="0.05"/>
        </linearGradient>
        <clipPath id={`done-clip-${map.id}`}>
          <rect x="0" y="0" width={riderX} height={H}/>
        </clipPath>
      </defs>

      {/* Segment color bands at top */}
      {pathPts.slice(0, -1).map((p, i) => {
        const next = pathPts[i + 1]
        const seg = map.segments[i]
        const segCol = segmentColor(seg.type)
        return (
          <g key={i}>
            <rect x={xFor(p.d)} y={0} width={xFor(next.d) - xFor(p.d)} height={3}
              fill={segCol} opacity="0.85"/>
            {i > 0 && (
              <line x1={xFor(p.d)} y1={3} x2={xFor(p.d)} y2={H}
                stroke="rgba(255,255,255,0.07)" strokeWidth="0.5"/>
            )}
          </g>
        )
      })}

      {/* Fill */}
      <path d={fillD} fill={`url(#alt-fill-${map.id})`}/>
      <path d={pathD} stroke={map.accent} strokeWidth="1.5" fill="none" opacity="0.8"/>

      {/* Done portion */}
      {distance > 0 && (
        <g clipPath={`url(#done-clip-${map.id})`}>
          <path d={fillD} fill={`url(#alt-done-${map.id})`}/>
          <path d={pathD} stroke="#fff" strokeWidth="2" fill="none"/>
        </g>
      )}

      {/* Rider dot */}
      <circle cx={riderX} cy={riderY} r="4" fill="#fff"/>
      <circle cx={riderX} cy={riderY} r="7" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.4"/>
    </svg>
  )
}

function DifficultyBadge({ level, color }) {
  const dots = { easy: 1, medium: 2, hard: 3 }[level] || 1
  const label = { easy: 'FÁCIL', medium: 'MÉDIO', hard: 'DIFÍCIL' }[level] || 'MÉDIO'
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 4,
      padding: '4px 8px', borderRadius: 100,
      background: `${color}22`, border: `1px solid ${color}55`,
    }}>
      <div style={{ display: 'flex', gap: 2 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{
            width: 5, height: 5, borderRadius: 5,
            background: i <= dots ? color : 'rgba(255,255,255,0.15)',
          }}/>
        ))}
      </div>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, color }}>{label}</div>
    </div>
  )
}

function Stat({ icon, value }) {
  return (
    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ opacity: 0.6 }}>{icon}</span>
      <span style={{
        fontWeight: 700, color: '#fff',
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      }}>{value}</span>
    </div>
  )
}

export default function MapPicker({ onSelect }) {
  const [selected, setSelected] = useState(MAPS[0].id)
  const map = MAPS.find((m) => m.id === selected)

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'radial-gradient(ellipse at 50% 0%, rgba(63,168,240,0.12), transparent 60%), #050812',
      overflowY: 'auto', color: '#fff',
      fontFamily: '-apple-system, system-ui, sans-serif',
    }}>
      <div style={{ padding: '60px 20px 32px' }}>
        <div style={{
          fontSize: 10, letterSpacing: 2, color: 'rgba(255,255,255,0.5)',
          fontWeight: 700, marginBottom: 4,
        }}>NOVA ATIVIDADE</div>
        <div style={{
          fontSize: 28, fontWeight: 800, letterSpacing: -0.5, marginBottom: 20,
        }}>Escolha um mapa</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {MAPS.map((m) => {
            const isSelected = selected === m.id
            return (
              <button key={m.id} onClick={() => setSelected(m.id)} style={{
                textAlign: 'left', cursor: 'pointer',
                padding: 14, borderRadius: 18,
                background: isSelected
                  ? `linear-gradient(135deg, ${m.accent}30, ${m.accent}08)`
                  : 'rgba(255,255,255,0.04)',
                border: `1.5px solid ${isSelected ? m.accent : 'rgba(255,255,255,0.08)'}`,
                boxShadow: isSelected ? `0 0 24px ${m.accent}55` : 'none',
                transition: 'all 0.2s',
                color: '#fff',
                fontFamily: 'inherit',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: `linear-gradient(135deg, ${m.accent}, ${m.accent}88)`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22, flexShrink: 0,
                    boxShadow: `0 0 16px ${m.accent}66`,
                  }}>{m.icon}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: -0.2 }}>{m.name}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>{m.location}</div>
                  </div>
                  <DifficultyBadge level={m.difficulty} color={m.accent}/>
                </div>

                <div style={{
                  borderRadius: 10, overflow: 'hidden',
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  marginBottom: 8,
                }}>
                  <AltimetryChart map={m} distance={0} height={56}/>
                </div>

                <div style={{ display: 'flex', gap: 16 }}>
                  <Stat icon="📏" value={`${m.distance} km`}/>
                  <Stat icon="📈" value={`+${m.elevGain}m`}/>
                  <Stat icon="⏱" value={`~${m.duration}min`}/>
                </div>
              </button>
            )
          })}
        </div>

        <button onClick={() => onSelect(map)} style={{
          width: '100%', height: 56, borderRadius: 16,
          background: `linear-gradient(135deg, ${map.accent}, ${map.accent}cc)`,
          border: 'none', color: '#000',
          fontSize: 14, fontWeight: 800, letterSpacing: 2,
          textTransform: 'uppercase', cursor: 'pointer',
          boxShadow: `0 0 30px ${map.accent}88`,
          fontFamily: 'inherit',
        }}>
          ▶ Iniciar Atividade
        </button>
        <div style={{ height: 20 }}/>
      </div>
    </div>
  )
}

export { AltimetryChart }
