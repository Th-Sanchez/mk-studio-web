import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { UNAUTHORIZED_EVENT } from '../services/api'
import { logoutAdmin } from '../services/authService'

/**
 * Trata de forma centralizada a perda de sessão: qualquer chamada autenticada que
 * receba 401 dispara {@link UNAUTHORIZED_EVENT}; aqui o usuário é deslogado e
 * redirecionado para o login, voltando à página atual depois de entrar novamente.
 */
export function SessionWatcher() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    function handleUnauthorized() {
      logoutAdmin()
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
