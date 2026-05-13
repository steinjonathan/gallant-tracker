import { useState, useEffect, useRef, useCallback } from 'react'
import {
  ZONES, RARITIES, zoneForWatts, generateTrack,
  rarityForAvgWatts, pointsForCollection,
  useTicker, fmtTime, fmtDist, fmtInt, fmtVal,
} from './gameUtils'
import { VerticalTrack, Flag } from './Track'

// ─── Sparkline de watts ───────────────────────────────────────────────────────
function WattSparkline({ watts, zone, paused }) {
  const [history, setHistory] = useState(Array(24).fill(0))
  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setHistory((h) => [...h.slice(1), watts || 0]), 200)
    return () => clearInterval(t)
  }, [watts, paused])
  const max = 400
  return (
    <svg width={100} height={48} viewBox="0 0 100 48">
      {history.map((w, i) => {
        const h = Math.min(1, w / max) * 44
        const z = zoneForWatts(w)
        return <rect key={i} x={i * 4} y={48 - h} width={3} height={h}
          fill={z.color} opacity={0.4 + (i / history.length) * 0.6} rx={1}/>
      })}
    </svg>
  )
}

// ─── Pill de métrica ──────────────────────────────────────────────────────────
function MetricPill({ label, value, unit, accent = '#9AD6FF' }) {
  return (
    <div style={{
      padding: '8px 10px', borderRadius: 14,
      background: 'rgba(255,255,255,0.04)',
      border: `1px solid ${accent}22`,
      flex: '1 1 0', minWidth: 0,
    }}>
      <div style={{ fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase',
        color: 'rgba(255,255,255,0.55)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <div style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 22, fontWeight: 700, color: accent, lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}>{value}</div>
        {unit && <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: 500 }}>{unit}</div>}
      </div>
    </div>
  )
}

// ─── Contador de pontos ───────────────────────────────────────────────────────
function PointCounter({ points, bumped }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '6px 12px', borderRadius: 100,
      background: 'linear-gradient(135deg, rgba(255,215,77,0.2), rgba(255,215,77,0.05))',
      border: '1px solid rgba(255,215,77,0.35)',
      boxShadow: bumped ? '0 0 24px rgba(255,215,77,0.6)' : '0 0 10px rgba(255,215,77,0.15)',
      transform: bumped ? 'scale(1.08)' : 'scale(1)',
      transition: 'transform 0.2s, box-shadow 0.3s',
    }}>
      <svg width="14" height="14" viewBox="0 0 14 14">
        <path d="M7 1 L8.8 5.2 L13.2 5.6 L9.8 8.5 L10.8 12.8 L7 10.4 L3.2 12.8 L4.2 8.5 L0.8 5.6 L5.2 5.2 Z"
          fill="#FFD84D" stroke="#FFE866" strokeWidth="0.5"/>
      </svg>
      <div style={{
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: 16, fontWeight: 800, color: '#FFE866',
        fontVariantNumeric: 'tabular-nums',
      }}>{points.toLocaleString('pt-BR')}</div>
    </div>
  )
}

// ─── Toast de coleta ──────────────────────────────────────────────────────────
function CollectionToast({ item }) {
  if (!item) return null
  const r = RARITIES[item.rarity]
  return (
    <div style={{
      position: 'absolute', top: 80, left: '50%',
      transform: 'translateX(-50%)', zIndex: 30,
      animation: 'toastPop 1.2s ease-out forwards',
      pointerEvents: 'none',
    }}>
      <div style={{
        padding: '10px 18px', borderRadius: 100,
        background: `linear-gradient(135deg, ${r.color}, ${r.glow})`,
        boxShadow: `0 0 30px ${r.glow}, 0 4px 20px rgba(0,0,0,0.4)`,
        display: 'flex', alignItems: 'center', gap: 10,
        border: `2px solid ${r.glow}`,
      }}>
        <div style={{ fontSize: 18 }}>🏁</div>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 1.5, fontWeight: 800, color: '#0a0a0a' }}>{r.name}</div>
          <div style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 18, fontWeight: 800, color: '#0a0a0a', lineHeight: 1,
          }}>+{item.points} pts</div>
        </div>
      </div>
    </div>
  )
}

