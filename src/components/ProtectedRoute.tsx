import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getAccessToken, getValidAccessToken } from '../services/api'
import { logoutAdmin } from '../services/authService'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const hadToken = getAccessToken() !== null
  const token = getValidAccessToken()
  const location = useLocation()

  if (!token) {
    logoutAdmin()
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname, sessionExpired: hadToken }}
        replace
      />
    )
  }

  return <>{children}</>
}
