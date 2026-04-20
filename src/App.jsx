import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import HomePage from './pages/HomePage'
import Dashboard from './pages/Dashboard'
import ActivityHistory from './pages/ActivityHistory'

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950">
      <svg className="h-8 w-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
      </svg>
    </div>
  )
}

export default function App() {
  const [user, setUser]       = useState(undefined) // undefined = carregando
  const [isGuest, setIsGuest] = useState(false)
  const [ready, setReady]     = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setReady(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      // Se fez login, sai do modo visitante
      if (session?.user) setIsGuest(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (!ready) return <LoadingScreen />

  const isAuthenticated = !!user
  const canAccess = isAuthenticated || isGuest

  return (
    <BrowserRouter>
      <Routes>
        {/* Rota pública */}
        <Route
          path="/login"
          element={
            isAuthenticated || isGuest
              ? <Navigate to="/" replace />
              : <HomePage onGuestMode={() => setIsGuest(true)} />
          }
        />

        {/* Dashboard — acessível com conta ou como visitante */}
        <Route
          path="/"
          element={
            canAccess
              ? <Dashboard user={user} isGuest={isGuest} onExitGuest={() => setIsGuest(false)} />
              : <Navigate to="/login" replace />
          }
        />

        {/* Histórico — apenas usuários autenticados */}
        <Route
          path="/historico"
          element={
            isAuthenticated
              ? <ActivityHistory user={user} />
              : <Navigate to="/login" replace />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
