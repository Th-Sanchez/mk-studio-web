import type { Dispatch, SetStateAction } from 'react'
import {
  PRIMARY_GOAL_LABELS,
  type PrimaryGoal,
  type PublicRegistrationPayload,
} from '../../types/anamnesis'
import { INPUT_CLASS, LABEL_CLASS } from './wizardConfig'

interface StepProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
}

export function Step5Goals({ form, setForm }: StepProps) {
  return (
    <div className="mt-5 space-y-5">
      <div>
        <span id="reg-primary-goal-label" className={LABEL_CLASS}>
          Qual é seu principal objetivo? *
        </span>
        <div role="group" aria-labelledby="reg-primary-goal-label" className="grid gap-2.5 sm:grid-cols-2">
          {(Object.keys(PRIMARY_GOAL_LABELS) as PrimaryGoal[]).map((goalKey) => {
            const selected = form.goalsAndExpectations.primaryGoal === goalKey
            return (
              <button
                key={goalKey}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    goalsAndExpectations: {
                      ...prev.goalsAndExpectations,
                      primaryGoal: goalKey,
                      primaryGoalOther:
                        goalKey === 'OTHER' ? prev.goalsAndExpectations.primaryGoalOther : null,
                    },
                  }))
                }
                className={`rounded-[4px] border px-3.5 py-3 text-left text-sm font-medium transition ${
                  selected
                    ? 'border-mk-gold bg-mk-gold font-semibold text-black'
                    : 'border-mk-hairline bg-white text-black hover:border-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold'
                }`}
              >
                {PRIMARY_GOAL_LABELS[goalKey]}
              </button>
            )
          })}
        </div>
      </div>

      {form.goalsAndExpectations.primaryGoal === 'OTHER' && (
        <div>
          <label htmlFor="reg-primary-goal-other" className={LABEL_CLASS}>
            Descreva seu objetivo principal *
          </label>
          <input
            id="reg-primary-goal-other"
            type="text"
            value={form.goalsAndExpectations.primaryGoalOther ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                goalsAndExpectations: {
                  ...prev.goalsAndExpectations,
                  primaryGoalOther: e.target.value || null,
                },
              }))
            }
            placeholder="Ex.: Preparação para prova de corrida"
            className={INPUT_CLASS}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-secondary-goal" className={LABEL_CLASS}>
            Objetivo secundário (opcional)
          </label>
          <input
            id="reg-secondary-goal"
            type="text"
            value={form.goalsAndExpectations.secondaryGoal ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                goalsAndExpectations: {
                  ...prev.goalsAndExpectations,
                  secondaryGoal: e.target.value || null,
                },
              }))
            }
            placeholder="Ex.: Melhorar postura e disposição"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="reg-focus-body-area" className={LABEL_CLASS}>
            Região do corpo com maior atenção (opcional)
          </label>
          <input
            id="reg-focus-body-area"
            type="text"
            value={form.goalsAndExpectations.focusBodyArea ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                goalsAndExpectations: {
                  ...prev.goalsAndExpectations,
                  focusBodyArea: e.target.value || null,
                },
              }))
            }
            placeholder="Ex.: Glúteos, pernas, costas, abdômen..."
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-weekly-availability" className={LABEL_CLASS}>
          Qual é sua disponibilidade semanal para treinar? *
        </label>
        <input
          id="reg-weekly-availability"
          type="text"
          value={form.goalsAndExpectations.weeklyAvailability}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              goalsAndExpectations: {
                ...prev.goalsAndExpectations,
                weeklyAvailability: e.target.value,
              },
            }))
          }
          placeholder="Ex.: Segunda, quarta e sexta às 18h ou manhã cedo"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <span id="reg-intended-frequency-label" className={LABEL_CLASS}>
          Quantas vezes por semana pretende treinar? *
        </span>
        <div role="group" aria-labelledby="reg-intended-frequency-label" className="grid grid-cols-7 gap-2">
          {[1, 2, 3, 4, 5, 6, 7].map((freq) => {
            const selected = form.goalsAndExpectations.intendedWeeklyFrequency === freq
            return (
              <button
                key={freq}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    goalsAndExpectations: {
                      ...prev.goalsAndExpectations,
                      intendedWeeklyFrequency: freq,
                    },
                  }))
                }
                className={`min-h-[44px] rounded-[4px] border text-sm font-bold transition ${
                  selected
                    ? 'border-mk-gold bg-mk-gold text-black'
                    : 'border-mk-hairline bg-white text-black hover:border-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold'
                }`}
              >
                {freq}x
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
