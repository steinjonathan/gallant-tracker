import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

function ChromeWarning() {
  const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor)
  if (isChrome) return null

  return (
    <div className="mb-8 flex items-start gap-3 rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-5 py-4 text-yellow-300">
      <svg className="mt-0.5 h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <div>
        <p className="font-semibold">Navegador não suportado</p>
        <p className="mt-0.5 text-sm text-yellow-400">
          Este app usa Web Bluetooth, que funciona apenas no{' '}
          <a href="https://www.google.com/chrome/" target="_blank" rel="noreferrer"
            className="underline hover:text-yellow-200">Google Chrome</a>.
          Por favor, abra esta página no Chrome para continuar.
        </p>
      </div>
    </div>
  )
}

export default function HomePage({ onGuestMode }) {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-md">

        {/* Logo / Header */}
        <div className="mb-10 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 shadow-lg shadow-brand-600/30">
            <svg className="h-9 w-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white">Gallant Tracker</h1>
          <p className="mt-2 text-gray-400">Monitoramento de treinos para a Gallant Connect Max</p>
        </div>

        {/* Aviso Chrome */}
        <ChromeWarning />

        {/* Card de login */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-8 shadow-xl">
          <h2 className="mb-1 text-lg font-semibold text-white">Entrar na sua conta</h2>
          <p className="mb-6 text-sm text-gray-400">
            Faça login para registrar e acompanhar seus treinos.
          </p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-sm font-medium text-white transition hover:bg-gray-700 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {loading ? 'Entrando...' : 'Continuar com Google'}
          </button>

          {/* Divisor */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-800" />
            <span className="text-xs text-gray-600">ou</span>
            <div className="h-px flex-1 bg-gray-800" />
          </div>

          {/* Modo visitante */}
          <button
            onClick={onGuestMode}
            className="w-full rounded-xl border border-gray-700 px-4 py-3 text-sm font-medium text-gray-400 transition hover:border-gray-600 hover:text-gray-300 active:scale-95"
          >
            Acessar sem conta
          </button>
          <p className="mt-2 text-center text-xs text-gray-600">
            Dados de treino não serão salvos
          </p>

          {/* Funcionalidades */}
          <div className="mt-6 space-y-3 border-t border-gray-800 pt-6">
            {[
              { icon: '📡', text: 'Conexão Bluetooth com a Gallant Connect Max' },
              { icon: '📊', text: 'Velocidade, cadência, potência e calorias em tempo real' },
              { icon: '📁', text: 'Histórico completo de atividades (requer conta)' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-gray-400">
                <span className="text-base">{icon}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-600">
          Requer Google Chrome com suporte a Web Bluetooth
        </p>
      </div>
    </div>
  )
}
