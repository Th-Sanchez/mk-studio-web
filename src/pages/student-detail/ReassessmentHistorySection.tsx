import { useState, type FormEvent } from 'react'
import { Calendar, History, Loader2, Plus, X } from 'lucide-react'
import {
  BODY_PERIMETRY_FIELDS,
  EMPTY_BODY_PERIMETRY,
  PRIMARY_GOAL_LABELS,
  type AnamnesisHistoryItem,
  type BodyPerimetry,
  type CreateReassessmentPayload,
  type PrimaryGoal,
  type StudentDetail,
} from '../../types/anamnesis'
import { formatDateTimeBR, parseOptionalNumber } from '../../utils/formatters'
import { classifyBmi, INPUT_CLASS, LABEL_CLASS } from './constants'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

interface ReassessmentHistorySectionProps {
  currentAnamnesis: AnamnesisDetail
  history: AnamnesisHistoryItem[]
  onCreateReassessment: (payload: CreateReassessmentPayload) => Promise<void>
  creating: boolean
  readOnly?: boolean
  initialOpenForm?: boolean
}

function buildInitialForm(current: AnamnesisDetail): CreateReassessmentPayload {
  return {
    weightKg: null,
    heightCm: current.physicalAssessment.heightCm,
    bodyFatPercentage: null,
    muscleMassKg: null,
    bloodPressure: null,
    restingHeartRate: null,
    professionalNotes: null,
    primaryGoal: current.primaryGoal,
    primaryGoalOther: current.primaryGoalOther,
    intendedWeeklyFrequency: current.intendedWeeklyFrequency,
  }
}

function formatDelta(current: number | null, previous: number | null, unit: string): {
  label: string
  tone: 'positive' | 'negative' | 'neutral'
} | null {
  if (current === null || previous === null) return null
  const diff = Number((current - previous).toFixed(1))
  if (diff === 0) {
    return { label: `0.0 ${unit}`, tone: 'neutral' }
  }
  const sign = diff > 0 ? '+' : ''
  return {
    label: `${sign}${diff.toFixed(1)} ${unit}`,
    tone: diff > 0 ? 'positive' : 'negative',
  }
}

