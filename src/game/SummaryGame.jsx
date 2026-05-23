import { useState, useEffect } from 'react'
import { RARITIES, fmtTime, fmtDist, fmtInt, fmtVal } from './gameUtils'
import { Flag } from './Track'

// ─── Contagem animada ─────────────────────────────────────────────────────────
function AnimatedCount({ target, duration = 1800 }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    let start = null
    const step = (ts) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * target))
      if (progress < 1) requestAnimationFrame(step)
    }
    const raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return <>{value.toLocaleString('pt-BR')}</>
}

// ─── Troféu da raridade mais alta ─────────────────────────────────────────────
function TrophyCard({ collected }) {
  const ranks = ['bronze', 'silver', 'gold', 'platinum']
  const topRarity = collected.length
    ? ranks.reduce((best, r) => {
        const has = collected.some((c) => c.rarity === r)
        return has && ranks.indexOf(r) > ranks.indexOf(best) ? r : best
      }, 'bronze')
    : null

  if (!topRarity) return null
  const r = RARITIES[topRarity]
  const count = collected.filter((c) => c.rarity === topRarity).length

  return (
    <div style={{
      padding: '18px 20px', borderRadius: 20, marginBottom: 12,
      background: `linear-gradient(135deg, ${r.color}22, ${r.glow}0a)`,
      border: `1.5px solid ${r.glow}55`,
      boxShadow: `0 0 40px ${r.glow}33`,
      display: 'flex', alignItems: 'center', gap: 16,
      animation: 'toastPop 0.6s ease-out',
    }}>
      <div style={{ animation: 'troféuSpin 3s ease-in-out infinite alternate' }}>
        <Flag rarity={topRarity} size={64}/>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 11, letterSpacing: 1.8, fontWeight: 800,
          color: 'rgba(255,255,255,0.5)', marginBottom: 2 }}>MELHOR RARIDADE</div>
        <div style={{
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: 28, fontWeight: 800, color: r.glow,
          textShadow: `0 0 20px ${r.glow}`,
          lineHeight: 1,
        }}>{r.name}</div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>
          {count} checkpoint{count !== 1 ? 's' : ''} coletado{count !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  )
}

