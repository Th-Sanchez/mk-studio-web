import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { getAccessToken, setAccessToken } from '../services/api'
import { ProtectedRoute } from './ProtectedRoute'

function makeJwt(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ sub: 'admin', exp: expSeconds }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  return `${header}.${payload}.sig`
}

function LoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: string; sessionExpired?: boolean } | null
  return (
    <div>
      <span>Login</span>
      <span data-testid="from">{state?.from ?? ''}</span>
      <span data-testid="expired">{String(Boolean(state?.sessionExpired))}</span>
    </div>
  )
}

function renderProtected(initialEntry = '/alunos') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/alunos"
          element={
            <ProtectedRoute>
              <div>Área Protegida</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  it('redireciona para /login sem sessionExpired quando não há token', () => {
    renderProtected()
    expect(screen.getByText('Login')).toBeInTheDocument()
    expect(screen.getByTestId('from')).toHaveTextContent('/alunos')
    expect(screen.getByTestId('expired')).toHaveTextContent('false')
  })

  it('limpa o storage e marca sessionExpired quando o token está expirado', () => {
    setAccessToken(makeJwt(Math.floor(Date.now() / 1000) - 60))
    renderProtected()

    expect(screen.getByText('Login')).toBeInTheDocument()
    expect(screen.getByTestId('expired')).toHaveTextContent('true')
    expect(getAccessToken()).toBeNull()
  })

  it('renderiza o conteúdo protegido quando o token é válido', () => {
    setAccessToken(makeJwt(Math.floor(Date.now() / 1000) + 3600))
    renderProtected()

    expect(screen.getByText('Área Protegida')).toBeInTheDocument()
  })
})
