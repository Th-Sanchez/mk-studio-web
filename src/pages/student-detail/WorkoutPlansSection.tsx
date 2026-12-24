import { useState, type FormEvent } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  History,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  deleteExerciseLoadLog,
  fetchExerciseLoadLogs,
  logExerciseLoad,
  type WorkoutExerciseItem,
  type WorkoutExerciseLogItem,
  type WorkoutExercisePayload,
  type WorkoutPlanItem,
  type WorkoutPlanPayload,
} from '../../services/workoutService'
import { formatDateBR, parseOptionalNumber } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface WorkoutPlansSectionProps {
  studentId: string
  plans: WorkoutPlanItem[]
  allowDelete?: boolean
  onCreatePlan: (payload: WorkoutPlanPayload) => Promise<WorkoutPlanItem>
  onUpdatePlan: (planId: string, payload: WorkoutPlanPayload) => Promise<WorkoutPlanItem>
  onDuplicatePlan: (planId: string) => Promise<WorkoutPlanItem>
  onDeletePlan: (planId: string) => Promise<void>
  onWorkoutsChanged: () => Promise<void>
  onFeedback: (message: string) => void
  onError: (message: string) => void
}

interface ExerciseDraft {
  key: string
  id?: string
  name: string
  muscleGroup: string
  setsCount: string
  repsTarget: string
  targetLoadKg: string
  restSeconds: string
  notes: string
}

const DEFAULT_DIVISIONS = ['A', 'B', 'C', 'D', 'E', 'F']

let draftCounter = 0
function nextDraftKey(): string {
  draftCounter += 1
  return `draft-${draftCounter}`
}

function getTodayIso(): string {
  return new Date().toLocaleDateString('sv-SE')
}

function createEmptyExerciseDraft(): ExerciseDraft {
  return {
    key: nextDraftKey(),
    name: '',
    muscleGroup: '',
    setsCount: '3',
    repsTarget: '10-12',
    targetLoadKg: '',
    restSeconds: '60',
    notes: '',
  }
}

function suggestNextDivisionLabel(plans: WorkoutPlanItem[]): string {
  const used = new Set(plans.map((p) => p.divisionLabel.toUpperCase()))
  for (const label of DEFAULT_DIVISIONS) {
    if (!used.has(label)) return label
  }
  return `T${plans.length + 1}`
}

function formatLoadKg(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  const rounded = Number(value.toFixed(2))
  return `${String(rounded).replace('.', ',')} kg`
}

