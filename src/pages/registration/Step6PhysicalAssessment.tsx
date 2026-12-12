import type { Dispatch, SetStateAction } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { PublicRegistrationPayload } from '../../types/anamnesis'
import { parseOptionalNumber } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './wizardConfig'

interface Step6PhysicalAssessmentProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
  showOptionalMetrics: boolean
  onToggleOptionalMetrics: () => void
}

export function Step6PhysicalAssessment({
  form,
  setForm,
  showOptionalMetrics,
  onToggleOptionalMetrics,
}: Step6PhysicalAssessmentProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
        Preencha o que você souber — caso não saiba alguma medida, o personal completa com você na
        avaliação presencial.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-weight-kg" className={LABEL_CLASS}>
            Peso atual (kg)
          </label>
          <input
            id="reg-weight-kg"
            type="number"
            step="0.1"
            inputMode="decimal"
            value={form.physicalAssessment.weightKg ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                physicalAssessment: {
                  ...prev.physicalAssessment,
                  weightKg: parseOptionalNumber(e.target.value),
                },
              }))
            }
            placeholder="Ex.: 72.5"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="reg-height-cm" className={LABEL_CLASS}>
            Altura (cm)
          </label>
          <input
            id="reg-height-cm"
            type="number"
            step="0.5"
            inputMode="decimal"
            value={form.physicalAssessment.heightCm ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                physicalAssessment: {
                  ...prev.physicalAssessment,
                  heightCm: parseOptionalNumber(e.target.value),
                },
              }))
            }
            placeholder="Ex.: 175"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="rounded-[4px] border border-mk-hairline bg-mk-alabaster p-3.5 dark:border-white/12 dark:bg-mk-elevated">
        <button
          type="button"
          aria-expanded={showOptionalMetrics}
          aria-controls="reg-optional-metrics-panel"
          onClick={onToggleOptionalMetrics}
          className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory"
        >
          <span>Medidas complementares (opcionais)</span>
          {showOptionalMetrics ? (
            <ChevronUp className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
          )}
        </button>

        {showOptionalMetrics && (
          <div id="reg-optional-metrics-panel" className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-body-fat" className={LABEL_CLASS}>
                Percentual de gordura (%)
              </label>
              <input
                id="reg-body-fat"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.physicalAssessment.bodyFatPercentage ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    physicalAssessment: {
                      ...prev.physicalAssessment,
                      bodyFatPercentage: parseOptionalNumber(e.target.value),
                    },
                  }))
                }
                placeholder="Ex.: 18.5"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reg-muscle-mass" className={LABEL_CLASS}>
                Massa muscular (kg)
              </label>
              <input
                id="reg-muscle-mass"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.physicalAssessment.muscleMassKg ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    physicalAssessment: {
                      ...prev.physicalAssessment,
                      muscleMassKg: parseOptionalNumber(e.target.value),
                    },
                  }))
                }
                placeholder="Ex.: 35.0"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reg-blood-pressure" className={LABEL_CLASS}>
                Pressão arterial
              </label>
              <input
                id="reg-blood-pressure"
                type="text"
                value={form.physicalAssessment.bloodPressure ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    physicalAssessment: {
                      ...prev.physicalAssessment,
                      bloodPressure: e.target.value || null,
                    },
                  }))
                }
                placeholder="Ex.: 120/80"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="reg-resting-heart-rate" className={LABEL_CLASS}>
                FC em repouso (bpm)
              </label>
              <input
                id="reg-resting-heart-rate"
                type="number"
                inputMode="numeric"
                value={form.physicalAssessment.restingHeartRate ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    physicalAssessment: {
                      ...prev.physicalAssessment,
                      restingHeartRate: parseOptionalNumber(e.target.value),
                    },
                  }))
                }
                placeholder="Ex.: 68"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
