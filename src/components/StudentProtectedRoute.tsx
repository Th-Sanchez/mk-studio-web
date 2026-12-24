import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  clearLocalStudentSession,
  fetchCurrentStudentSession,
  getStoredStudentProfile,
  isStudentSessionVerified,
  type StudentPortalProfile,
} from '../services/studentPortalAuthService'

interface StudentProtectedRouteProps {
  children: ReactNode
}

type SessionCheckStatus = 'checking' | 'authenticated' | 'unauthenticated'

export function StudentProtectedRoute({ children }: StudentProtectedRouteProps) {
  const location = useLocation()
  const [hadStoredStudent] = useState(() => getStoredStudentProfile() !== null)
  const [status, setStatus] = useState<SessionCheckStatus>(() =>
    isStudentSessionVerified() ? 'authenticated' : 'checking',
  )
  const [student, setStudent] = useState<StudentPortalProfile | null>(() =>
    getStoredStudentProfile(),
  )

  const alreadyVerified = isStudentSessionVerified()
  const effectiveStatus: SessionCheckStatus = alreadyVerified ? 'authenticated' : status
  const effectiveStudent = alreadyVerified ? getStoredStudentProfile() : student

  useEffect(() => {
    if (alreadyVerified) {
      return
    }

    let active = true
    fetchCurrentStudentSession().then((resolvedStudent) => {
      if (!active) return
      if (resolvedStudent && resolvedStudent.role === 'STUDENT') {
        setStudent(resolvedStudent)
        setStatus('authenticated')
      } else {
        clearLocalStudentSession()
        setStudent(null)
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
        Verificando acesso do aluno...
      </div>
    )
  }

  if (effectiveStatus === 'unauthenticated' || effectiveStudent?.role !== 'STUDENT') {
    return (
      <Navigate
        to="/aluno/acesso"
        state={{ from: location.pathname, sessionExpired: hadStoredStudent }}
        replace
      />
    )
  }

  return <>{children}</>
}
