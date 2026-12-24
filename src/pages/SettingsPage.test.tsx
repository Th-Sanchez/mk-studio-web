import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'
import * as authService from '../services/authService'
import * as settingsService from '../services/settingsService'
import { SettingsPage } from './SettingsPage'

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    authService.resetSessionStateForTests()
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )
    vi.spyOn(settingsService, 'fetchStudioSettings').mockResolvedValue({
      studioName: 'MK Studio Personal Training',
      openingTime: '06:00:00',
      closingTime: '21:00:00',
      defaultSessionDurationMinutes: 60,
      operatingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
      cancellationNoticeHours: 12,
      reassessmentDueDays: 60,
      timezone: 'America/Sao_Paulo',
      updatedAt: '2026-12-24T13:00:00Z',
    })
  })

  it('carrega configurações, salva alterações e gerencia CRUD do catálogo de planos', async () => {
    vi.spyOn(settingsService, 'listPlanTemplates').mockResolvedValue([
      {
        id: 'plan-1',
        name: 'Plano 2x/semana',
        monthlyFeeCents: 32000,
        defaultDueDay: 10,
        weeklyFrequency: 2,
        description: null,
        active: true,
        displayOrder: 0,
        createdAt: '2026-12-01T10:00:00Z',
      },
    ])
    const saveSettingsSpy = vi
      .spyOn(settingsService, 'updateStudioSettings')
      .mockResolvedValue({
        studioName: 'MK Studio Piracaia',
        openingTime: '06:00:00',
        closingTime: '21:00:00',
        defaultSessionDurationMinutes: 50,
        operatingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
        cancellationNoticeHours: 24,
        reassessmentDueDays: 45,
        timezone: 'America/Sao_Paulo',
        updatedAt: '2026-12-24T14:00:00Z',
      })
    const createPlanSpy = vi
      .spyOn(settingsService, 'createPlanTemplate')
      .mockResolvedValue({
        id: 'plan-2',
        name: 'Plano 3x/semana',
        monthlyFeeCents: 42000,
        defaultDueDay: 10,
        weeklyFrequency: 3,
        description: 'Bimestral',
        active: true,
        displayOrder: 1,
        createdAt: '2026-12-24T14:00:00Z',
      })
    const deletePlanSpy = vi
      .spyOn(settingsService, 'deletePlanTemplate')
      .mockResolvedValue(undefined)

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/configuracoes']}>
        <Routes>
          <Route path="/configuracoes" element={<SettingsPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Plano 2x/semana')).toBeInTheDocument()

    // Save studio settings
    const nameInput = screen.getByLabelText(/nome do estúdio/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'MK Studio Piracaia')
    const noticeInput = screen.getByLabelText(/janela cancelamento/i)
    await user.clear(noticeInput)
    await user.type(noticeInput, '24')
    await user.click(screen.getByRole('button', { name: /salvar configurações/i }))
    await waitFor(() => {
      expect(saveSettingsSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studioName: 'MK Studio Piracaia',
          cancellationNoticeHours: 24,
        }),
      )
    })

    // Create plan template
    await user.click(screen.getByRole('button', { name: /novo plano/i }))
    await user.type(screen.getByLabelText(/nome do plano/i), 'Plano 3x/semana')
    await user.type(screen.getByLabelText(/valor mensal/i), '420,00')
    await user.type(screen.getByLabelText(/frequência/i), '3')
    await user.type(screen.getByLabelText(/descrição/i), 'Bimestral')
    await user.click(screen.getByRole('button', { name: /salvar plano/i }))
    await waitFor(() => {
      expect(createPlanSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Plano 3x/semana',
          monthlyFeeCents: 42000,
          weeklyFrequency: 3,
        }),
      )
      expect(screen.getByText('Plano 3x/semana')).toBeInTheDocument()
    })

    // Delete plan template
    await user.click(screen.getByRole('button', { name: /excluir plano plano 2x\/semana/i }))
    await waitFor(() => {
      expect(deletePlanSpy).toHaveBeenCalledWith('plan-1')
      expect(screen.queryByText('Plano 2x/semana')).not.toBeInTheDocument()
    })
  })

  it('redireciona INSTRUCTOR para /painel sem chamar endpoints administrativos', async () => {
    const instructor = {
      id: 'inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    }
    localStorage.setItem('mk_studio_admin_user', JSON.stringify(instructor))
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(instructor)
    const fetchSpy = vi.spyOn(settingsService, 'fetchStudioSettings')

    render(
      <MemoryRouter initialEntries={['/configuracoes']}>
        <Routes>
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute requireAdmin>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/painel" element={<div>Painel Inicial</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
