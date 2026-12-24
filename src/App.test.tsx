import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'
import { RouteLoadingFallback } from './components/RouteLoadingFallback'

describe('App lazy routing', () => {
  it('renderiza fallback de carregamento acessível', () => {
    render(<RouteLoadingFallback />)

    const status = screen.getByRole('status')
    expect(status).toBeInTheDocument()
    expect(status).toHaveTextContent('Carregando...')
  })

  it('carrega /login sob demanda via React.lazy', async () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('button', { name: /entrar no painel/i }),
    ).toBeInTheDocument()
  })

  it('carrega / sob demanda via React.lazy', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('link', { name: /preencher anamnese/i }),
    ).toBeInTheDocument()
  })

  it('carrega /aluno/acesso sob demanda via React.lazy', async () => {
    render(
      <MemoryRouter initialEntries={['/aluno/acesso']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('button', { name: /receber código de acesso/i }),
    ).toBeInTheDocument()
  })
})
