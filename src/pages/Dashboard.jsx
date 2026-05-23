import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useBluetooth } from '../hooks/useBluetooth'
import ActivityGame from '../game/ActivityGame'
import SummaryGame from '../game/SummaryGame'
import MapPicker from './MapPicker'
import { useBikeSimulator, SIM_FRAMES } from '../dev/useBikeSimulator'

const IS_DEV = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'

// ─── Dashboard ────────────────────────────────────────────────────────────────
// Tela principal: lobby → playing → summary
// Faz a integração do jogo com o Bluetooth e o Supabase
export default function Dashboard({ user, isGuest, onExitGuest }) {
  const navigate = useNavigate()
  const { status, data, errorMsg, connect, disconnect } = useBluetooth()
  const { simActive, simData, simStatus, toggleSim }   = useBikeSimulator()

  const effectiveStatus = IS_DEV && simActive ? simStatus : status
  const effectiveData   = IS_DEV && simActive ? simData   : data

  // screen: 'lobby' | 'map-select' | 'playing' | 'summary'
  const [screen,   setScreen]   = useState('lobby')
  const [activeMap, setActiveMap] = useState(null)
  const [paused,   setPaused]   = useState(false)
  const [elapsed,  setElapsed]  = useState(0)
  const [result,   setResult]   = useState(null)
  const [saving,   setSaving]   = useState(false)

  // Activity Supabase row id (null in guest mode)
  const activityIdRef = useRef(null)
  const timerRef      = useRef(null)
  const logTimerRef   = useRef(null)
  const lastDataRef   = useRef(null)

  // Keep lastDataRef fresh (tracks whichever data source is active)
  useEffect(() => { lastDataRef.current = effectiveData }, [effectiveData])

  // ── Start activity ──────────────────────────────────────────────────────────
  const startActivity = useCallback(async (map) => {
    setActiveMap(map)
    setElapsed(0)
    setPaused(false)

    if (!isGuest) {
      const { data: row, error } = await supabase
        .from('activities')
        .insert({ user_id: user.id, started_at: new Date().toISOString() })
        .select()
        .single()
      if (error) { alert('Erro ao iniciar atividade: ' + error.message); return }
      activityIdRef.current = row.id

      // Log a data point every 2 seconds
      logTimerRef.current = setInterval(async () => {
        const d = lastDataRef.current
        if (!d || !activityIdRef.current) return
        await supabase.from('activity_data_points').insert({
          activity_id: activityIdRef.current,
          speed:    d.speed    ?? null,
          cadence:  d.cadence  ?? null,
          power:    d.power    ?? null,
          distance: d.distance ?? null,
          calories: d.calories ?? null,
        })
      }, 2000)
    }

    // Duration timer
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
    setScreen('playing')
  }, [isGuest, user])

  // ── Pause / resume ──────────────────────────────────────────────────────────
  const handlePause = useCallback(() => {
    setPaused((p) => {
      if (p) {
        // Resuming — restart timer
        timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
      } else {
        // Pausing — stop timer
        clearInterval(timerRef.current)
      }
      return !p
    })
  }, [])

  // ── Finish activity ─────────────────────────────────────────────────────────
  const handleFinish = useCallback(async (gameResult) => {
    clearInterval(timerRef.current)
    clearInterval(logTimerRef.current)
    setPaused(false)

    setResult(gameResult)
    setScreen('summary')

    if (isGuest || !activityIdRef.current) return

    setSaving(true)
    const avgSpeed = gameResult.avgSpeed || 0
    const totalPts = gameResult.collected.reduce((s, c) => s + c.points, 0)

    await supabase.from('activities').update({
      ended_at:         new Date().toISOString(),
      duration_seconds: gameResult.duration,
      avg_speed:        avgSpeed > 0 ? +avgSpeed.toFixed(2) : null,
      total_distance:   gameResult.distance  || null,
      total_calories:   gameResult.calories  || null,
    }).eq('id', activityIdRef.current)

    activityIdRef.current = null
    setSaving(false)
  }, [isGuest])

  // ── New activity ────────────────────────────────────────────────────────────
  const handleNewActivity = useCallback(() => {
    setResult(null)
    setActiveMap(null)
    setScreen('lobby')
  }, [])

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => () => {
    clearInterval(timerRef.current)
    clearInterval(logTimerRef.current)
  }, [])

  // ── MAP SELECT ──────────────────────────────────────────────────────────────
  if (screen === 'map-select') {
    return <MapPicker onSelect={(map) => startActivity(map)}/>
  }

  // ── PLAYING ─────────────────────────────────────────────────────────────────
  if (screen === 'playing' && activeMap) {
    return (
      <ActivityGame
        map={activeMap}
        btData={effectiveData}
        elapsed={elapsed}
        paused={paused}
        onPause={handlePause}
        onFinish={handleFinish}
      />
    )
  }

  // ── SUMMARY ─────────────────────────────────────────────────────────────────
  if (screen === 'summary' && result) {
    return (
      <SummaryGame
        result={result}
        saving={saving}
        isGuest={isGuest}
        onNewActivity={handleNewActivity}
        onViewHistory={() => navigate('/historico')}
        onExitGuest={onExitGuest}
      />
    )
  }

  // ── LOBBY ────────────────────────────────────────────────────────────────────
  const connected = effectiveStatus === 'connected'

  return (
    <div style={{
      minHeight: '100dvh',
      background: '#050812',
      display: 'flex', flexDirection: 'column',
      fontFamily: '-apple-system, system-ui, sans-serif',
      color: '#fff',
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 20px 0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #2BD37A, #0d8a4a)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 16px rgba(43,211,122,0.4)',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
              <circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/>
              <path d="M15 6a1 1 0 0 0-1-1h-4L7 17.5"/>
              <path d="M15 6l3 11.5"/><path d="M9 6h9"/>
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: 0.5 }}>Gallant Tracker</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isGuest && (
            <button
              onClick={() => navigate('/historico')}
              style={{
                padding: '6px 14px', borderRadius: 10,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.7)', fontSize: 13, cursor: 'pointer',
              }}>
              Histórico
            </button>
          )}
          {isGuest ? (
            <button onClick={onExitGuest} style={{
              padding: '6px 14px', borderRadius: 10,
              background: 'rgba(43,211,122,0.12)',
              border: '1px solid rgba(43,211,122,0.3)',
              color: '#2BD37A', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}>
              Criar conta
            </button>
          ) : (
            <button onClick={async () => { await disconnect(); await supabase.auth.signOut() }} style={{
              padding: '6px 14px', borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'rgba(255,255,255,0.5)', fontSize: 13, cursor: 'pointer',
            }}>
              Sair
            </button>
          )}
        </div>
      </div>

      {/* Guest banner */}
      {isGuest && (
        <div style={{
          margin: '16px 20px 0',
          padding: '10px 16px', borderRadius: 12,
          background: 'rgba(255,197,51,0.08)', border: '1px solid rgba(255,197,51,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 13, color: '#FFC533' }}>⚠️ Modo visitante — dados não são salvos</span>
          <button onClick={onExitGuest} style={{
            fontSize: 12, color: '#FFC533', background: 'none', border: 'none',
            textDecoration: 'underline', cursor: 'pointer', padding: 0,
          }}>Criar conta</button>
        </div>
      )}

      {/* Content */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '24px 20px',
        gap: 20,
      }}>
        {/* Dev simulator panel — localhost only */}
        {IS_DEV && (
          <div style={{
            width: '100%', maxWidth: 440,
            padding: '14px 18px', borderRadius: 16,
            background: simActive
              ? 'rgba(255,140,0,0.1)'
              : 'rgba(255,255,255,0.03)',
            border: `1px solid ${simActive ? 'rgba(255,140,0,0.5)' : 'rgba(255,255,255,0.08)'}`,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 10, letterSpacing: 1.5, fontWeight: 800,
                color: simActive ? '#FF8C00' : 'rgba(255,255,255,0.35)',
                marginBottom: 2,
              }}>DEV · SIMULADOR DE BIKE</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
                {simActive
                  ? `Simulando ${SIM_FRAMES.length} frames em loop`
                  : 'Simula dados da bike sem Bluetooth'}
              </div>
            </div>
            <button onClick={toggleSim} style={{
              padding: '8px 16px', borderRadius: 10, flexShrink: 0,
              background: simActive
                ? 'rgba(255,59,92,0.2)'
                : 'rgba(255,140,0,0.2)',
              border: `1px solid ${simActive ? '#FF3B5C' : '#FF8C00'}`,
              color: simActive ? '#FF3B5C' : '#FF8C00',
              fontSize: 12, fontWeight: 700, letterSpacing: 0.5,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              {simActive ? 'Parar' : 'Simular'}
            </button>
          </div>
        )}

        {/* Connection card */}
        <div style={{
          width: '100%', maxWidth: 440,
          padding: '24px', borderRadius: 24,
          background: 'rgba(255,255,255,0.04)',
          border: `1px solid ${connected ? 'rgba(43,211,122,0.35)' : 'rgba(255,255,255,0.1)'}`,
          boxShadow: connected ? '0 0 30px rgba(43,211,122,0.15)' : 'none',
          transition: 'all 0.4s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Status dot */}
            <div style={{
              width: 12, height: 12, borderRadius: '50%',
              background: connected ? '#2BD37A' : effectiveStatus === 'connecting' ? '#FFC533' : '#555',
              boxShadow: connected ? '0 0 10px #2BD37A' : effectiveStatus === 'connecting' ? '0 0 10px #FFC533' : 'none',
            }}/>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>
                {simActive
                  ? 'Bike simulada (dev)'
                  : connected
                    ? 'Bike conectada'
                    : effectiveStatus === 'connecting'
                      ? 'Conectando…'
                      : 'Bike desconectada'}
              </div>
              {!simActive && errorMsg && <div style={{ fontSize: 12, color: '#FF3B5C', marginTop: 2 }}>{errorMsg}</div>}
            </div>
            {!simActive && (
              !connected ? (
                <button onClick={connect} disabled={status === 'connecting'} style={{
                  padding: '9px 18px', borderRadius: 12,
                  background: status === 'connecting'
                    ? 'rgba(255,255,255,0.1)'
                    : 'linear-gradient(135deg, #2BD37A, #15C060)',
                  border: 'none', color: status === 'connecting' ? '#999' : '#002210',
                  fontSize: 14, fontWeight: 700, cursor: status === 'connecting' ? 'not-allowed' : 'pointer',
                  boxShadow: status === 'connecting' ? 'none' : '0 0 16px rgba(43,211,122,0.4)',
                }}>
                  Conectar
                </button>
              ) : (
                <button onClick={disconnect} style={{
                  padding: '9px 18px', borderRadius: 12,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.6)', fontSize: 14, cursor: 'pointer',
                }}>
                  Desconectar
                </button>
              )
            )}
          </div>

          {/* Live metrics preview when connected */}
          {connected && effectiveData && (
            <div style={{
              marginTop: 20,
              display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
              gap: 8,
            }}>
              {[
                { label: 'POTÊNCIA', value: effectiveData.power   != null ? `${Math.round(effectiveData.power)}W`     : '—', color: '#FF3B5C' },
                { label: 'VELOCID.', value: effectiveData.speed   != null ? `${effectiveData.speed.toFixed(1)}`        : '—', color: '#2BD37A' },
                { label: 'CADÊNCIA', value: effectiveData.cadence != null ? `${Math.round(effectiveData.cadence)}`    : '—', color: '#FFC533' },
              ].map((m) => (
                <div key={m.label} style={{
                  padding: '8px 10px', borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  border: `1px solid ${m.color}22`,
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: 9, letterSpacing: 1.2, color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>{m.label}</div>
                  <div style={{
                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    fontSize: 20, fontWeight: 700, color: m.color,
                    fontVariantNumeric: 'tabular-nums',
                  }}>{m.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Start button */}
        <button
          onClick={() => setScreen('map-select')}
          disabled={!connected}
          style={{
            width: '100%', maxWidth: 440,
            height: 64, borderRadius: 20,
            background: connected
              ? 'linear-gradient(135deg, #2BD37A 0%, #15C060 100%)'
              : 'rgba(255,255,255,0.06)',
            border: connected ? 'none' : '1px solid rgba(255,255,255,0.1)',
            color: connected ? '#001a0a' : 'rgba(255,255,255,0.25)',
            fontSize: 17, fontWeight: 800, letterSpacing: 1,
            textTransform: 'uppercase', cursor: connected ? 'pointer' : 'not-allowed',
            boxShadow: connected ? '0 0 32px rgba(43,211,122,0.5), 0 4px 24px rgba(43,211,122,0.3)' : 'none',
            transition: 'all 0.3s',
          }}
        >
          {connected ? '▶ INICIAR ATIVIDADE' : 'Conecte a bike para iniciar'}
        </button>
      </div>
    </div>
  )
}
