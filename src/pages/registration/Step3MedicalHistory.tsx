import type { Dispatch, SetStateAction } from 'react'
import { YesNoBooleanField, YesNoDetailField } from '../../components/YesNoField'
import {
  SLEEP_QUALITY_LABELS,
  STRESS_LEVEL_LABELS,
  type PublicRegistrationPayload,
  type SleepQuality,
  type StressLevel,
} from '../../types/anamnesis'
import { INPUT_CLASS, LABEL_CLASS } from './wizardConfig'

interface StepProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
}

const CURRENT_CONDITION_FIELDS = [
  ['diagnosedDisease', 'Você possui alguma doença diagnosticada?'],
  ['heartProblem', 'Você possui algum problema cardíaco?'],
  ['bloodPressureIssue', 'Você possui pressão arterial alta ou baixa?'],
  ['diabetes', 'Você possui diabetes?'],
  ['respiratoryProblem', 'Você possui problemas respiratórios?'],
  ['jointProblem', 'Você possui problemas articulares?'],
  ['spineProblem', 'Você possui problemas na coluna?'],
  ['frequentPain', 'Você sente dores frequentes?'],
  ['dizzinessOrFainting', 'Você sente tontura ou desmaios?'],
  ['shortnessOfBreathDuringExercise', 'Você sente falta de ar durante atividades físicas?'],
  ['otherHealthCondition', 'Você possui alguma outra condição de saúde?'],
] as const

const INJURY_FIELDS = [
  ['fracture', 'Você já sofreu alguma fratura?'],
  ['dislocation', 'Você já teve alguma luxação?'],
  ['muscleInjury', 'Você já sofreu alguma lesão muscular?'],
  ['ligamentInjury', 'Você já teve alguma lesão ligamentar?'],
  ['movementLimitation', 'Você possui alguma limitação de movimento?'],
  ['painDuringSpecificMovements', 'Sente dores durante movimentos específicos?'],
  ['surgeryOrMedicalProcedure', 'Já realizou alguma cirurgia ou procedimento médico?'],
  [
    'stoppedExerciseForHealthReason',
    'Já precisou interromper atividades físicas por problemas de saúde?',
  ],
  ['medicalRestrictionForExercise', 'Possui alguma restrição médica para exercícios físicos?'],
] as const

