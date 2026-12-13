import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getAccessToken, getValidAccessToken } from '../services/api'
import {
  getStoredAdminUser,
  isInstructorUser,
  logoutAdmin,
} from '../services/authService'

interface ProtectedRouteProps {
  children: ReactNode
  requireAdmin?: boolean
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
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

  if (requireAdmin && isInstructorUser(getStoredAdminUser())) {
    return <Navigate to="/alunos" replace />
  }

  return <>{children}</>
}