function formatDeltaKg(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return ''
  const rounded = Number(value.toFixed(2))
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${String(rounded).replace('.', ',')} kg`
}

function LoadSparkline({ logs }: { logs: WorkoutExerciseLogItem[] }) {
  if (logs.length < 2) return null

  const chronological = [...logs].reverse()
  const values = chronological.map((l) => l.loadKg)
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)
  const range = Math.max(maxVal - minVal, 1)

  const width = 280
  const height = 64
  const padX = 12
  const padY = 10
  const usableW = width - padX * 2
  const usableH = height - padY * 2

  const coords = chronological.map((log, idx) => {
    const x = padX + (idx / (chronological.length - 1)) * usableW
    const y = padY + (1 - (log.loadKg - minVal) / range) * usableH
    return { x, y, log }
  })

  const path = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')

  return (
    <svg
      role="img"
      aria-label="Gráfico de progressão de carga"
      viewBox={`0 0 ${width} ${height}`}
      className="h-16 w-full max-w-xs"
    >
      <path d={path} fill="none" stroke="var(--color-mk-gold)" strokeWidth="2" />
      {coords.map((c) => (
        <circle
          key={c.log.id}
          cx={c.x}
          cy={c.y}
          r="3.2"
          fill="var(--color-mk-gold)"
          stroke="var(--color-mk-paper)"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  )
}

export function WorkoutPlansSection({
  studentId,
  plans,
  allowDelete = true,
  onCreatePlan,
  onUpdatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onWorkoutsChanged,
  onFeedback,
  onError,
}: WorkoutPlansSectionProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
  const [divisionLabel, setDivisionLabel] = useState(() => suggestNextDivisionLabel(plans))
  const [title, setTitle] = useState('')
  const [goalNotes, setGoalNotes] = useState('')
  const [exerciseDrafts, setExerciseDrafts] = useState<ExerciseDraft[]>(() => [
    createEmptyExerciseDraft(),
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [savingPlan, setSavingPlan] = useState(false)
  const [busyPlanAction, setBusyPlanAction] = useState(false)
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null)

  // Per-exercise load log form & history
  const [activeLogExerciseId, setActiveLogExerciseId] = useState<string | null>(null)
  const [logDate, setLogDate] = useState(getTodayIso)
  const [logSets, setLogSets] = useState('')
  const [logReps, setLogReps] = useState('')
  const [logLoad, setLogLoad] = useState('')
  const [logNotes, setLogNotes] = useState('')
  const [savingLog, setSavingLog] = useState(false)

  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)
  const [logsByExerciseId, setLogsByExerciseId] = useState<Record<string, WorkoutExerciseLogItem[]>>(
    {},
  )
  const [loadingHistoryId, setLoadingHistoryId] = useState<string | null>(null)
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null)

  const activePlan =
    plans.find((p) => p.id === selectedPlanId) ?? (plans.length > 0 ? plans[0] : null)

  function handleOpenCreatePlan() {
    setEditingPlanId(null)
    setDivisionLabel(suggestNextDivisionLabel(plans))
    setTitle('')
    setGoalNotes('')
    setExerciseDrafts([createEmptyExerciseDraft()])
    setFormError(null)
    setShowPlanForm(true)
  }

  function handleOpenEditPlan(plan: WorkoutPlanItem) {
    setEditingPlanId(plan.id)
    setDivisionLabel(plan.divisionLabel)
    setTitle(plan.title)
    setGoalNotes(plan.goalNotes ?? '')
    setExerciseDrafts(
      plan.exercises.map((ex) => ({
        key: ex.id,
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup ?? '',
        setsCount: String(ex.setsCount),
        repsTarget: ex.repsTarget,
        targetLoadKg: ex.targetLoadKg !== null ? String(ex.targetLoadKg) : '',
        restSeconds: ex.restSeconds !== null ? String(ex.restSeconds) : '',
        notes: ex.notes ?? '',
      })),
    )
    setFormError(null)
    setShowPlanForm(true)
  }

  function handleUpdateExerciseDraft(key: string, patch: Partial<ExerciseDraft>) {
    setExerciseDrafts((prev) => prev.map((ex) => (ex.key === key ? { ...ex, ...patch } : ex)))
  }

  async function handleSubmitPlan(e: FormEvent) {
    e.preventDefault()
    setFormError(null)

    const cleanLabel = divisionLabel.trim().toUpperCase()
    const cleanTitle = title.trim()
    if (!cleanLabel) {
      setFormError('Informe o rótulo da divisão (ex.: A, B, C).')
      return
    }
    if (!cleanTitle) {
      setFormError('Informe o título da divisão de treino.')
      return
    }
    if (exerciseDrafts.length === 0) {
      setFormError('Adicione pelo menos um exercício.')
      return
    }

    const exercises: WorkoutExercisePayload[] = []
    for (const draft of exerciseDrafts) {
      const name = draft.name.trim()
      const reps = draft.repsTarget.trim()
      const setsNum = Number(draft.setsCount)
      if (!name) {
        setFormError('Preencha o nome de todos os exercícios.')
        return
      }
      if (!Number.isInteger(setsNum) || setsNum < 1 || setsNum > 30) {
        setFormError('O número de séries deve ser um inteiro entre 1 e 30.')
        return
      }
      if (!reps) {
        setFormError(`Informe as repetições para "${name}".`)
        return
      }
      const targetLoadKg = parseOptionalNumber(draft.targetLoadKg)
      if (targetLoadKg !== null && targetLoadKg < 0) {
        setFormError(`A carga sugerida para "${name}" não pode ser negativa.`)
        return
      }
      const restParsed = draft.restSeconds.trim() ? Number(draft.restSeconds) : null
      if (
        restParsed !== null &&
        (!Number.isInteger(restParsed) || restParsed < 0 || restParsed > 600)
      ) {
        setFormError(`O descanso para "${name}" deve ser entre 0 e 600 segundos.`)
        return
      }

      exercises.push({
        ...(draft.id ? { id: draft.id } : {}),
        name,
        muscleGroup: draft.muscleGroup.trim() || null,
        setsCount: setsNum,
        repsTarget: reps,
        targetLoadKg,
        restSeconds: restParsed,
        notes: draft.notes.trim() || null,
      })
    }

    const payload: WorkoutPlanPayload = {
      divisionLabel: cleanLabel,
      title: cleanTitle,
      goalNotes: goalNotes.trim() || null,
      exercises,
    }

    setSavingPlan(true)
    try {
      const saved = editingPlanId
        ? await onUpdatePlan(editingPlanId, payload)
        : await onCreatePlan(payload)
      setSelectedPlanId(saved.id)
      setShowPlanForm(false)
      setEditingPlanId(null)
      onFeedback(
        editingPlanId
          ? `Treino ${saved.divisionLabel} atualizado.`
          : `Treino ${saved.divisionLabel} criado.`,
      )
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Não foi possível salvar a divisão de treino.',
      )
    } finally {
      setSavingPlan(false)
    }
  }

  async function handleDuplicateActivePlan() {
    if (!activePlan) return
    setBusyPlanAction(true)
    try {
      const copy = await onDuplicatePlan(activePlan.id)
      setSelectedPlanId(copy.id)
      onFeedback(`Divisão duplicada como Treino ${copy.divisionLabel}.`)
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao duplicar divisão de treino.')
    } finally {
      setBusyPlanAction(false)
    }
  }

  async function handleDeleteConfirmedPlan(planId: string) {
    setBusyPlanAction(true)
    try {
      await onDeletePlan(planId)
      setConfirmDeletePlanId(null)
      setSelectedPlanId(null)
      onFeedback('Divisão de treino excluída.')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao excluir divisão de treino.')
    } finally {
      setBusyPlanAction(false)
    }
  }

  function handleOpenLogForm(ex: WorkoutExerciseItem) {
    if (activeLogExerciseId === ex.id) {
      setActiveLogExerciseId(null)
      return
    }
    setActiveLogExerciseId(ex.id)
    setLogDate(getTodayIso())
    setLogSets(String(ex.setsCount))
    setLogReps(ex.repsTarget)
    setLogLoad(
      ex.latestLoadKg !== null
        ? String(ex.latestLoadKg)
        : ex.targetLoadKg !== null
          ? String(ex.targetLoadKg)
          : '',
    )
    setLogNotes('')
  }

  async function handleSubmitLoadLog(e: FormEvent, planId: string, exerciseId: string) {
    e.preventDefault()
    const loadValue = parseOptionalNumber(logLoad)
    if (!logDate) {
      onError('Informe a data de execução.')
      return
    }
    if (loadValue === null || loadValue < 0) {
      onError('Informe uma carga válida em kg (0 ou maior).')
      return
    }

    const setsValue = logSets.trim() ? Number(logSets) : null
    if (setsValue !== null && (!Number.isInteger(setsValue) || setsValue < 1 || setsValue > 30)) {
      onError('Séries realizadas deve ser entre 1 e 30.')
      return
    }

    setSavingLog(true)
    try {
      await logExerciseLoad(studentId, planId, exerciseId, {
        performedDate: logDate,
        setsCompleted: setsValue,
        repsPerformed: logReps.trim() || null,
        loadKg: loadValue,
        notes: logNotes.trim() || null,
      })
      const refreshedLogs = await fetchExerciseLoadLogs(studentId, planId, exerciseId)
      setLogsByExerciseId((prev) => ({ ...prev, [exerciseId]: refreshedLogs }))
      await onWorkoutsChanged()
      setActiveLogExerciseId(null)
      setExpandedHistoryId(exerciseId)
      onFeedback('Carga registrada com sucesso.')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao registrar carga.')
    } finally {
      setSavingLog(false)
    }
  }

  async function handleToggleHistory(planId: string, exerciseId: string) {
    if (expandedHistoryId === exerciseId) {
      setExpandedHistoryId(null)
      return
    }
    setExpandedHistoryId(exerciseId)
    setLoadingHistoryId(exerciseId)
    try {
      const logs = await fetchExerciseLoadLogs(studentId, planId, exerciseId)
      setLogsByExerciseId((prev) => ({ ...prev, [exerciseId]: logs }))
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao carregar histórico de cargas.')
    } finally {
      setLoadingHistoryId(null)
    }
  }

  async function handleDeleteLog(planId: string, exerciseId: string, logId: string) {
    setDeletingLogId(logId)
    try {
      await deleteExerciseLoadLog(studentId, planId, exerciseId, logId)
      const refreshedLogs = await fetchExerciseLoadLogs(studentId, planId, exerciseId)
      setLogsByExerciseId((prev) => ({ ...prev, [exerciseId]: refreshedLogs }))
      await onWorkoutsChanged()
      onFeedback('Registro de carga removido.')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao remover registro de carga.')
    } finally {
      setDeletingLogId(null)
    }
  }

  return (
    <section
      aria-label="Ficha de treino estruturada"
      className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-mk-rule bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <Dumbbell className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
              Ficha de Treino Estruturada
            </h2>
            <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
              Divisões A/B/C com prescrição de séries, repetições, descanso e progressão de carga.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreatePlan}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
          <span>Nova divisão</span>
        </button>
      </div>

      {/* Create / Edit Division Form */}
      {showPlanForm && (
        <form
          onSubmit={(e) => void handleSubmitPlan(e)}
          className="mt-5 space-y-4 rounded-xl border border-mk-rule bg-mk-surface/50 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
              {editingPlanId ? 'Editar divisão de treino' : 'Nova divisão de treino'}
            </h3>
            <button
              type="button"
              aria-label="Fechar formulário de treino"
              onClick={() => {
                setShowPlanForm(false)
                setEditingPlanId(null)
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-2">
              <label htmlFor="workout-division" className={LABEL_CLASS}>
                Divisão
              </label>
              <input
                id="workout-division"
                type="text"
                maxLength={16}
                placeholder="A"
                value={divisionLabel}
                onChange={(e) => setDivisionLabel(e.target.value)}
                className={`${INPUT_CLASS} font-mono uppercase`}
              />
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="workout-title" className={LABEL_CLASS}>
                Título da divisão
              </label>
              <input
                id="workout-title"
                type="text"
                maxLength={120}
                placeholder="Ex.: Inferiores & Core"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="workout-goal-notes" className={LABEL_CLASS}>
                Observações / objetivo
              </label>
              <input
                id="workout-goal-notes"
                type="text"
                placeholder="Ex.: Cadência controlada, pausa no pico"
                value={goalNotes}
                onChange={(e) => setGoalNotes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-mk-ink dark:text-mk-ivory">
                Exercícios ({exerciseDrafts.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  setExerciseDrafts((prev) => [...prev, createEmptyExerciseDraft()])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-mk-ink hover:text-mk-gold dark:text-mk-ivory dark:hover:text-mk-gold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adicionar exercício</span>
              </button>
            </div>

            {exerciseDrafts.map((draft, index) => (
              <div
                key={draft.key}
                className="rounded-lg border border-mk-rule bg-white p-3 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    #{index + 1}
                  </span>
                  {exerciseDrafts.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remover exercício ${index + 1}`}
                      onClick={() =>
                        setExerciseDrafts((prev) => prev.filter((item) => item.key !== draft.key))
                      }
                      className="text-xs text-rose-700 hover:underline dark:text-rose-300"
                    >
                      Remover
                    </button>
                  )}
                </div>

                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label htmlFor={`ex-name-${draft.key}`} className={LABEL_CLASS}>
                      Exercício
                    </label>
                    <input
                      id={`ex-name-${draft.key}`}
                      type="text"
                      placeholder="Ex.: Agachamento livre"
                      value={draft.name}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { name: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor={`ex-muscle-${draft.key}`} className={LABEL_CLASS}>
                      Grupo muscular
                    </label>
                    <input
                      id={`ex-muscle-${draft.key}`}
                      type="text"
                      placeholder="Ex.: Quadríceps"
                      value={draft.muscleGroup}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { muscleGroup: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label htmlFor={`ex-sets-${draft.key}`} className={LABEL_CLASS}>
                      Séries
                    </label>
                    <input
                      id={`ex-sets-${draft.key}`}
                      type="number"
                      min={1}
                      max={30}
                      value={draft.setsCount}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { setsCount: e.target.value })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`ex-reps-${draft.key}`} className={LABEL_CLASS}>
                      Repetições
                    </label>
                    <input
                      id={`ex-reps-${draft.key}`}
                      type="text"
                      placeholder="8-12"
                      value={draft.repsTarget}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { repsTarget: e.target.value })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`ex-load-${draft.key}`} className={LABEL_CLASS}>
                      Carga (kg)
                    </label>
                    <input
                      id={`ex-load-${draft.key}`}
                      type="text"
                      inputMode="decimal"
                      placeholder="40"
                      value={draft.targetLoadKg}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { targetLoadKg: e.target.value })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor={`ex-rest-${draft.key}`} className={LABEL_CLASS}>
                      Descanso (seg)
                    </label>
                    <input
                      id={`ex-rest-${draft.key}`}
                      type="number"
                      min={0}
                      max={600}
                      placeholder="60"
                      value={draft.restSeconds}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { restSeconds: e.target.value })
                      }
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <label htmlFor={`ex-notes-${draft.key}`} className={LABEL_CLASS}>
                      Observações técnicas
                    </label>
                    <input
                      id={`ex-notes-${draft.key}`}
                      type="text"
                      placeholder="Ex.: Amplitude controlada, sem valgo dinâmico"
                      value={draft.notes}
                      onChange={(e) =>
                        handleUpdateExerciseDraft(draft.key, { notes: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={savingPlan}
              onClick={() => {
                setShowPlanForm(false)
                setEditingPlanId(null)
              }}
              className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingPlan}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
            >
              {savingPlan && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{editingPlanId ? 'Salvar alterações' : 'Salvar divisão'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Empty state */}
      {plans.length === 0 && !showPlanForm ? (
        <div className="mt-5 rounded-xl border border-dashed border-mk-rule px-4 py-8 text-center dark:border-mk-dark-rule">
          <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
            Nenhuma ficha estruturada cadastrada ainda.
          </p>
          <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
            Monte divisões A, B ou C para prescrever exercícios e acompanhar a progressão de cargas.
          </p>
        </div>
      ) : null}

      {/* Division pill tabs & active division */}
      {activePlan && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Divisões de treino">
              {plans.map((plan) => {
                const isSelected = plan.id === activePlan.id
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedPlanId(plan.id)
                      setConfirmDeletePlanId(null)
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                      isSelected
                        ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-gold dark:bg-mk-gold/15 dark:text-mk-gold'
                        : 'border-mk-rule bg-mk-surface/60 text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                    }`}
                  >
                    <span className="font-mono">Treino {plan.divisionLabel}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={busyPlanAction}
                onClick={() => void handleDuplicateActivePlan()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Duplicar</span>
              </button>
              <button
                type="button"
                disabled={busyPlanAction}
                onClick={() => handleOpenEditPlan(activePlan)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
              {allowDelete && (
                <button
                  type="button"
                  disabled={busyPlanAction}
                  onClick={() => setConfirmDeletePlanId(activePlan.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Excluir</span>
                </button>
              )}
            </div>
          </div>

          {confirmDeletePlanId === activePlan.id && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100">
              <span>
                Excluir <strong>Treino {activePlan.divisionLabel}</strong> e todo o histórico de
                cargas desta divisão?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeletePlanId(null)}
                  className="rounded border border-mk-rule bg-white px-2.5 py-1 text-xs font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busyPlanAction}
                  onClick={() => void handleDeleteConfirmedPlan(activePlan.id)}
                  className="rounded bg-rose-700 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
                >
                  Confirmar exclusão
                </button>
              </div>
            </div>
          )}

          {/* Active plan header */}
          <div className="border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
            <h3 className="font-display text-sm font-medium text-mk-ink dark:text-mk-ivory">
              Treino {activePlan.divisionLabel} — {activePlan.title}
            </h3>
            {activePlan.goalNotes && (
              <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                {activePlan.goalNotes}
              </p>
            )}
          </div>

          {/* Exercises list */}
          <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
            {activePlan.exercises.map((exercise) => {
              const isLogOpen = activeLogExerciseId === exercise.id
              const isHistoryOpen = expandedHistoryId === exercise.id
              const historyLogs = logsByExerciseId[exercise.id] ?? []
              const delta = exercise.loadDeltaKg

              return (
                <li key={exercise.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                          {exercise.name}
                        </p>
                        {exercise.muscleGroup && (
                          <span className="rounded border border-mk-rule bg-mk-surface px-1.5 py-0.5 text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                            {exercise.muscleGroup}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                        <span>
                          {exercise.setsCount} × {exercise.repsTarget}
                        </span>
                        {exercise.restSeconds !== null && (
                          <span>Descanso: {exercise.restSeconds}s</span>
                        )}
                        {exercise.targetLoadKg !== null && (
                          <span>Meta: {formatLoadKg(exercise.targetLoadKg)}</span>
                        )}
                      </div>

                      {exercise.notes && (
                        <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          {exercise.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {exercise.latestLoadKg !== null && (
                        <div className="inline-flex items-center gap-1.5 rounded-md border border-mk-rule bg-mk-surface/70 px-2 py-1 font-mono text-xs text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                          <span>Última: {formatLoadKg(exercise.latestLoadKg)}</span>
                          {delta !== null && delta !== 0 && (
                            <span
                              className={`inline-flex items-center gap-0.5 font-medium ${
                                delta > 0
                                  ? 'text-mk-emerald'
                                  : 'text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              {delta > 0 ? (
                                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <TrendingDown className="h-3 w-3" aria-hidden="true" />
                              )}
                              {formatDeltaKg(delta)}
                            </span>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenLogForm(exercise)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-input bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Registrar carga</span>
                      </button>

                      <button
                        type="button"
                        aria-expanded={isHistoryOpen}
                        onClick={() => void handleToggleHistory(activePlan.id, exercise.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                      >
                        <History className="h-3 w-3" aria-hidden="true" />
                        <span>Histórico ({exercise.logsCount})</span>
                        {isHistoryOpen ? (
                          <ChevronUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Inline load log form */}
                  {isLogOpen && (
                    <form
                      onSubmit={(e) => void handleSubmitLoadLog(e, activePlan.id, exercise.id)}
                      className="mt-3 grid gap-2.5 rounded-lg border border-mk-rule bg-mk-surface/50 p-3 sm:grid-cols-12 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40"
                    >
                      <div className="sm:col-span-3">
                        <label htmlFor={`log-date-${exercise.id}`} className={LABEL_CLASS}>
                          Data
                        </label>
                        <input
                          id={`log-date-${exercise.id}`}
                          type="date"
                          value={logDate}
                          onChange={(e) => setLogDate(e.target.value)}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`log-load-${exercise.id}`} className={LABEL_CLASS}>
                          Carga (kg)
                        </label>
                        <input
                          id={`log-load-${exercise.id}`}
                          type="text"
                          inputMode="decimal"
                          placeholder="45"
                          value={logLoad}
                          onChange={(e) => setLogLoad(e.target.value)}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`log-sets-${exercise.id}`} className={LABEL_CLASS}>
                          Séries
                        </label>
                        <input
                          id={`log-sets-${exercise.id}`}
                          type="number"
                          min={1}
                          max={30}
                          value={logSets}
                          onChange={(e) => setLogSets(e.target.value)}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor={`log-reps-${exercise.id}`} className={LABEL_CLASS}>
                          Reps
                        </label>
                        <input
                          id={`log-reps-${exercise.id}`}
                          type="text"
                          value={logReps}
                          onChange={(e) => setLogReps(e.target.value)}
                          className={`${INPUT_CLASS} font-mono`}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label htmlFor={`log-notes-${exercise.id}`} className={LABEL_CLASS}>
                          Observação
                        </label>
                        <input
                          id={`log-notes-${exercise.id}`}
                          type="text"
                          placeholder="Ex.: Boa execução"
                          value={logNotes}
                          onChange={(e) => setLogNotes(e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 sm:col-span-12">
                        <button
                          type="button"
                          onClick={() => setActiveLogExerciseId(null)}
                          className="h-8 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={savingLog}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink"
                        >
                          {savingLog && (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          )}
                          <span>Salvar carga</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Expandable progression history */}
                  {isHistoryOpen && (
                    <div className="mt-3 rounded-lg border border-mk-rule bg-mk-surface/40 p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/30">
                      {loadingHistoryId === exercise.id ? (
                        <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          Carregando histórico...
                        </p>
                      ) : historyLogs.length === 0 ? (
                        <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          Nenhuma carga registrada ainda para este exercício.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          <LoadSparkline logs={historyLogs} />
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-mk-rule text-[11px] uppercase tracking-[0.04em] text-mk-muted dark:border-mk-dark-rule dark:text-mk-dark-muted">
                                  <th className="py-1.5 pr-3 font-medium">Data</th>
                                  <th className="py-1.5 pr-3 font-medium">Carga</th>
                                  <th className="py-1.5 pr-3 font-medium">Variação</th>
                                  <th className="py-1.5 pr-3 font-medium">Execução</th>
                                  <th className="py-1.5 pr-3 font-medium">Observação</th>
                                  {allowDelete && <th className="py-1.5 text-right font-medium" />}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-mk-rule/70 dark:divide-mk-dark-rule/70">
                                {historyLogs.map((log, idx) => {
                                  const prev = historyLogs[idx + 1]
                                  const diff = prev ? log.loadKg - prev.loadKg : null
                                  return (
                                    <tr key={log.id}>
                                      <td className="py-1.5 pr-3 font-mono text-mk-muted dark:text-mk-dark-muted">
                                        {formatDateBR(log.performedDate)}
                                      </td>
                                      <td className="py-1.5 pr-3 font-mono font-medium text-mk-ink dark:text-mk-ivory">
                                        {formatLoadKg(log.loadKg)}
                                      </td>
                                      <td className="py-1.5 pr-3 font-mono">
                                        {diff === null || diff === 0 ? (
                                          <span className="text-mk-muted dark:text-mk-dark-muted">
                                            —
                                          </span>
                                        ) : (
                                          <span
                                            className={
                                              diff > 0
                                                ? 'text-mk-emerald'
                                                : 'text-rose-600 dark:text-rose-300'
                                            }
                                          >
                                            {formatDeltaKg(diff)}
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-1.5 pr-3 font-mono text-mk-muted dark:text-mk-dark-muted">
                                        {log.setsCompleted ?? '—'} × {log.repsPerformed ?? '—'}
                                      </td>
                                      <td className="py-1.5 pr-3 text-mk-muted dark:text-mk-dark-muted">
                                        {log.notes || '—'}
                                      </td>
                                      {allowDelete && (
                                        <td className="py-1.5 text-right">
                                          <button
                                            type="button"
                                            disabled={deletingLogId === log.id}
                                            aria-label={`Remover registro de ${formatDateBR(log.performedDate)}`}
                                            onClick={() =>
                                              void handleDeleteLog(
                                                activePlan.id,
                                                exercise.id,
                                                log.id,
                                              )
                                            }
                                            className="text-rose-700 hover:underline disabled:opacity-40 dark:text-rose-300"
                                          >
                                            Remover
                                          </button>
                                        </td>
                                      )}
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
