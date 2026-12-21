import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  type AuthenticatedUser,
  clearLocalSession,
  fetchCurrentSession,
  getStoredAdminUser,
  isInstructorUser,
  isSessionVerified,
} from '../services/authService'

interface ProtectedRouteProps {
  children: ReactNode
  requireAdmin?: boolean
}

type SessionCheckStatus = 'checking' | 'authenticated' | 'unauthenticated'

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const location = useLocation()
  const [hadStoredUser] = useState(() => getStoredAdminUser() !== null)
  const [status, setStatus] = useState<SessionCheckStatus>(() =>
    isSessionVerified() ? 'authenticated' : 'checking',
  )
  const [user, setUser] = useState<AuthenticatedUser | null>(() => getStoredAdminUser())

  const alreadyVerified = isSessionVerified()
  const effectiveStatus: SessionCheckStatus = alreadyVerified ? 'authenticated' : status
  const effectiveUser = alreadyVerified ? getStoredAdminUser() : user

  useEffect(() => {
    if (alreadyVerified) {
      return
    }

    let active = true
    fetchCurrentSession().then((resolvedUser) => {
      if (!active) return
      if (resolvedUser) {
        setUser(resolvedUser)
        setStatus('authenticated')
      } else {
        clearLocalSession()
        setUser(null)
        setStatus('unauthenticated')
      }
    })

    return () => {
      active = false
    }
  }, [alreadyVerified, location.pathname])

  if (effectiveStatus === 'checking') {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-mk-paper px-4 text-sm text-mk-muted dark:bg-mk-dark-bg dark:text-mk-dark-muted"
      >
        Verificando sessão...
      </div>
    )
  }

  if (effectiveStatus === 'unauthenticated') {
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname, sessionExpired: hadStoredUser }}
        replace
      />
    )
  }

  if (requireAdmin && isInstructorUser(effectiveUser)) {
    return <Navigate to="/painel" replace />
  }

  return <>{children}</>
}
