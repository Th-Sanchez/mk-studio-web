import { useState } from 'react'
import { CheckCircle2, Dumbbell, Loader2 } from 'lucide-react'
import { ApiError } from '../../services/api'
import {
  completeStudentWorkout,
  type StudentWorkoutCompletion,
  type StudentWorkoutsResponse,
} from '../../services/studentPortalService'
import { formatDateBR } from '../../utils/formatters'

interface StudentWorkoutsTabProps {
  data: StudentWorkoutsResponse
  onCompleted: (completion: StudentWorkoutCompletion) => void
}

export function StudentWorkoutsTab({ data, onCompleted }: StudentWorkoutsTabProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>(data.plans[0]?.id ?? '')
  const [checkedByPlan, setCheckedByPlan] = useState<Record<string, string[]>>({})
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const activePlan = data.plans.find((p) => p.id === selectedPlanId) ?? data.plans[0] ?? null

  if (!activePlan) {
    return (
      <section className="rounded-2xl border border-mk-rule bg-white p-6 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <Dumbbell className="mx-auto h-6 w-6 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
        <h3 className="mt-3 font-display text-lg font-medium">Nenhuma ficha publicada ainda</h3>
        <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
          Assim que seu personal publicar sua divisão de treino A/B/C, ela aparecerá aqui.
        </p>
      </section>
    )
  }

  const checkedIds = checkedByPlan[activePlan.id] ?? []
  const totalExercises = activePlan.exercises.length
  const checkedCount = checkedIds.length
  const progressPct = totalExercises > 0 ? Math.round((checkedCount / totalExercises) * 100) : 0

  function toggleExercise(exerciseId: string) {
    setCheckedByPlan((prev) => {
      const current = prev[activePlan.id] ?? []
      const exists = current.includes(exerciseId)
      return {
        ...prev,
        [activePlan.id]: exists
          ? current.filter((id) => id !== exerciseId)
          : [...current, exerciseId],
      }
    })
  }

  async function handleComplete() {
    setError(null)
    setSuccessMsg(null)
    setSubmitting(true)

    try {
      const idsToSend =
        checkedIds.length > 0 ? checkedIds : activePlan.exercises.map((e) => e.id)
      const completion = await completeStudentWorkout(activePlan.id, idsToSend, notes)
      onCompleted(completion)
      setCheckedByPlan((prev) => ({ ...prev, [activePlan.id]: [] }))
      setNotes('')
      setSuccessMsg(
        `Treino ${completion.divisionLabel} concluído (${completion.completedExercisesCount}/${completion.totalExercisesCount} exercícios).`,
      )
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível registrar a conclusão do treino.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Divisões de treino">
        {data.plans.map((plan) => {
          const isSelected = plan.id === activePlan.id
          return (
            <button
              key={plan.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedPlanId(plan.id)
                setError(null)
                setSuccessMsg(null)
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-xs font-medium transition ${
                isSelected
                  ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                  : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted dark:hover:text-mk-ivory'
              }`}
            >
              <span className="font-mono font-semibold text-mk-gold">{plan.divisionLabel}</span>
              <span>{plan.title}</span>
            </button>
          )
        })}
      </div>

      <section className="rounded-2xl border border-mk-rule bg-white p-5 sm:p-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
              Divisão {activePlan.divisionLabel}
            </p>
            <h3 className="mt-1 font-display text-xl font-medium tracking-tight">
              {activePlan.title}
            </h3>
            {activePlan.goalNotes && (
              <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                {activePlan.goalNotes}
              </p>
            )}
          </div>
          <div className="text-right">
            <span className="font-mono text-sm font-semibold">
              {checkedCount}/{totalExercises}
            </span>
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">marcados</p>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-elevated">
          <div
            className="h-full bg-mk-gold transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ul className="mt-5 divide-y divide-mk-rule dark:divide-mk-dark-rule">
          {activePlan.exercises.map((ex) => {
            const isChecked = checkedIds.includes(ex.id)
            return (
              <li key={ex.id} className="py-3.5 first:pt-0 last:pb-0">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleExercise(ex.id)}
                    className="mt-1 h-4 w-4 rounded border-mk-input accent-mk-gold"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          isChecked
                            ? 'text-mk-muted line-through dark:text-mk-dark-muted'
                            : 'text-mk-ink dark:text-mk-ivory'
                        }`}
                      >
                        {ex.name}
                      </span>
                      <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                        {ex.setsCount}×{ex.repsTarget}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      {ex.muscleGroup && <span>{ex.muscleGroup}</span>}
                      {(ex.latestLoadKg ?? ex.targetLoadKg) != null && (
                        <span className="font-mono">
                          Carga: {ex.latestLoadKg ?? ex.targetLoadKg} kg
                        </span>
                      )}
                      {ex.restSeconds != null && (
                        <span className="font-mono">Descanso: {ex.restSeconds}s</span>
                      )}
                    </div>
                    {ex.notes && (
                      <p className="mt-1 text-xs text-mk-muted/90 dark:text-mk-dark-muted">
                        {ex.notes}
                      </p>
                    )}
                  </div>
                </label>
              </li>
            )
          })}
        </ul>

        <div className="mt-5 space-y-3 border-t border-mk-rule pt-4 dark:border-mk-dark-rule">
          {successMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="workout-completion-notes"
              className="mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Observações do treino (opcional)
            </label>
            <input
              id="workout-completion-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Aumentei carga no agachamento"
              className="w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-xs text-mk-ink placeholder:text-mk-muted/60 focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
            />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleComplete}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink px-4 text-sm font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Registrando...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                Marcar treino como concluído
              </>
            )}
          </button>
        </div>
      </section>

      {data.recentCompletions.length > 0 && (
        <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
            Treinos concluídos recentemente
          </h4>
          <ul className="mt-3 divide-y divide-mk-rule text-xs dark:divide-mk-dark-rule">
            {data.recentCompletions.slice(0, 6).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-mono font-semibold text-mk-gold-text dark:text-mk-gold">
                    {item.divisionLabel}
                  </span>{' '}
                  <span className="font-medium">{item.planTitle}</span>
                  {item.notes && (
                    <p className="mt-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      {item.notes}
                    </p>
                  )}
                </div>
                <div className="text-right font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                  <div>{formatDateBR(item.completedDate)}</div>
                  <div>
                    {item.completedExercisesCount}/{item.totalExercisesCount} exercícios
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
