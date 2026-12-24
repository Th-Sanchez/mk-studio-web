import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { ClipboardList, Loader2, Save, Scale } from 'lucide-react'
import {
  BODY_PERIMETRY_FIELDS,
  EMPTY_BODY_PERIMETRY,
  type BodyPerimetry,
  type StudentDetail,
  type UpdateAssessmentPayload,
} from '../../types/anamnesis'
import { formatDateBR, parseOptionalNumber } from '../../utils/formatters'
import { classifyBmi } from './constants'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

interface AssessmentTabProps {
  anamnesis: AnamnesisDetail
  assessmentForm: UpdateAssessmentPayload
  onChange: Dispatch<SetStateAction<UpdateAssessmentPayload>>
  onSubmit: (e: FormEvent) => void
  saving: boolean
  readOnly?: boolean
}

export function AssessmentTab({
  anamnesis,
  assessmentForm,
  onChange,
  onSubmit,
  saving,
  readOnly = false,
}: AssessmentTabProps) {
  const bmiValue =
    assessmentForm.weightKg && assessmentForm.heightCm && assessmentForm.heightCm > 0
      ? assessmentForm.weightKg / Math.pow(assessmentForm.heightCm / 100, 2)
      : null
  const notesLength = assessmentForm.professionalNotes?.length ?? 0

  return (
    <section className="space-y-5 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-mk-gold-text dark:text-mk-gold">
            Módulo de Performance
          </span>
          <span className="font-mono text-[10px] text-mk-stone dark:text-mk-stone-dark">
            {formatDateBR(anamnesis.updatedAt)}
          </span>
        </div>
        <h3 className="font-serif text-lg font-semibold tracking-tight text-black dark:text-mk-ivory">
          6. Informações Físicas e Avaliação
        </h3>
        <p className="text-xs leading-relaxed text-mk-stone dark:text-mk-stone-dark">
          Métricas antropométricas e notas clínicas do treinador responsável.
        </p>
      </div>

      {bmiValue !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] bg-mk-alabaster p-3.5 dark:bg-mk-elevated">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] bg-white text-mk-gold-text shadow-2xs dark:bg-mk-charcoal dark:text-mk-gold">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-mk-stone dark:text-mk-stone-dark">
                Diagnóstico Corporal
              </span>
              <span className="text-sm font-bold text-black dark:text-mk-ivory">
                IMC estimado:{' '}
                <span className="font-serif text-base text-mk-gold-text dark:text-mk-gold">
                  {bmiValue.toFixed(1)}
                </span>
              </span>
            </div>
          </div>
          <span className="inline-block rounded-[3px] bg-white px-2.5 py-1 text-[10px] font-semibold tracking-wide text-black shadow-2xs dark:bg-mk-charcoal dark:text-mk-ivory">
            {classifyBmi(bmiValue)}
          </span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <fieldset disabled={readOnly} className="m-0 space-y-4 border-0 p-0">
          <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="weightKg"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                Peso Atual
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                KG
              </span>
            </div>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              inputMode="decimal"
              value={assessmentForm.weightKg ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  weightKg: parseOptionalNumber(e.target.value),
                }))
              }
              placeholder="—"
              className="w-full bg-transparent font-serif text-lg font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>

          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="heightCm"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                Altura
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                CM
              </span>
            </div>
            <input
              id="heightCm"
              type="number"
              step="0.5"
              inputMode="decimal"
              value={assessmentForm.heightCm ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  heightCm: parseOptionalNumber(e.target.value),
                }))
              }
              placeholder="—"
              className="w-full bg-transparent font-serif text-lg font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>

          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="bodyFatPercentage"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                % Gordura
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                %
              </span>
            </div>
            <input
              id="bodyFatPercentage"
              type="number"
              step="0.1"
              inputMode="decimal"
              value={assessmentForm.bodyFatPercentage ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  bodyFatPercentage: parseOptionalNumber(e.target.value),
                }))
              }
              placeholder="—"
              className="w-full bg-transparent font-serif text-lg font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>

          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="muscleMassKg"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                Massa Musc.
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                KG
              </span>
            </div>
            <input
              id="muscleMassKg"
              type="number"
              step="0.1"
              inputMode="decimal"
              value={assessmentForm.muscleMassKg ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  muscleMassKg: parseOptionalNumber(e.target.value),
                }))
              }
              placeholder="—"
              className="w-full bg-transparent font-serif text-lg font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>

          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="bloodPressure"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                Pressão (PA)
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                MMHG
              </span>
            </div>
            <input
              id="bloodPressure"
              type="text"
              value={assessmentForm.bloodPressure ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  bloodPressure: e.target.value || null,
                }))
              }
              placeholder="120/80"
              className="w-full bg-transparent font-serif text-base font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>

          <div className="rounded-[4px] bg-mk-alabaster/70 p-2.5 transition-all focus-within:bg-white focus-within:ring-1 focus-within:ring-mk-gold dark:bg-mk-elevated dark:focus-within:bg-mk-charcoal">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="restingHeartRate"
                className="text-[9px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark"
              >
                FC Repouso
              </label>
              <span className="text-[10px] font-semibold text-mk-gold-text dark:text-mk-gold">
                BPM
              </span>
            </div>
            <input
              id="restingHeartRate"
              type="number"
              inputMode="numeric"
              value={assessmentForm.restingHeartRate ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  restingHeartRate: parseOptionalNumber(e.target.value),
                }))
              }
              placeholder="—"
              className="w-full bg-transparent font-serif text-base font-semibold tracking-wide text-black focus:outline-none dark:text-mk-ivory"
            />
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="professionalNotes"
              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-mk-stone dark:text-mk-stone-dark"
            >
              <ClipboardList className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
              Observações do Profissional Responsável
            </label>
            <span className="font-mono text-[9px] text-mk-stone dark:text-mk-stone-dark">
              {notesLength}/5000
            </span>
          </div>

          <textarea
            id="professionalNotes"
            rows={4}
            maxLength={5000}
            value={assessmentForm.professionalNotes ?? ''}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                professionalNotes: e.target.value || null,
              }))
            }
            placeholder="Anote restrições de exercícios, postura, preferências de horário ou plano inicial..."
            className="w-full resize-y rounded-[4px] bg-mk-alabaster/70 p-3 text-xs leading-relaxed text-black transition-all placeholder:text-mk-stone/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-mk-gold dark:bg-mk-elevated dark:text-mk-ivory dark:placeholder:text-mk-stone-dark/60 dark:focus:bg-mk-charcoal"
          />
          </div>

          <div className="space-y-2.5 rounded-lg border border-mk-rule bg-mk-surface/40 p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-mk-stone dark:text-mk-stone-dark">
                Perimetria Corporal (cm)
              </span>
              <span className="text-[10px] text-mk-muted dark:text-mk-dark-muted">Opcional</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {BODY_PERIMETRY_FIELDS.map((field) => {
                const currentValue = assessmentForm.perimetry?.[field.key] ?? null
                return (
                  <div
                    key={field.key}
                    className="rounded border border-mk-rule bg-white px-2.5 py-1.5 focus-within:border-mk-gold dark:border-mk-dark-rule dark:bg-mk-dark-surface"
                  >
                    <label
                      htmlFor={`perimetry-${field.key}`}
                      className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted"
                    >
                      {field.label}
                    </label>
                    <input
                      id={`perimetry-${field.key}`}
                      type="number"
                      step="0.1"
                      min="10"
                      max="250"
                      inputMode="decimal"
                      placeholder="—"
                      value={currentValue ?? ''}
                      onChange={(e) => {
                        const val = parseOptionalNumber(e.target.value)
                        onChange((prev) => {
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
                      className="w-full bg-transparent font-mono text-sm font-medium text-mk-ink focus:outline-none dark:text-mk-ivory"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        </fieldset>

        {!readOnly && (
          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-mk-ink text-sm font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{saving ? 'Salvando...' : 'Salvar Avaliação'}</span>
            </button>
          </div>
        )}
      </form>
    </section>
  )
}