export function Step3MedicalHistory({ form, setForm }: StepProps) {
  return (
    <div className="mt-5 space-y-6">
      <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
        Responda com sinceridade — essas informações garantem sua segurança durante os treinos.
        Quando marcar <strong className="text-black dark:text-mk-ivory">Sim</strong>, você pode
        detalhar rapidamente.
      </p>

      <section className="space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
          Condições atuais
        </h3>
        {CURRENT_CONDITION_FIELDS.map(([field, label]) => (
          <YesNoDetailField
            key={field}
            label={label}
            value={form.medicalHistory.currentConditions[field]}
            onChange={(next) =>
              setForm((prev) => ({
                ...prev,
                medicalHistory: {
                  ...prev.medicalHistory,
                  currentConditions: {
                    ...prev.medicalHistory.currentConditions,
                    [field]: next,
                  },
                },
              }))
            }
          />
        ))}
      </section>

      <section className="space-y-2.5 border-t border-mk-hairline pt-5 dark:border-white/10">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
          Histórico familiar
        </h3>
        <YesNoBooleanField
          label="Você possui familiares próximos com histórico de doenças cardíacas?"
          value={form.medicalHistory.familyHistory.heartDisease}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                familyHistory: { ...prev.medicalHistory.familyHistory, heartDisease: next },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Histórico familiar de diabetes?"
          value={form.medicalHistory.familyHistory.diabetes}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                familyHistory: { ...prev.medicalHistory.familyHistory, diabetes: next },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Histórico familiar de hipertensão?"
          value={form.medicalHistory.familyHistory.hypertension}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                familyHistory: { ...prev.medicalHistory.familyHistory, hypertension: next },
              },
            }))
          }
        />
        <YesNoDetailField
          label="Histórico familiar de doenças hereditárias?"
          value={form.medicalHistory.familyHistory.hereditaryDiseases}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                familyHistory: {
                  ...prev.medicalHistory.familyHistory,
                  hereditaryDiseases: next,
                },
              },
            }))
          }
        />
        <div>
          <label htmlFor="reg-family-other-history" className={LABEL_CLASS}>
            Outro histórico familiar relevante (opcional)
          </label>
          <input
            id="reg-family-other-history"
            type="text"
            value={form.medicalHistory.familyHistory.otherRelevantHistory ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                medicalHistory: {
                  ...prev.medicalHistory,
                  familyHistory: {
                    ...prev.medicalHistory.familyHistory,
                    otherRelevantHistory: e.target.value || null,
                  },
                },
              }))
            }
            placeholder="Se houver, informe aqui"
            className={INPUT_CLASS}
          />
        </div>
      </section>

      <section className="space-y-3 border-t border-mk-hairline pt-5 dark:border-white/10">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
          Hábitos de vida
        </h3>
        <YesNoBooleanField
          label="Você fuma?"
          value={form.medicalHistory.lifestyleHabits.smokes}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                lifestyleHabits: { ...prev.medicalHistory.lifestyleHabits, smokes: next },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Você já fumou?"
          value={form.medicalHistory.lifestyleHabits.usedToSmoke}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                lifestyleHabits: {
                  ...prev.medicalHistory.lifestyleHabits,
                  usedToSmoke: next,
                },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Você consome bebidas alcoólicas frequentemente?"
          value={form.medicalHistory.lifestyleHabits.frequentAlcoholConsumption}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                lifestyleHabits: {
                  ...prev.medicalHistory.lifestyleHabits,
                  frequentAlcoholConsumption: next,
                },
              },
            }))
          }
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="reg-sleep-quality" className={LABEL_CLASS}>
              Qualidade de sono *
            </label>
            <select
              id="reg-sleep-quality"
              value={form.medicalHistory.lifestyleHabits.sleepQuality}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  medicalHistory: {
                    ...prev.medicalHistory,
                    lifestyleHabits: {
                      ...prev.medicalHistory.lifestyleHabits,
                      sleepQuality: e.target.value as SleepQuality,
                    },
                  },
                }))
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(SLEEP_QUALITY_LABELS) as SleepQuality[]).map((key) => (
                <option key={key} value={key}>
                  {SLEEP_QUALITY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reg-sleep-hours" className={LABEL_CLASS}>
              Horas de sono / noite *
            </label>
            <input
              id="reg-sleep-hours"
              type="number"
              step="0.5"
              min={0}
              max={24}
              value={form.medicalHistory.lifestyleHabits.sleepHoursPerNight}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  medicalHistory: {
                    ...prev.medicalHistory,
                    lifestyleHabits: {
                      ...prev.medicalHistory.lifestyleHabits,
                      sleepHoursPerNight: Number(e.target.value),
                    },
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="reg-stress-level" className={LABEL_CLASS}>
              Nível de estresse *
            </label>
            <select
              id="reg-stress-level"
              value={form.medicalHistory.lifestyleHabits.stressLevel}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  medicalHistory: {
                    ...prev.medicalHistory,
                    lifestyleHabits: {
                      ...prev.medicalHistory.lifestyleHabits,
                      stressLevel: e.target.value as StressLevel,
                    },
                  },
                }))
              }
              className={INPUT_CLASS}
            >
              {(Object.keys(STRESS_LEVEL_LABELS) as StressLevel[]).map((key) => (
                <option key={key} value={key}>
                  {STRESS_LEVEL_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-mk-hairline pt-5 dark:border-white/10">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
          Histórico de lesões
        </h3>
        {INJURY_FIELDS.map(([field, label]) => (
          <YesNoDetailField
            key={field}
            label={label}
            value={form.medicalHistory.injuryHistory[field]}
            onChange={(next) =>
              setForm((prev) => ({
                ...prev,
                medicalHistory: {
                  ...prev.medicalHistory,
                  injuryHistory: {
                    ...prev.medicalHistory.injuryHistory,
                    [field]: next,
                  },
                },
              }))
            }
          />
        ))}
      </section>

      <section className="space-y-2.5 border-t border-mk-hairline pt-5 dark:border-white/10">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
          Medicamentos e acompanhamento
        </h3>
        <YesNoBooleanField
          label="Você utiliza algum medicamento atualmente?"
          highlightYes
          value={form.medicalHistory.medicationsAndCare.usesMedication}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                medicationsAndCare: {
                  ...prev.medicalHistory.medicationsAndCare,
                  usesMedication: next,
                  medicationsList: next
                    ? prev.medicalHistory.medicationsAndCare.medicationsList
                    : null,
                },
              },
            }))
          }
        />

        {form.medicalHistory.medicationsAndCare.usesMedication && (
          <div>
            <label htmlFor="reg-medications-list" className={LABEL_CLASS}>
              Quais medicamentos utiliza?
            </label>
            <input
              id="reg-medications-list"
              type="text"
              value={form.medicalHistory.medicationsAndCare.medicationsList ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  medicalHistory: {
                    ...prev.medicalHistory,
                    medicationsAndCare: {
                      ...prev.medicalHistory.medicationsAndCare,
                      medicationsList: e.target.value || null,
                    },
                  },
                }))
              }
              placeholder="Ex.: Losartana, Levotiroxina..."
              className="w-full rounded-[4px] border border-mk-gold/60 bg-[#FFFDF7] px-3.5 py-2.5 text-sm text-black focus:border-mk-gold focus:bg-white focus:outline-none dark:border-mk-gold/50 dark:bg-mk-elevated dark:text-mk-ivory"
            />
          </div>
        )}

        <YesNoBooleanField
          label="Faz acompanhamento médico regularmente?"
          value={form.medicalHistory.medicationsAndCare.regularMedicalFollowUp}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                medicationsAndCare: {
                  ...prev.medicalHistory.medicationsAndCare,
                  regularMedicalFollowUp: next,
                },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Faz acompanhamento com fisioterapeuta?"
          value={form.medicalHistory.medicationsAndCare.physiotherapyFollowUp}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                medicationsAndCare: {
                  ...prev.medicalHistory.medicationsAndCare,
                  physiotherapyFollowUp: next,
                },
              },
            }))
          }
        />
        <YesNoDetailField
          label="Possui alguma recomendação ou restrição médica?"
          value={form.medicalHistory.medicationsAndCare.medicalRecommendationOrRestriction}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                medicationsAndCare: {
                  ...prev.medicalHistory.medicationsAndCare,
                  medicalRecommendationOrRestriction: next,
                },
              },
            }))
          }
        />
        <YesNoBooleanField
          label="Possui exames recentes relacionados à saúde?"
          value={form.medicalHistory.medicationsAndCare.hasRecentHealthExams}
          onChange={(next) =>
            setForm((prev) => ({
              ...prev,
              medicalHistory: {
                ...prev.medicalHistory,
                medicationsAndCare: {
                  ...prev.medicalHistory.medicationsAndCare,
                  hasRecentHealthExams: next,
                },
              },
            }))
          }
        />
      </section>
    </div>
  )
}
