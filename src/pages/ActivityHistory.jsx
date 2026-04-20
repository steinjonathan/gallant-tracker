import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function fmtDuration(seconds) {
  if (!seconds) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}min`
  if (m > 0) return `${m}min ${s}s`
  return `${s}s`
}

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function fmt(val, decimals = 1, unit = '') {
  if (val == null) return '—'
  return `${Number(val).toFixed(decimals)}${unit}`
}

function StatItem({ label, value }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-200">{value}</span>
    </div>
  )
}

function ActivityCard({ activity }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900 overflow-hidden transition hover:border-gray-700">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full px-5 py-4 text-left"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-white">{fmtDate(activity.started_at)}</p>
            <p className="mt-0.5 text-sm text-gray-400">
              Duração: {fmtDuration(activity.duration_seconds)}
              {activity.total_distance != null && ` · ${fmt(activity.total_distance, 2, ' km')}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {activity.ended_at ? (
              <span className="rounded-full bg-green-500/15 px-2.5 py-0.5 text-xs font-medium text-green-400">
                Concluída
              </span>
            ) : (
              <span className="rounded-full bg-yellow-500/15 px-2.5 py-0.5 text-xs font-medium text-yellow-400">
                Em andamento
              </span>
            )}
            <svg
              className={`h-4 w-4 text-gray-500 transition-transform ${expanded ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-800 px-5 py-4">
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            <StatItem label="Vel. média"  value={fmt(activity.avg_speed,   1, ' km/h')} />
            <StatItem label="Vel. máx"    value={fmt(activity.max_speed,   1, ' km/h')} />
            <StatItem label="Cad. média"  value={fmt(activity.avg_cadence, 0, ' RPM')}  />
            <StatItem label="Cad. máx"    value={fmt(activity.max_cadence, 0, ' RPM')}  />
            <StatItem label="Pot. média"  value={fmt(activity.avg_power,   0, ' W')}    />
            <StatItem label="Pot. máx"    value={fmt(activity.max_power,   0, ' W')}    />
          </div>
          {activity.total_calories != null && (
            <p className="mt-3 text-sm text-gray-400">
              🔥 {activity.total_calories} kcal queimadas
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default function ActivityHistory({ user }) {
  const navigate = useNavigate()
  const [activities, setActivities] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(50)

      if (!error) setActivities(data)
      setLoading(false)
    }
    load()
  }, [user.id])

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-6">
      {/* Header */}
      <div className="mx-auto mb-8 flex max-w-2xl items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </button>
        </div>
        <h1 className="text-base font-semibold text-white">Histórico de Atividades</h1>
        <div className="w-20" /> {/* spacer */}
      </div>

      <div className="mx-auto max-w-2xl">
        {loading ? (
          <div className="flex justify-center py-20">
            <svg className="h-8 w-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        ) : activities.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-4xl">🚴</p>
            <p className="mt-4 font-semibold text-gray-300">Nenhuma atividade ainda</p>
            <p className="mt-1 text-sm text-gray-500">Inicie seu primeiro treino no Dashboard.</p>
            <button
              onClick={() => navigate('/')}
              className="mt-6 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700 transition"
            >
              Ir para o Dashboard
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map(a => (
              <ActivityCard key={a.id} activity={a} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
