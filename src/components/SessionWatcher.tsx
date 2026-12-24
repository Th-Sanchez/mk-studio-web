import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { STUDENT_UNAUTHORIZED_EVENT, UNAUTHORIZED_EVENT } from '../services/api'
import { clearLocalSession } from '../services/authService'
import { clearLocalStudentSession } from '../services/studentPortalAuthService'

/**
 * Trata de forma centralizada a perda de sessão: qualquer chamada autenticada que
 * receba 401 (após eventual tentativa de refresh) dispara o evento correspondente;
 * cada escopo (equipe vs aluno) limpa apenas sua própria sessão local.
 */
export function SessionWatcher() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    function handleUnauthorized() {
      clearLocalSession()
      if (location.pathname === '/login') return
      navigate('/login', {
        replace: true,
        state: { from: location.pathname, sessionExpired: true },
      })
    }

    function handleStudentUnauthorized() {
      clearLocalStudentSession()
      if (location.pathname === '/aluno/acesso') return
      navigate('/aluno/acesso', {
        replace: true,
        state: { from: location.pathname, sessionExpired: true },
      })
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    window.addEventListener(STUDENT_UNAUTHORIZED_EVENT, handleStudentUnauthorized)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
      window.removeEventListener(STUDENT_UNAUTHORIZED_EVENT, handleStudentUnauthorized)
    }
  }, [navigate, location.pathname])

  return null
}