// ─── Indicador lateral de zona ────────────────────────────────────────────────
function ZoneIndicator({ zone, watts }) {
  const pct = Math.min(100, ((watts || 0) / 400) * 100)
  return (
    <div style={{
      position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
      width: 8, height: 200, borderRadius: 6,
      background: 'rgba(255,255,255,0.06)', zIndex: 10, overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.08)',
    }}>
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: `${pct}%`,
        background: `linear-gradient(to top, ${zone.color}, ${zone.glow})`,
        boxShadow: `0 0 16px ${zone.color}`,
        transition: 'height 0.2s, background 0.4s',
      }}/>
      {[40, 65].map((p) => (
        <div key={p} style={{
          position: 'absolute', left: 0, right: 0, bottom: `${p}%`,
          height: 1, background: 'rgba(255,255,255,0.3)',
        }}/>
      ))}
    </div>
  )
}

// ─── ActivityGame ─────────────────────────────────────────────────────────────
// btData: dados vindos do useBluetooth hook (speed, cadence, power, distance, calories)
// elapsed: segundos desde o início (controlado pelo Dashboard)
// paused: bool
// onPause: fn
// onFinish: fn(result)
export default function ActivityGame({ btData, elapsed, paused, onPause, onFinish }) {
  const watts    = btData?.power    ?? 0
  const speed    = btData?.speed    ?? 0
  const cadence  = btData?.cadence  ?? 0
  const distance = btData?.distance ?? 0
  const calories = btData?.calories ?? 0

  const zone = zoneForWatts(watts)

  const [points, setPoints]     = useState(0)
  const [collected, setCollected] = useState([])
  const [toast, setToast]       = useState(null)
  const [bump, setBump]         = useState(false)
  const [flash, setFlash]       = useState(null)

  const [track, setTrack]       = useState(() => generateTrack(20, 0.4))

  const wattsHistory = useRef([])

  // Acumula histórico de watts para calcular raridade
  useTicker(() => {
    if (paused) return
    wattsHistory.current.push(watts)
    if (wattsHistory.current.length > 600) wattsHistory.current.shift()
  }, !paused)

  const handleCollect = useCallback((cp) => {
    const recent = wattsHistory.current.slice(-90)
    const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 50
    const actualRarity = rarityForAvgWatts(avg)
    const pts = pointsForCollection(actualRarity, avg)

    setPoints((p) => p + pts)
    setCollected((c) => [...c, { ...cp, rarity: actualRarity, points: pts }])
    setTrack((t) => t.map((x) => x.id === cp.id ? { ...x, collected: true } : x))
    setToast({ rarity: actualRarity, points: pts, id: cp.id })
    setBump(true)
    setFlash(RARITIES[actualRarity].glow)
    setTimeout(() => setBump(false), 280)
    setTimeout(() => setToast(null), 1200)
    setTimeout(() => setFlash(null), 400)
  }, [])

  const next = track.find((cp) => !cp.collected && cp.distance > distance)
  const distToNext = next ? (next.distance - distance) : 0

  const handleFinish = () => {
    onFinish({
      points, distance, duration: elapsed,
      calories, collected,
      avgSpeed: elapsed > 0 ? (distance / (elapsed / 3600)) : 0,
    })
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: '#050812', overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
      fontFamily: '-apple-system, system-ui, sans-serif',
    }}>
      {/* Flash de coleta */}
      {flash && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 100, pointerEvents: 'none',
          background: `radial-gradient(circle at 50% 50%, ${flash}, transparent 70%)`,
          animation: 'flashFull 0.4s ease-out forwards',
        }}/>
      )}

      {/* TOP BAR */}
      <div style={{
        position: 'relative', zIndex: 20,
        padding: '16px 16px 12px',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <button onClick={onPause} style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)',
          color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}>
          {paused
            ? <svg width="14" height="16" viewBox="0 0 14 16"><path d="M2 1 L13 8 L2 15 Z" fill="#fff"/></svg>
            : <svg width="12" height="16" viewBox="0 0 12 16"><rect x="1" y="1" width="3.5" height="14" fill="#fff" rx="1"/><rect x="7.5" y="1" width="3.5" height="14" fill="#fff" rx="1"/></svg>
          }
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, letterSpacing: 1.2, color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
            ZONA ATUAL · POTÊNCIA
          </div>
          <div style={{
            fontSize: 18, fontWeight: 800, color: zone.color,
            letterSpacing: 0.5, textShadow: `0 0 10px ${zone.color}88`,
          }}>{zone.label}</div>
        </div>
        <PointCounter points={points} bumped={bump}/>
      </div>

      {/* TRACK */}
      <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        <VerticalTrack
          distance={distance}
          checkpoints={track}
          zone={zone}
          paused={paused}
          onCollect={handleCollect}
        />
        <ZoneIndicator zone={zone} watts={watts}/>

        {/* Próximo checkpoint */}
        {next && (
          <div style={{
            position: 'absolute', top: 16, right: 16, zIndex: 15,
            padding: '8px 12px', borderRadius: 12,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)',
            border: `1px solid ${RARITIES[next.previewRarity].color}55`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Flag rarity={next.previewRarity} size={20}/>
            <div>
              <div style={{ fontSize: 9, letterSpacing: 1, color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>PRÓXIMO</div>
              <div style={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 14, fontWeight: 700, color: '#fff',
                fontVariantNumeric: 'tabular-nums',
              }}>{(distToNext * 1000).toFixed(0)}m</div>
            </div>
          </div>
        )}

        <CollectionToast item={toast}/>
      </div>

      {/* PAINEL DE MÉTRICAS */}
      <div style={{
        position: 'relative', zIndex: 20,
        padding: '12px 16px',
        background: 'linear-gradient(to top, rgba(5,8,18,0.98), rgba(5,8,18,0.7))',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}>
        {/* Potência (grande) */}
        <div style={{
          padding: '14px 16px', borderRadius: 16, marginBottom: 10,
          background: `linear-gradient(135deg, ${zone.color}18, rgba(0,0,0,0))`,
          border: `1px solid ${zone.color}55`,
          boxShadow: `0 0 24px ${zone.color}33, inset 0 0 16px ${zone.color}11`,
          display: 'flex', alignItems: 'center', gap: 16,
          animation: paused ? 'none' : `powerPulse ${zone.key === 'hard' ? 0.5 : zone.key === 'med' ? 0.9 : 1.4}s ease-in-out infinite`,
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'rgba(255,255,255,0.6)', fontWeight: 700 }}>POTÊNCIA</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <div style={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 52, fontWeight: 800, color: zone.color, lineHeight: 1,
                textShadow: `0 0 20px ${zone.color}aa`,
                fontVariantNumeric: 'tabular-nums',
              }}>{watts > 0 ? fmtInt(watts) : '—'}</div>
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>W</div>
            </div>
          </div>
          <WattSparkline watts={watts} zone={zone} paused={paused}/>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <MetricPill label="VELOCIDADE" value={speed > 0 ? fmtVal(speed, 1) : '—'} unit="km/h" accent="#9AD6FF"/>
          <MetricPill label="CADÊNCIA"   value={cadence > 0 ? fmtInt(cadence) : '—'} unit="rpm" accent="#9AD6FF"/>
          <MetricPill label="DURAÇÃO"    value={fmtTime(elapsed)} unit="" accent="#C8F0FF"/>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <MetricPill label="DISTÂNCIA"  value={fmtDist(distance)} unit="km"   accent="#C8F0FF"/>
          <MetricPill label="KCAL"       value={calories > 0 ? fmtInt(calories) : '—'} unit="" accent="#FFB870"/>
          <MetricPill label="PONTOS"     value={points.toLocaleString('pt-BR')} unit="" accent="#FFD84D"/>
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={onPause} style={{
            flex: 1, height: 48, borderRadius: 14,
            background: paused ? 'linear-gradient(135deg, #2BD37A, #15E66E)' : 'rgba(255,255,255,0.08)',
            border: `1px solid ${paused ? '#2BD37A' : 'rgba(255,255,255,0.15)'}`,
            color: paused ? '#003318' : '#fff',
            fontSize: 13, fontWeight: 700, letterSpacing: 1,
            textTransform: 'uppercase', cursor: 'pointer',
            boxShadow: paused ? '0 0 20px rgba(43,211,122,0.5)' : 'none',
          }}>
            {paused ? '▶ RETOMAR' : '❚❚ PAUSAR'}
          </button>
          <button onClick={handleFinish} style={{
            flex: 1, height: 48, borderRadius: 14,
            background: 'rgba(255,59,92,0.15)', border: '1px solid #FF3B5C',
            color: '#FF3B5C', fontSize: 13, fontWeight: 700,
            letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>
            ■ FINALIZAR
          </button>
        </div>
      </div>
    </div>
  )
}
