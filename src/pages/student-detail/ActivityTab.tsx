import { PRIMARY_GOAL_LABELS, type StudentDetail } from '../../types/anamnesis'
import { AnswerRow, BoolRow } from './DetailRows'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

export function ActivityTab({ anamnesis }: { anamnesis: AnamnesisDetail }) {
  const { physicalActivityHistory } = anamnesis

  return (
    <div className="space-y-5 rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <section className="space-y-2.5">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          4. Histórico de atividade física
        </h3>
        <BoolRow
          label="Já praticou musculação?"
          value={physicalActivityHistory.practicedWeightTraining}
        />
        {physicalActivityHistory.weightTrainingDuration && (
          <p className="text-sm text-black dark:text-mk-ivory">
            <strong>Tempo de prática:</strong> {physicalActivityHistory.weightTrainingDuration}
          </p>
        )}
        <BoolRow
          label="Atualmente pratica atividade física?"
          value={physicalActivityHistory.currentlyActive}
        />
        {physicalActivityHistory.currentlyActive ? (
          <p className="text-sm text-black dark:text-mk-ivory">
            <strong>Atividade atual:</strong> {physicalActivityHistory.currentActivity || '—'} (
            {physicalActivityHistory.currentWeeklyFrequency ?? '—'}x/semana)
          </p>
        ) : (
          <p className="text-sm text-black dark:text-mk-ivory">
            <strong>Tempo sem treinar:</strong>{' '}
            {physicalActivityHistory.timeInactive || 'Não informado'}
          </p>
        )}
        <AnswerRow
          label="Experiência negativa durante exercícios"
          item={physicalActivityHistory.negativeExperienceDuringExercise}
        />
      </section>

      <section className="space-y-2.5 border-t border-mk-hairline pt-4 dark:border-white/10">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          5. Objetivos e expectativas
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[4px] bg-mk-alabaster p-3.5 text-sm dark:bg-mk-elevated">
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Objetivo principal</p>
            <p className="mt-0.5 font-bold text-black dark:text-mk-ivory">
              {anamnesis.primaryGoal === 'OTHER' && anamnesis.primaryGoalOther
                ? anamnesis.primaryGoalOther
                : PRIMARY_GOAL_LABELS[anamnesis.primaryGoal]}
            </p>
          </div>
          <div className="rounded-[4px] bg-mk-alabaster p-3.5 text-sm dark:bg-mk-elevated">
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Objetivo secundário</p>
            <p className="mt-0.5 font-semibold text-black dark:text-mk-ivory">
              {anamnesis.secondaryGoal || '—'}
            </p>
          </div>
          <div className="rounded-[4px] bg-mk-alabaster p-3.5 text-sm dark:bg-mk-elevated">
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
              Região de maior atenção
            </p>
            <p className="mt-0.5 font-semibold text-black dark:text-mk-ivory">
              {anamnesis.focusBodyArea || '—'}
            </p>
          </div>
          <div className="rounded-[4px] bg-mk-alabaster p-3.5 text-sm dark:bg-mk-elevated">
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Frequência pretendida</p>
            <p className="mt-0.5 font-bold text-black dark:text-mk-ivory">
              {anamnesis.intendedWeeklyFrequency}x por semana
            </p>
          </div>
        </div>
        <div className="rounded-[4px] bg-mk-alabaster p-3.5 text-sm dark:bg-mk-elevated">
          <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Disponibilidade semanal</p>
          <p className="mt-0.5 font-semibold text-black dark:text-mk-ivory">
            {anamnesis.weeklyAvailability}
          </p>
        </div>
      </section>
    </div>
  )
}
