import type { Dispatch, SetStateAction } from 'react'
import { YesNoBooleanField, YesNoDetailField } from '../../components/YesNoField'
import type { PublicRegistrationPayload } from '../../types/anamnesis'
import { INPUT_CLASS, LABEL_CLASS } from './wizardConfig'

interface StepProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
}

export function Step4PhysicalActivity({ form, setForm }: StepProps) {
  return (
    <div className="mt-5 space-y-4">
      <YesNoBooleanField
        label="Você já praticou musculação?"
        value={form.physicalActivityHistory.practicedWeightTraining}
        onChange={(next) =>
          setForm((prev) => ({
            ...prev,
            physicalActivityHistory: {
              ...prev.physicalActivityHistory,
              practicedWeightTraining: next,
              weightTrainingDuration: next
                ? prev.physicalActivityHistory.weightTrainingDuration
                : null,
            },
          }))
        }
      />

      {form.physicalActivityHistory.practicedWeightTraining && (
        <div>
          <label htmlFor="reg-weight-training-duration" className={LABEL_CLASS}>
            Há quanto tempo pratica ou praticou musculação?
          </label>
          <input
            id="reg-weight-training-duration"
            type="text"
            value={form.physicalActivityHistory.weightTrainingDuration ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                physicalActivityHistory: {
                  ...prev.physicalActivityHistory,
                  weightTrainingDuration: e.target.value || null,
                },
              }))
            }
            placeholder="Ex.: 1 ano e meio, 6 meses..."
            className={INPUT_CLASS}
          />
        </div>
      )}

      <YesNoBooleanField
        label="Atualmente pratica alguma atividade física?"
        value={form.physicalActivityHistory.currentlyActive}
        onChange={(next) =>
          setForm((prev) => ({
            ...prev,
            physicalActivityHistory: {
              ...prev.physicalActivityHistory,
              currentlyActive: next,
              currentActivity: next ? prev.physicalActivityHistory.currentActivity : null,
              currentWeeklyFrequency: next
                ? prev.physicalActivityHistory.currentWeeklyFrequency ?? 3
                : null,
              timeInactive: next ? null : prev.physicalActivityHistory.timeInactive,
            },
          }))
        }
      />

      {form.physicalActivityHistory.currentlyActive ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-current-activity" className={LABEL_CLASS}>
              Qual atividade pratica?
            </label>
            <input
              id="reg-current-activity"
              type="text"
              value={form.physicalActivityHistory.currentActivity ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  physicalActivityHistory: {
                    ...prev.physicalActivityHistory,
                    currentActivity: e.target.value || null,
                  },
                }))
              }
              placeholder="Ex.: Caminhada, corrida, pilates..."
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="reg-current-weekly-frequency" className={LABEL_CLASS}>
              Quantas vezes por semana?
            </label>
            <select
              id="reg-current-weekly-frequency"
              value={form.physicalActivityHistory.currentWeeklyFrequency ?? 3}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  physicalActivityHistory: {
                    ...prev.physicalActivityHistory,
                    currentWeeklyFrequency: Number(e.target.value),
                  },
                }))
              }
              className={INPUT_CLASS}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n}x por semana
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="reg-time-inactive" className={LABEL_CLASS}>
            Quanto tempo está sem treinar?
          </label>
          <input
            id="reg-time-inactive"
            type="text"
            value={form.physicalActivityHistory.timeInactive ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                physicalActivityHistory: {
                  ...prev.physicalActivityHistory,
                  timeInactive: e.target.value || null,
                },
              }))
            }
            placeholder="Ex.: 6 meses, 2 anos, nunca treinei..."
            className={INPUT_CLASS}
          />
        </div>
      )}

      <YesNoDetailField
        label="Já teve alguma experiência negativa durante exercícios físicos?"
        value={form.physicalActivityHistory.negativeExperienceDuringExercise}
        onChange={(next) =>
          setForm((prev) => ({
            ...prev,
            physicalActivityHistory: {
              ...prev.physicalActivityHistory,
              negativeExperienceDuringExercise: next,
            },
          }))
        }
        detailPlaceholder="Conte rapidamente o que aconteceu (opcional)"
      />
    </div>
  )
}
