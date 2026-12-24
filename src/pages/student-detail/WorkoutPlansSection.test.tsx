import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as workoutService from '../../services/workoutService'
import type { WorkoutExerciseLogItem, WorkoutPlanItem } from '../../services/workoutService'
import { WorkoutPlansSection } from './WorkoutPlansSection'

function makePlan(overrides: Partial<WorkoutPlanItem> = {}): WorkoutPlanItem {
  return {
    id: 'plan-a',
    studentId: 'student-1',
    divisionLabel: 'A',
    title: 'Inferiores',
    goalNotes: 'Foco em quadríceps',
    active: true,
    displayOrder: 0,
    createdByName: 'Personal MK',
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
    exercises: [
      {
        id: 'ex-1',
        exerciseOrder: 0,
        name: 'Agachamento livre',
        muscleGroup: 'Quadríceps',
        setsCount: 4,
        repsTarget: '8-10',
        targetLoadKg: 40,
        restSeconds: 90,
        notes: 'Cadência controlada',
        latestLoadKg: 45,
        latestPerformedDate: '2026-12-17',
        previousLoadKg: 40,
        loadDeltaKg: 5,
        logsCount: 2,
      },
    ],
    ...overrides,
  }
}

function makeLogs(): WorkoutExerciseLogItem[] {
  return [
    {
      id: 'log-2',
      workoutExerciseId: 'ex-1',
      exerciseName: 'Agachamento livre',
      divisionLabel: 'A',
      performedDate: '2026-12-17',
      setsCompleted: 4,
      repsPerformed: '9',
      loadKg: 45,
      notes: 'Boa execução',
      recordedByName: 'Personal MK',
      createdAt: '2026-12-17T10:00:00Z',
    },
    {
      id: 'log-1',
      workoutExerciseId: 'ex-1',
      exerciseName: 'Agachamento livre',
      divisionLabel: 'A',
      performedDate: '2026-12-10',
      setsCompleted: 4,
      repsPerformed: '10',
      loadKg: 40,
      notes: null,
      recordedByName: 'Personal MK',
      createdAt: '2026-12-10T10:00:00Z',
    },
  ]
}

describe('WorkoutPlansSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('cria uma nova divisão estruturada A/B/C', async () => {
    const onCreatePlan = vi.fn().mockResolvedValue(makePlan())
    const onFeedback = vi.fn()
    const user = userEvent.setup()

    render(
      <WorkoutPlansSection
        studentId="student-1"
        plans={[]}
        onCreatePlan={onCreatePlan}
        onUpdatePlan={vi.fn()}
        onDuplicatePlan={vi.fn()}
        onDeletePlan={vi.fn()}
        onWorkoutsChanged={vi.fn()}
        onFeedback={onFeedback}
        onError={vi.fn()}
      />,
    )

    expect(screen.getByText(/nenhuma ficha estruturada cadastrada ainda/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /nova divisão/i }))
    await user.type(screen.getByLabelText(/título da divisão/i), 'Inferiores')
    await user.type(screen.getByLabelText(/^exercício$/i), 'Agachamento livre')
    await user.type(screen.getByLabelText(/carga \(kg\)/i), '40')
    await user.click(screen.getByRole('button', { name: /salvar divisão/i }))

    await waitFor(() => {
      expect(onCreatePlan).toHaveBeenCalledWith(
        expect.objectContaining({
          divisionLabel: 'A',
          title: 'Inferiores',
          exercises: [
            expect.objectContaining({
              name: 'Agachamento livre',
              setsCount: 3,
              repsTarget: '10-12',
              targetLoadKg: 40,
            }),
          ],
        }),
      )
      expect(onFeedback).toHaveBeenCalledWith('Treino A criado.')
    })
  })

  it('exibe delta de carga, registra nova carga e mostra histórico com gráfico', async () => {
    vi.spyOn(workoutService, 'logExerciseLoad').mockResolvedValue({
      ...makeLogs()[0],
      id: 'log-3',
      performedDate: '2026-12-23',
      loadKg: 50,
    })
    vi.spyOn(workoutService, 'fetchExerciseLoadLogs').mockResolvedValue([
      {
        ...makeLogs()[0],
        id: 'log-3',
        performedDate: '2026-12-23',
        loadKg: 50,
        notes: 'Subiu carga',
      },
      ...makeLogs(),
    ])
    const onWorkoutsChanged = vi.fn().mockResolvedValue(undefined)
    const onFeedback = vi.fn()
    const user = userEvent.setup()

    render(
      <WorkoutPlansSection
        studentId="student-1"
        plans={[makePlan()]}
        onCreatePlan={vi.fn()}
        onUpdatePlan={vi.fn()}
        onDuplicatePlan={vi.fn()}
        onDeletePlan={vi.fn()}
        onWorkoutsChanged={onWorkoutsChanged}
        onFeedback={onFeedback}
        onError={vi.fn()}
      />,
    )

    expect(screen.getByText('Treino A — Inferiores')).toBeInTheDocument()
    expect(screen.getByText('+5 kg')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /registrar carga/i }))
    const loadInput = screen.getByLabelText(/carga \(kg\)/i)
    await user.clear(loadInput)
    await user.type(loadInput, '50')
    await user.type(screen.getByLabelText(/^observação$/i), 'Subiu carga')
    await user.click(screen.getByRole('button', { name: /salvar carga/i }))

    await waitFor(() => {
      expect(workoutService.logExerciseLoad).toHaveBeenCalledWith(
        'student-1',
        'plan-a',
        'ex-1',
        expect.objectContaining({ loadKg: 50, notes: 'Subiu carga' }),
      )
      expect(onWorkoutsChanged).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('img', { name: /gráfico de progressão de carga/i })).toBeInTheDocument()
      expect(screen.getByText('50 kg')).toBeInTheDocument()
    })
  })

  it('oculta botão de exclusão quando allowDelete é false e permite duplicar divisão', async () => {
    const onDuplicatePlan = vi.fn().mockResolvedValue(
      makePlan({ id: 'plan-b', divisionLabel: 'B', title: 'Inferiores (Cópia)' }),
    )
    const onFeedback = vi.fn()
    const user = userEvent.setup()

    render(
      <WorkoutPlansSection
        studentId="student-1"
        plans={[makePlan()]}
        allowDelete={false}
        onCreatePlan={vi.fn()}
        onUpdatePlan={vi.fn()}
        onDuplicatePlan={onDuplicatePlan}
        onDeletePlan={vi.fn()}
        onWorkoutsChanged={vi.fn()}
        onFeedback={onFeedback}
        onError={vi.fn()}
      />,
    )

    expect(screen.queryByRole('button', { name: /^excluir$/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /duplicar/i }))
    await waitFor(() => {
      expect(onDuplicatePlan).toHaveBeenCalledWith('plan-a')
      expect(onFeedback).toHaveBeenCalledWith('Divisão duplicada como Treino B.')
    })
  })
})