// ─── Grade de stats ───────────────────────────────────────────────────────────
function StatGrid({ result }) {
  const stats = [
    { label: 'DISTÂNCIA',    value: fmtDist(result.distance),          unit: 'km'   },
    { label: 'DURAÇÃO',      value: fmtTime(result.duration),          unit: ''     },
    { label: 'VELOCIDADE',   value: result.avgSpeed > 0 ? fmtVal(result.avgSpeed, 1) : '—', unit: 'km/h' },
    { label: 'CALORIAS',     value: result.calories > 0 ? fmtInt(result.calories) : '—', unit: 'kcal' },
    { label: 'CHECKPOINTS',  value: result.collected.length,           unit: ''     },
    { label: 'PONTOS',       value: result.points.toLocaleString('pt-BR'), unit: '' },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
      {stats.map((s) => (
        <div key={s.label} style={{
          padding: '10px 12px', borderRadius: 14,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}>
          <div style={{ fontSize: 9, letterSpacing: 1.2, color: 'rgba(255,255,255,0.45)',
            fontWeight: 700, marginBottom: 3 }}>{s.label}</div>
          <div style={{
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontSize: 18, fontWeight: 700, color: '#fff', lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}>{s.value} <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>{s.unit}</span></div>
        </div>
      ))}
    </div>
  )
}

// ─── Lista de checkpoints coletados ──────────────────────────────────────────
function CheckpointList({ collected }) {
  if (!collected.length) return (
    <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: 13, padding: '16px 0' }}>
      Nenhum checkpoint coletado
    </div>
  )
  const counts = { bronze: 0, silver: 0, gold: 0, platinum: 0 }
  collected.forEach((c) => { counts[c.rarity] = (counts[c.rarity] || 0) + 1 })

  return (
    <div>
      <div style={{ fontSize: 10, letterSpacing: 1.5, color: 'rgba(255,255,255,0.4)',
        fontWeight: 700, marginBottom: 8 }}>CHECKPOINTS POR RARIDADE</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {Object.entries(counts).filter(([, v]) => v > 0).map(([rarity, count]) => {
          const r = RARITIES[rarity]
          return (
            <div key={rarity} style={{
              flex: 1, padding: '10px 8px', borderRadius: 12, textAlign: 'center',
              background: `${r.color}18`, border: `1px solid ${r.color}44`,
            }}>
              <Flag rarity={rarity} size={28}/>
              <div style={{
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 20, fontWeight: 800, color: r.glow, marginTop: 2,
              }}>{count}</div>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.8 }}>{r.name}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── SummaryGame ──────────────────────────────────────────────────────────────
// result: { points, distance, duration, calories, avgSpeed, collected }
// saving: bool — true enquanto salva no Supabase
export default function SummaryGame({ result, saving, onNewActivity, onViewHistory, onExitGuest, isGuest }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#050812', overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
      fontFamily: '-apple-system, system-ui, sans-serif',
    }}>
      {/* Confetti overlay */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${(i * 7.3) % 100}%`,
            top: -20,
            width: 6 + (i % 4) * 2,
            height: 6 + (i % 4) * 2,
            borderRadius: (i % 3 === 0) ? '50%' : 2,
            background: ['#FFD84D', '#2BD37A', '#FF3B5C', '#7CE0FF', '#FF9A4D'][i % 5],
            animation: `confetti ${2 + (i % 3) * 0.7}s ease-out ${(i * 0.12)}s forwards`,
            opacity: 0,
          }}/>
        ))}
      </div>

      {/* Scrollable content */}
      <div style={{
        position: 'relative', zIndex: 1,
        flex: 1, overflowY: 'auto', overflowX: 'hidden',
        padding: '40px 16px 16px',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 13, letterSpacing: 2, color: 'rgba(255,255,255,0.4)',
            fontWeight: 700, marginBottom: 8 }}>ATIVIDADE CONCLUÍDA</div>

          {result.map && (
            <div style={{
              fontSize: 15, fontWeight: 700, marginBottom: 8,
              color: result.map.accent,
              textShadow: `0 0 10px ${result.map.accent}66`,
              letterSpacing: -0.2,
            }}>{result.map.icon} {result.map.name}</div>
          )}

          {/* Pontos grandes animados */}
          <div style={{ marginBottom: 4 }}>
            <span style={{
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 72, fontWeight: 800, color: '#FFD84D',
              textShadow: '0 0 40px rgba(255,215,77,0.7)',
              lineHeight: 1, fontVariantNumeric: 'tabular-nums',
            }}>
              <AnimatedCount target={result.points}/>
            </span>
          </div>
          <div style={{ fontSize: 13, letterSpacing: 1.5, color: 'rgba(255,215,77,0.7)', fontWeight: 600 }}>
            PONTOS TOTAIS
          </div>
        </div>

        {/* Troféu */}
        <TrophyCard collected={result.collected}/>

        {/* Stats */}
        <StatGrid result={result}/>

        {/* Breakdown */}
        <CheckpointList collected={result.collected}/>

        {/* Guest warning */}
        {isGuest && (
          <div style={{
            marginTop: 16, padding: '12px 16px', borderRadius: 14,
            background: 'rgba(255,197,51,0.08)', border: '1px solid rgba(255,197,51,0.3)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontSize: 18 }}>⚠️</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#FFC533' }}>Modo visitante</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
                Esta atividade não foi salva. Crie uma conta para guardar seu histórico.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Botões fixos */}
      <div style={{
        position: 'relative', zIndex: 2,
        padding: '12px 16px 28px',
        background: 'linear-gradient(to top, rgba(5,8,18,1) 60%, transparent)',
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        {isGuest && (
          <button onClick={onExitGuest} style={{
            height: 52, borderRadius: 16,
            background: 'linear-gradient(135deg, #FFD84D, #FFA500)',
            border: 'none', color: '#1a0a00',
            fontSize: 15, fontWeight: 800, letterSpacing: 0.5,
            cursor: 'pointer', boxShadow: '0 0 24px rgba(255,215,77,0.5)',
          }}>
            Criar conta para salvar resultados
          </button>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onNewActivity} style={{
            flex: 1, height: 52, borderRadius: 16,
            background: saving ? 'rgba(43,211,122,0.2)' : 'linear-gradient(135deg, #2BD37A, #15C060)',
            border: `1px solid ${saving ? 'rgba(43,211,122,0.4)' : 'transparent'}`,
            color: saving ? '#2BD37A' : '#00200d',
            fontSize: 14, fontWeight: 800, letterSpacing: 0.5,
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: saving ? 'none' : '0 0 20px rgba(43,211,122,0.4)',
          }} disabled={saving}>
            {saving ? 'Salvando…' : '▶ NOVA ATIVIDADE'}
          </button>
          {!isGuest && (
            <button onClick={onViewHistory} style={{
              flex: 1, height: 52, borderRadius: 16,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: 'rgba(255,255,255,0.8)',
              fontSize: 14, fontWeight: 700, letterSpacing: 0.5,
              cursor: saving ? 'not-allowed' : 'pointer',
            }} disabled={saving}>
              Histórico
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
