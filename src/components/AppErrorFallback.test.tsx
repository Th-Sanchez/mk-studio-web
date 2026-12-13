import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppErrorFallback } from './AppErrorFallback'

describe('AppErrorFallback', () => {
  it('renderiza alerta acessível e aciona onReset ao clicar em Tentar novamente', async () => {
    const onReset = vi.fn()
    const user = userEvent.setup()

    render(<AppErrorFallback onReset={onReset} />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /algo deu errado/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
