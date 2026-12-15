import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { UNAUTHORIZED_EVENT } from '../services/api'
import { clearLocalSession } from '../services/authService'

/**
 * Trata de forma centralizada a perda de sessão: qualquer chamada autenticada que
 * receba 401 (após eventual tentativa de refresh) dispara {@link UNAUTHORIZED_EVENT};
 * aqui a sessão local é limpa e o usuário volta ao login.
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

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [navigate, location.pathname])

  return null
}
