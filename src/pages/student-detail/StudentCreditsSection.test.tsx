import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { StudentCreditsSummary } from '../../services/creditsService'
import { StudentCreditsSection } from './StudentCreditsSection'

function makeSummary(overrides: Partial<StudentCreditsSummary> = {}): StudentCreditsSummary {
  return {
    studentId: 'student-1',
    packageCreditsRemaining: 8,
    makeupCreditsRemaining: 1,
    totalAvailableCredits: 9,
    activePackagesCount: 1,
    cancellationNoticeHours: 12,
    packages: [
      {
        id: 'pkg-1',
        studentId: 'student-1',
        name: 'Pacote 10 aulas',
        totalCredits: 10,
        remainingCredits: 8,
        usedCredits: 2,
        priceCents: 120000,
        expiresAt: '2027-02-28',
        status: 'ACTIVE',
        notes: 'Pago via Pix',
        createdByName: 'Personal MK',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ],
    transactions: [
      {
        id: 'tx-1',
        studentId: 'student-1',
        packageId: 'pkg-1',
        packageName: 'Pacote 10 aulas',
        sessionId: 'sess-1',
        bucket: 'PACKAGE',
        transactionType: 'SESSION_CONSUMED',
        delta: -1,
        balanceAfter: 9,
        reason: 'Baixa de aula do pacote Pacote 10 aulas',
        createdByName: 'Personal MK',
        createdAt: '2026-12-20T12:00:00Z',
      },
    ],
    ...overrides,
  }
}

describe('StudentCreditsSection', () => {
  it('renderiza KPIs, pacotes contratados e extrato e aciona criação, ajuste e cancelamento', async () => {
    const onCreatePackage = vi.fn().mockResolvedValue(undefined)
    const onCancelPackage = vi.fn().mockResolvedValue(undefined)
    const onAdjustCredits = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()

    render(
      <StudentCreditsSection
        summary={makeSummary()}
        onCreatePackage={onCreatePackage}
        onCancelPackage={onCancelPackage}
        onAdjustCredits={onAdjustCredits}
      />,
    )

    expect(screen.getByText('Pacotes e Créditos de Aula')).toBeInTheDocument()
    expect(screen.getByText('8/10 aulas')).toBeInTheDocument()
    expect(screen.getByText('Aula concluída')).toBeInTheDocument()
    expect(screen.getByText('12h')).toBeInTheDocument()

    // Criar novo pacote
    await user.click(screen.getByRole('button', { name: /novo pacote/i }))
    await user.type(screen.getByLabelText(/nome do pacote/i), 'Pacote 4 aulas')
    await user.clear(screen.getByLabelText(/qtd\. de aulas/i))
    await user.type(screen.getByLabelText(/qtd\. de aulas/i), '4')
    await user.type(screen.getByLabelText(/valor/i), '480,00')
    await user.click(screen.getByRole('button', { name: /criar pacote/i }))
    await waitFor(() => {
      expect(onCreatePackage).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Pacote 4 aulas',
          totalCredits: 4,
          priceCents: 48000,
        }),
      )
    })

    // Ajustar reposição
    await user.click(screen.getByRole('button', { name: /ajustar reposição/i }))
    await user.type(screen.getByLabelText(/motivo/i), 'Cortesia feriado')
    await user.click(screen.getByRole('button', { name: /aplicar ajuste/i }))
    await waitFor(() => {
      expect(onAdjustCredits).toHaveBeenCalledWith({
        delta: 1,
        reason: 'Cortesia feriado',
      })
    })

    // Cancelar pacote ativo
    await user.click(screen.getByRole('button', { name: /cancelar pacote pacote 10 aulas/i }))
    await waitFor(() => {
      expect(onCancelPackage).toHaveBeenCalledWith(expect.objectContaining({ id: 'pkg-1' }))
    })
  })

  it('oculta ações de mutação em modo readOnly', () => {
    render(
      <StudentCreditsSection
        summary={makeSummary()}
        readOnly
        onCreatePackage={vi.fn()}
        onCancelPackage={vi.fn()}
        onAdjustCredits={vi.fn()}
      />,
    )

    expect(screen.queryByRole('button', { name: /novo pacote/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ajustar reposição/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancelar pacote/i })).not.toBeInTheDocument()
  })
})
