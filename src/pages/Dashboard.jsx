import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useBluetooth } from '../hooks/useBluetooth'
import MetricCard from '../components/MetricCard'

const LOG_INTERVAL_MS = 2000 // salva um ponto a cada 2 segundos

function fmt(val, decimals = 1, unit = '') {
  if (val == null) return '—'
  return `${Number(val).toFixed(decimals)}${unit}`
}

function fmtDuration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Dashboard({ user, isGuest, onExitGuest }) {
  const navigate = useNavigate()
  const { status, data, errorMsg, connect, disconnect, onData } = useBluetooth()

  const [activity, setActivity]       = useState(null) // { id, startedAt }
  const [elapsed, setElapsed]         = useState(0)
  const [finishing, setFinishing]     = useState(false)

  // Acumuladores de métricas para o resumo final
  const metricsRef = useRef({ points: 0, sumSpeed: 0, maxSpeed: 0, sumCadence: 0, maxCadence: 0, sumPower: 0, maxPower: 0 })

  // Timer de duração
  const timerRef     = useRef(null)
  const logTimerRef  = useRef(null)
  const lastDataRef  = useRef(null)

  // Atualiza referência dos dados mais recentes
  useEffect(() => { lastDataRef.current = data }, [data])

  // Acumula métricas para resumo
  useEffect(() => {
    if (!activity || !data) return
    const m = metricsRef.current
    m.points++
    if (data.speed   != null) { m.sumSpeed   += data.speed;   if (data.speed   > m.maxSpeed)   m.maxSpeed   = data.speed }
    if (data.cadence != null) { m.sumCadence += data.cadence; if (data.cadence > m.maxCadence) m.maxCadence = data.cadence }
    if (data.power   != null) { m.sumPower   += data.power;   if (data.power   > m.maxPower)   m.maxPower   = data.power }
  }, [data, activity])

  // Inicia atividade
  const startActivity = async () => {
    const startedAt = new Date().toISOString()

    metricsRef.current = { points: 0, sumSpeed: 0, maxSpeed: 0, sumCadence: 0, maxCadence: 0, sumPower: 0, maxPower: 0 }
    setElapsed(0)

    if (isGuest) {
      // Modo visitante: apenas inicia os timers, sem salvar no banco
      setActivity({ id: null, startedAt })
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
      return
    }

    const { data: row, error } = await supabase
      .from('activities')
      .insert({ user_id: user.id, started_at: startedAt })
      .select()
      .single()

    if (error) { alert('Erro ao iniciar atividade: ' + error.message); return }

    setActivity({ id: row.id, startedAt })

    // Timer de duração
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)

    // Timer de log de dados
    logTimerRef.current = setInterval(async () => {
      const d = lastDataRef.current
      if (!d) return
      await supabase.from('activity_data_points').insert({
        activity_id: row.id,
        speed:    d.speed    ?? null,
        cadence:  d.cadence  ?? null,
        power:    d.power    ?? null,
        distance: d.distance ?? null,
        calories: d.calories ?? null,
      })
    }, LOG_INTERVAL_MS)
  }

  // Encerra atividade
  const endActivity = async () => {
    if (!activity) return

    clearInterval(timerRef.current)
    clearInterval(logTimerRef.current)

    if (isGuest) {
      // Modo visitante: apenas reseta, sem salvar
      setActivity(null)
      setElapsed(0)
      return
    }

    setFinishing(true)

    const endedAt = new Date().toISOString()
    const m = metricsRef.current
    const pts = m.points || 1

    await supabase.from('activities').update({
      ended_at:        endedAt,
      duration_seconds: elapsed,
      avg_speed:    m.points ? +(m.sumSpeed   / pts).toFixed(2) : null,
      max_speed:    m.maxSpeed   || null,
      avg_cadence:  m.points ? +(m.sumCadence / pts).toFixed(1) : null,
      max_cadence:  m.maxCadence || null,
      avg_power:    m.points ? +(m.sumPower   / pts).toFixed(1) : null,
      max_power:    m.maxPower   || null,
      total_distance: lastDataRef.current?.distance ?? null,
      total_calories: lastDataRef.current?.calories ?? null,
    }).eq('id', activity.id)

    setActivity(null)
    setElapsed(0)
    setFinishing(false)
    navigate('/historico')
  }

  // Cleanup ao desmontar
  useEffect(() => () => {
    clearInterval(timerRef.current)
    clearInterval(logTimerRef.current)
  }, [])

  const handleLogout = async () => {
    await disconnect()
    await supabase.auth.signOut()
  }

  const handleExitGuest = () => {
    disconnect()
    onExitGuest()
  }

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-6">
      {/* Header */}
      <div className="mx-auto mb-6 flex max-w-2xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </div>
          <span className="font-bold text-white">Gallant Tracker</span>
        </div>
        <div className="flex items-center gap-3">
          {!isGuest && (
            <button
              onClick={() => navigate('/historico')}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-400 hover:text-white transition"
            >
              Histórico
            </button>
          )}
          {isGuest ? (
            <button
              onClick={handleExitGuest}
              className="rounded-lg border border-brand-500/50 px-3 py-1.5 text-sm font-medium text-brand-400 hover:text-brand-300 transition"
            >
              Criar conta
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-1.5 text-sm text-gray-400 hover:text-white transition"
            >
              Sair
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-5">

        {/* Banner modo visitante */}
        {isGuest && (
          <div className="flex items-center justify-between rounded-xl border border-yellow-500/30 bg-yellow-500/8 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-yellow-400">
              <span>⚠️</span>
              <span>Modo visitante — dados de treino não são salvos</span>
            </div>
            <button
              onClick={handleExitGuest}
              className="text-xs font-medium text-yellow-400 underline hover:text-yellow-300"
            >
              Criar conta
            </button>
          </div>
        )}

        {/* Conexão Bluetooth */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`h-2.5 w-2.5 rounded-full ${
                status === 'connected'   ? 'bg-green-400 shadow-[0_0_6px_#4ade80]' :
                status === 'connecting'  ? 'bg-yellow-400 animate-pulse' :
                status === 'error'       ? 'bg-red-400' : 'bg-gray-600'
              }`} />
              <span className="text-sm font-medium text-gray-300">
                {status === 'connected'  ? 'Bike conectada' :
                 status === 'connecting' ? 'Conectando...' :
                 status === 'error'      ? 'Erro na conexão' : 'Bike desconectada'}
              </span>
            </div>
            {status !== 'connected' ? (
              <button
                onClick={connect}
                disabled={status === 'connecting'}
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 active:scale-95 disabled:opacity-60"
              >
                {status === 'connecting' ? 'Conectando...' : 'Conectar Bike'}
              </button>
            ) : (
              <button
                onClick={disconnect}
                disabled={!!activity}
                className="rounded-xl border border-gray-700 px-4 py-2 text-sm font-medium text-gray-300 transition hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Desconectar
              </button>
            )}
          </div>
          {errorMsg && (
            <p className="mt-3 text-sm text-red-400">{errorMsg}</p>
          )}
        </div>

        {/* Métricas ao vivo */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <MetricCard label="Velocidade"  value={fmt(data?.speed,    1)} unit="km/h" icon="🚀" active={!!activity} />
          <MetricCard label="Cadência"    value={fmt(data?.cadence,  0)} unit="RPM"  icon="🔄" active={!!activity} />
          <MetricCard label="Potência"    value={fmt(data?.power,    0)} unit="W"    icon="⚡" active={!!activity} />
          <MetricCard label="Distância"   value={fmt(data?.distance, 2)} unit="km"   icon="📍" active={!!activity} />
          <MetricCard label="Calorias"    value={fmt(data?.calories, 0)} unit="kcal" icon="🔥" active={!!activity} />
          <MetricCard label="Duração"     value={fmtDuration(elapsed)} unit=""      icon="⏱" active={!!activity} highlight />
        </div>

        {/* Botão Iniciar / Encerrar */}
        <div className="pt-2">
          {!activity ? (
            <button
              onClick={startActivity}
              disabled={status !== 'connected'}
              className="w-full rounded-2xl bg-green-600 py-4 text-base font-bold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-500 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            >
              Iniciar Atividade
            </button>
          ) : (
            <button
              onClick={endActivity}
              disabled={finishing}
              className="w-full rounded-2xl bg-red-600 py-4 text-base font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-500 active:scale-95 disabled:opacity-60"
            >
              {finishing ? 'Salvando...' : 'Encerrar Atividade'}
            </button>
          )}
          {status !== 'connected' && !activity && (
            <p className="mt-2 text-center text-xs text-gray-500">Conecte a bike para iniciar uma atividade</p>
          )}
        </div>

      </div>
    </div>
  )
}