export function ReassessmentHistorySection({
  currentAnamnesis,
  history,
  onCreateReassessment,
  creating,
  readOnly = false,
  initialOpenForm = false,
}: ReassessmentHistorySectionProps) {
  const [showForm, setShowForm] = useState(() => Boolean(initialOpenForm))
  const [form, setForm] = useState<CreateReassessmentPayload>(() =>
    buildInitialForm(currentAnamnesis),
  )
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleOpenForm() {
    setForm(buildInitialForm(currentAnamnesis))
    setValidationError(null)
    setShowForm(true)
  }

  function handleCancelForm() {
    setValidationError(null)
    setShowForm(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setValidationError(null)

    const hasMetric =
      form.weightKg !== null ||
      form.heightCm !== null ||
      form.bodyFatPercentage !== null ||
      form.muscleMassKg !== null ||
      Boolean(form.bloodPressure?.trim()) ||
      form.restingHeartRate !== null ||
      Boolean(form.professionalNotes?.trim()) ||
      Boolean(form.perimetry && Object.values(form.perimetry).some((v) => v !== null))

    if (!hasMetric) {
      setValidationError(
        'Informe ao menos uma métrica física ou observação para registrar a reavaliação.',
      )
      return
    }

    if (form.primaryGoal === 'OTHER' && !form.primaryGoalOther?.trim()) {
      setValidationError("Descreva o objetivo principal ao selecionar 'Outros'.")
      return
    }

    try {
      await onCreateReassessment({
        ...form,
        bloodPressure: form.bloodPressure?.trim() || null,
        professionalNotes: form.professionalNotes?.trim() || null,
        primaryGoalOther:
          form.primaryGoal === 'OTHER' ? form.primaryGoalOther?.trim() || null : null,
      })
      setShowForm(false)
    } catch {
      // Erro tratado e exibido no componente pai
    }
  }

  return (
    <section className="space-y-5 rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
            <h3 className="font-serif text-lg font-semibold tracking-tight text-black dark:text-mk-ivory">
              Histórico de Reavaliações
            </h3>
            <span className="rounded-[3px] bg-mk-alabaster px-2 py-0.5 font-mono text-[10px] font-semibold text-mk-stone dark:bg-white/10 dark:text-mk-stone-dark">
              {history.length} {history.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-mk-stone dark:text-mk-stone-dark">
            Registre novas avaliações periódicas preservando todo o histórico do aluno.
          </p>
        </div>

        {!readOnly && (
          <button
            type="button"
            aria-expanded={showForm}
            aria-controls="reassessment-form"
            onClick={showForm ? handleCancelForm : handleOpenForm}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-[11px] font-bold uppercase tracking-wider transition ${
              showForm
                ? 'border border-mk-hairline bg-white text-mk-stone hover:text-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:text-mk-ivory'
                : 'bg-black text-white hover:bg-mk-charcoal dark:bg-mk-gold dark:text-black dark:hover:bg-mk-gold-hover'
            }`}
          >
            {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showForm ? 'Cancelar' : 'Nova Reavaliação'}</span>
          </button>
        )}
      </div>

      {!readOnly && showForm && (
        <form
          id="reassessment-form"
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[4px] border border-mk-gold/40 bg-mk-alabaster/60 p-4 dark:border-mk-gold/30 dark:bg-mk-elevated/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
              Nova Entrada na Linha do Tempo
            </span>
            <span className="text-[10px] text-mk-stone dark:text-mk-stone-dark">
              Mantém histórico médico e termo vigente
            </span>
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-[4px] border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {validationError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="reassessment-weightKg" className={LABEL_CLASS}>
                Novo Peso (kg)
              </label>
              <input
                id="reassessment-weightKg"
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder={
                  currentAnamnesis.physicalAssessment.weightKg != null
                    ? String(currentAnamnesis.physicalAssessment.weightKg)
                    : 'Ex.: 62.5'
                }
                value={form.weightKg ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    weightKg: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reassessment-heightCm" className={LABEL_CLASS}>
                Altura (cm)
              </label>
              <input
                id="reassessment-heightCm"
                type="number"
                step="0.5"
                inputMode="decimal"
                placeholder="Ex.: 168"
                value={form.heightCm ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    heightCm: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reassessment-bodyFatPercentage" className={LABEL_CLASS}>
                % Gordura
              </label>
              <input
                id="reassessment-bodyFatPercentage"
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder={
                  currentAnamnesis.physicalAssessment.bodyFatPercentage != null
                    ? String(currentAnamnesis.physicalAssessment.bodyFatPercentage)
                    : 'Ex.: 20.5'
                }
                value={form.bodyFatPercentage ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    bodyFatPercentage: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reassessment-muscleMassKg" className={LABEL_CLASS}>
                Massa Muscular (kg)
              </label>
              <input
                id="reassessment-muscleMassKg"
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder={
                  currentAnamnesis.physicalAssessment.muscleMassKg != null
                    ? String(currentAnamnesis.physicalAssessment.muscleMassKg)
                    : 'Ex.: 28.5'
                }
                value={form.muscleMassKg ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    muscleMassKg: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reassessment-bloodPressure" className={LABEL_CLASS}>
                Pressão (PA)
              </label>
              <input
                id="reassessment-bloodPressure"
                type="text"
                placeholder={currentAnamnesis.physicalAssessment.bloodPressure ?? '120/80'}
                value={form.bloodPressure ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    bloodPressure: e.target.value || null,
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reassessment-restingHeartRate" className={LABEL_CLASS}>
                FC Repouso (bpm)
              </label>
              <input
                id="reassessment-restingHeartRate"
                type="number"
                inputMode="numeric"
                placeholder={
                  currentAnamnesis.physicalAssessment.restingHeartRate != null
                    ? String(currentAnamnesis.physicalAssessment.restingHeartRate)
                    : '65'
                }
                value={form.restingHeartRate ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    restingHeartRate: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-mk-rule bg-white/70 p-3 dark:border-mk-dark-rule dark:bg-mk-dark-surface/60">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
              Perimetria Corporal (cm) — opcional
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {BODY_PERIMETRY_FIELDS.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`reassessment-perimetry-${field.key}`}
                    className={LABEL_CLASS}
                  >
                    {field.label} (cm)
                  </label>
                  <input
                    id={`reassessment-perimetry-${field.key}`}
                    type="number"
                    step="0.1"
                    min="10"
                    max="250"
                    inputMode="decimal"
                    placeholder="—"
                    value={form.perimetry?.[field.key] ?? ''}
                    onChange={(e) => {
                      const val = parseOptionalNumber(e.target.value)
                      setForm((prev) => {
                        const next: BodyPerimetry = {
                          ...EMPTY_BODY_PERIMETRY,
                          ...(prev.perimetry ?? {}),
                          [field.key]: val,
                        }
                        const hasAny = Object.values(next).some((v) => v !== null)
                        return {
                          ...prev,
                          perimetry: hasAny ? next : null,
                        }
                      })
                    }}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reassessment-primaryGoal" className={LABEL_CLASS}>
                Objetivo Principal
              </label>
              <select
                id="reassessment-primaryGoal"
                value={form.primaryGoal ?? currentAnamnesis.primaryGoal}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    primaryGoal: e.target.value as PrimaryGoal,
                  }))
                }
                className={INPUT_CLASS}
              >
                {(Object.keys(PRIMARY_GOAL_LABELS) as PrimaryGoal[]).map((goal) => (
                  <option key={goal} value={goal}>
                    {PRIMARY_GOAL_LABELS[goal]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reassessment-frequency" className={LABEL_CLASS}>
                Frequência Semanal (x/sem)
              </label>
              <input
                id="reassessment-frequency"
                type="number"
                min={1}
                max={7}
                value={form.intendedWeeklyFrequency ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    intendedWeeklyFrequency: parseOptionalNumber(e.target.value),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {form.primaryGoal === 'OTHER' && (
            <div>
              <label htmlFor="reassessment-primaryGoalOther" className={LABEL_CLASS}>
                Descrição do Objetivo (Outros)
              </label>
              <input
                id="reassessment-primaryGoalOther"
                type="text"
                maxLength={150}
                value={form.primaryGoalOther ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    primaryGoalOther: e.target.value || null,
                  }))
                }
                placeholder="Descreva o objetivo..."
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div>
            <label htmlFor="reassessment-professionalNotes" className={LABEL_CLASS}>
              Observações da Reavaliação
            </label>
            <textarea
              id="reassessment-professionalNotes"
              rows={3}
              maxLength={5000}
              value={form.professionalNotes ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  professionalNotes: e.target.value || null,
                }))
              }
              placeholder="Evolução postural, ganho de carga, ajustes de protocolo..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelForm}
              className="rounded-[4px] border border-mk-hairline bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-mk-stone transition hover:text-black dark:border-white/15 dark:bg-mk-charcoal dark:text-mk-stone-dark dark:hover:text-mk-ivory"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-[4px] bg-mk-gold px-4 py-2 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-mk-gold-hover disabled:opacity-60"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{creating ? 'Registrando...' : 'Registrar Reavaliação'}</span>
            </button>
          </div>
        </form>
      )}

      {history.length === 0 ? (
        <p className="rounded-[4px] bg-mk-alabaster/60 p-4 text-center text-xs text-mk-stone dark:bg-mk-elevated dark:text-mk-stone-dark">
          Nenhum registro encontrado no histórico deste aluno.
        </p>
      ) : (
        <ol className="space-y-3">
          {history.map((item, idx) => {
            const previous = history[idx + 1]
            const isLatest = idx === 0
            const isInitial = idx === history.length - 1 && history.length > 1
            const badgeLabel = isLatest
              ? 'Atual'
              : isInitial
                ? 'Anamnese Inicial'
                : `Reavaliação #${history.length - idx}`

            const pa = item.physicalAssessment
            const bmi =
              pa.weightKg !== null && pa.heightCm !== null && pa.heightCm > 0
                ? pa.weightKg / Math.pow(pa.heightCm / 100, 2)
                : null

            const weightDelta = previous
              ? formatDelta(pa.weightKg, previous.physicalAssessment.weightKg, 'kg')
              : null
            const fatDelta = previous
              ? formatDelta(
                  pa.bodyFatPercentage,
                  previous.physicalAssessment.bodyFatPercentage,
                  '%',
                )
              : null
            const muscleDelta = previous
              ? formatDelta(pa.muscleMassKg, previous.physicalAssessment.muscleMassKg, 'kg')
              : null

            const goalLabel =
              item.primaryGoal === 'OTHER' && item.primaryGoalOther
                ? item.primaryGoalOther
                : PRIMARY_GOAL_LABELS[item.primaryGoal]

            return (
              <li
                key={item.id}
                className={`rounded-[4px] border p-4 transition ${
                  isLatest
                    ? 'border-mk-gold/50 bg-[#FFFDF7] dark:border-mk-gold/40 dark:bg-mk-elevated/80'
                    : 'border-mk-hairline/70 bg-mk-alabaster/40 dark:border-white/10 dark:bg-mk-elevated/40'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isLatest
                          ? 'bg-black text-white dark:bg-mk-gold dark:text-black'
                          : 'bg-white text-mk-stone shadow-2xs dark:bg-mk-charcoal dark:text-mk-stone-dark'
                      }`}
                    >
                      {badgeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-mk-stone dark:text-mk-stone-dark">
                      <Calendar className="h-3 w-3 text-mk-gold-text dark:text-mk-gold" />
                      {formatDateTimeBR(item.createdAt)}
                    </span>
                  </div>

                  <span className="text-[11px] font-medium text-black dark:text-mk-ivory">
                    {goalLabel} • {item.intendedWeeklyFrequency}x/sem
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      Peso
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.weightKg !== null ? `${pa.weightKg} kg` : '—'}
                    </span>
                    {weightDelta && (
                      <span className="ml-1.5 rounded-[2px] bg-mk-alabaster px-1 py-0.5 font-mono text-[10px] font-semibold text-mk-gold-text dark:bg-white/10 dark:text-mk-gold">
                        {weightDelta.label}
                      </span>
                    )}
                  </div>

                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      Altura / IMC
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.heightCm !== null ? `${pa.heightCm} cm` : '—'}
                      {bmi !== null ? ` • ${bmi.toFixed(1)} (${classifyBmi(bmi)})` : ''}
                    </span>
                  </div>

                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      % Gordura
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.bodyFatPercentage !== null ? `${pa.bodyFatPercentage}%` : '—'}
                    </span>
                    {fatDelta && (
                      <span className="ml-1.5 rounded-[2px] bg-mk-alabaster px-1 py-0.5 font-mono text-[10px] font-semibold text-mk-gold-text dark:bg-white/10 dark:text-mk-gold">
                        {fatDelta.label}
                      </span>
                    )}
                  </div>

                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      Massa Muscular
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.muscleMassKg !== null ? `${pa.muscleMassKg} kg` : '—'}
                    </span>
                    {muscleDelta && (
                      <span className="ml-1.5 rounded-[2px] bg-mk-alabaster px-1 py-0.5 font-mono text-[10px] font-semibold text-mk-gold-text dark:bg-white/10 dark:text-mk-gold">
                        {muscleDelta.label}
                      </span>
                    )}
                  </div>

                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      Pressão (PA)
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.bloodPressure ?? '—'}
                    </span>
                  </div>

                  <div className="rounded-[3px] bg-white px-2.5 py-2 dark:bg-mk-charcoal">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
                      FC Repouso
                    </span>
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {pa.restingHeartRate !== null ? `${pa.restingHeartRate} bpm` : '—'}
                    </span>
                  </div>
                </div>

                {pa.perimetry &&
                  BODY_PERIMETRY_FIELDS.some((f) => pa.perimetry?.[f.key] != null) && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {BODY_PERIMETRY_FIELDS.map((field) => {
                        const val = pa.perimetry?.[field.key]
                        if (val == null) return null
                        return (
                          <span
                            key={field.key}
                            className="rounded border border-mk-rule bg-white px-2 py-0.5 font-mono text-[10px] text-mk-ink dark:border-mk-dark-rule dark:bg-mk-charcoal dark:text-mk-ivory"
                          >
                            {field.label}: {val} cm
                          </span>
                        )
                      })}
                    </div>
                  )}

                {pa.professionalNotes && (
                  <p className="mt-2.5 rounded-[3px] bg-white px-3 py-2 text-xs leading-relaxed text-mk-stone dark:bg-mk-charcoal dark:text-mk-stone-dark">
                    <span className="font-semibold text-black dark:text-mk-ivory">Notas: </span>
                    {pa.professionalNotes}
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
