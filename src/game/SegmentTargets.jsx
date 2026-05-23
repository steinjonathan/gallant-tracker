import { useEffect } from 'react'
import { segmentColor, segmentIcon, segmentLabel } from './maps'

// Circular progress ring: current vs target
export function TargetRing({ label, current, target }) {
  const deviation = target ? (current - target) / target : 0
  const inRange = Math.abs(deviation) < 0.08
  const ringColor = inRange
    ? '#2BD37A'
    : Math.abs(deviation) < 0.2
      ? '#FFC533'
      : '#FF3B5C'
  const size = 92
  const r = size / 2 - 8
  const circ = 2 * Math.PI * r
  const norm = Math.max(0, Math.min(1, 0.5 + deviation))
  const dash = circ * norm

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r}
            fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5"/>
          <circle cx={size/2} cy={size/2} r={r}
            fill="none" stroke="#2BD37A" strokeWidth="5"
            strokeDasharray={`${circ * 0.16} ${circ}`}
            strokeDashoffset={-circ * 0.42}
            opacity="0.4"/>
          <circle cx={size/2} cy={size/2} r={r}
            fill="none" stroke={ringColor} strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            style={{
              filter: `drop-shadow(0 0 8px ${ringColor})`,
              transition: 'stroke 0.3s, stroke-dasharray 0.15s linear',
            }}/>
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 28, fontWeight: 800,
            color: ringColor,
            textShadow: `0 0 10px ${ringColor}aa`,
            lineHeight: 1, fontVariantNumeric: 'tabular-nums',
          }}>{Math.round(current)}</div>
          <div style={{
            fontSize: 10, color: 'rgba(255,255,255,0.55)', fontWeight: 700,
            letterSpacing: 0.5, marginTop: 2,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          }}>/{target}</div>
        </div>
      </div>
      <div style={{
        fontSize: 10, fontWeight: 800, letterSpacing: 1.5,
        color: 'rgba(255,255,255,0.65)',
      }}>{label}</div>
    </div>
  )
}

// Target spec shown inside the segment cue banner
function TargetSpec({ icon, label, value, unit, color, big = false }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
      <div style={{ fontSize: 14, marginBottom: 2 }}>{icon}</div>
      <div style={{
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: big ? 22 : 18, fontWeight: 800,
        color, lineHeight: 1,
        textShadow: `0 0 10px ${color}66`,
        fontVariantNumeric: 'tabular-nums',
      }}>{value}</div>
      <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', fontWeight: 600, letterSpacing: 0.5 }}>
        {unit}
      </div>
      <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.4)', fontWeight: 700, letterSpacing: 1, marginTop: 2 }}>
        {label}
      </div>
    </div>
  )
}

// Banner that drops in when entering a new segment (auto-dismisses)
export function SegmentCue({ segment, segIndex, onDismiss }) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss && onDismiss(), 4200)
    return () => clearTimeout(t)
  }, [segment.id, onDismiss])

  const color = segmentColor(segment.type)

  return (
    <div style={{
      position: 'absolute', top: 8, left: 12, right: 12, zIndex: 50,
      animation: 'cueDrop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
      pointerEvents: 'none',
    }}>
      <div style={{
        borderRadius: 20, padding: 16,
        background: `linear-gradient(135deg, ${color}40, ${color}10)`,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: `2px solid ${color}`,
        boxShadow: `0 0 40px ${color}aa, inset 0 0 20px ${color}22`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{
            fontSize: 24, width: 44, height: 44, borderRadius: 12,
            background: color, display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 0 16px ${color}`,
          }}>{segmentIcon(segment.type)}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: '#fff', fontWeight: 800, opacity: 0.7 }}>
              {segmentLabel(segment.type)} · {segment.dist.toFixed(1)} km
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', letterSpacing: -0.3,
              textShadow: `0 0 12px ${color}88` }}>
              {segment.label}
            </div>
          </div>
          <div style={{
            padding: '4px 10px', borderRadius: 100,
            background: 'rgba(0,0,0,0.4)',
            fontSize: 11, fontWeight: 700, color: '#fff', letterSpacing: 0.5,
          }}>#{segIndex + 1}</div>
        </div>

        <div style={{
          display: 'flex', gap: 8, padding: 10, borderRadius: 12,
          background: 'rgba(0,0,0,0.45)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}>
          <TargetSpec icon="⚡" label="POTÊNCIA"   value={segment.watts}   unit="W"    color="#FFC533" big/>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.08)', alignSelf: 'stretch' }}/>
          <TargetSpec icon="🚴" label="VELOCIDADE" value={segment.speed}   unit="km/h" color="#9AD6FF"/>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.08)', alignSelf: 'stretch' }}/>
          <TargetSpec icon="🔄" label="CADÊNCIA"   value={segment.cadence} unit="rpm"  color="#A8E6CF"/>
        </div>

        <div style={{
          marginTop: 10, fontSize: 11, color: 'rgba(255,255,255,0.65)',
          textAlign: 'center', fontWeight: 600, letterSpacing: 0.3,
        }}>
          Ajuste sua bike para atingir as metas
        </div>
      </div>
    </div>
  )
}

// Persistent row below the track showing live vs target
export function ActiveTargetRow({ segment, current }) {
  const color = segmentColor(segment.type)
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '10px 12px', borderRadius: 16,
      background: `linear-gradient(135deg, ${color}25, ${color}08)`,
      border: `1px solid ${color}66`,
      boxShadow: `0 0 20px ${color}33`,
    }}>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: 4, minWidth: 56,
      }}>
        <div style={{ fontSize: 22, lineHeight: 1 }}>{segmentIcon(segment.type)}</div>
        <div style={{
          fontSize: 9, fontWeight: 800, letterSpacing: 0.6,
          color, textAlign: 'center', lineHeight: 1.2,
        }}>{segment.label.toUpperCase()}</div>
      </div>
      <div style={{ width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,0.1)' }}/>
      <div style={{ display: 'flex', flex: 1, justifyContent: 'space-around' }}>
        <TargetRing label="WATTS" current={current.watts}   target={segment.watts}/>
        <TargetRing label="KM/H"  current={current.speed}   target={segment.speed}/>
        <TargetRing label="RPM"   current={current.cadence} target={segment.cadence}/>
      </div>
    </div>
  )
}
