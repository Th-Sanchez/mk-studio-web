import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AnamnesisHistoryItem } from '../../types/anamnesis'
import { PhysicalEvolutionSection } from './PhysicalEvolutionSection'

function makeItem(
  id: string,
  createdAt: string,
  assessment: Partial<AnamnesisHistoryItem['physicalAssessment']>,
): AnamnesisHistoryItem {
  return {
    id,
    primaryGoal: 'MUSCLE_HYPERTROPHY',
    primaryGoalOther: null,
    secondaryGoal: null,
    focusBodyArea: null,
    weeklyAvailability: 'Manhãs',
    intendedWeeklyFrequency: 4,
    physicalAssessment: {
      weightKg: null,
      heightCm: 168,
      bodyFatPercentage: null,
      muscleMassKg: null,
      bloodPressure: null,
      restingHeartRate: null,
      professionalNotes: null,
      ...assessment,
    },
    hasHealthAlerts: false,
    healthAlertsCount: 0,
    healthAlerts: [],
    termsVersion: 'v1',
    signedAt: '2026-10-01T12:00:00Z',
    createdAt,
    updatedAt: createdAt,
  }
}

describe('PhysicalEvolutionSection', () => {
  it('exibe orientação quando há menos de 2 registros com métricas', () => {
    render(
      <PhysicalEvolutionSection
        history={[makeItem('a1', '2026-10-01T12:00:00Z', { weightKg: 64.5 })]}
      />,
    )

    expect(screen.getByText('Evolução Física')).toBeInTheDocument()
    expect(
      screen.getByText(/Registre ao menos 2 avaliações com métricas físicas/i),
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('alterna entre métricas, exibe fallback parcial e permite inspecionar ponto anterior', async () => {
    const history: AnamnesisHistoryItem[] = [
      makeItem('a2', '2026-12-12T12:00:00Z', {
        weightKg: 62.8,
        heightCm: 168,
        bodyFatPercentage: 20.5,
        muscleMassKg: null,
      }),
      makeItem('a1', '2026-11-01T12:00:00Z', {
        weightKg: 64.5,
        heightCm: 168,
        bodyFatPercentage: 22.5,
        muscleMassKg: 28.0,
      }),
    ]

    const user = userEvent.setup()
    render(<PhysicalEvolutionSection history={history} />)

    expect(screen.getByRole('img', { name: /gráfico de evolução de peso/i })).toBeInTheDocument()
    expect(screen.getByText('-1.7 kg vs anterior')).toBeInTheDocument()

    // Inspeciona o primeiro ponto (registro inicial)
    await user.click(screen.getByRole('button', { name: /Ponto .*64\.5 kg/i }))
    expect(screen.getByText('Registro inicial')).toBeInTheDocument()

    // Alterna para IMC
    await user.click(screen.getByRole('button', { name: /^IMC/i }))
    expect(screen.getByRole('img', { name: /gráfico de evolução de imc/i })).toBeInTheDocument()
    expect(screen.getByText('Peso normal')).toBeInTheDocument()

    // Alterna para % Gordura
    await user.click(screen.getByRole('button', { name: /% Gordura/i }))
    expect(
      screen.getByRole('img', { name: /gráfico de evolução de percentual de gordura/i }),
    ).toBeInTheDocument()

    // Alterna para Massa Muscular (apenas 1 ponto registrado -> fallback da métrica)
    await user.click(screen.getByRole('button', { name: /Massa Musc\./i }))
    expect(
      screen.getByText(/Registre Massa Muscular em pelo menos 2 avaliações/i),
    ).toBeInTheDocument()
  })
})
