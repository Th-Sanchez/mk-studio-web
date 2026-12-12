import {
  SLEEP_QUALITY_LABELS,
  STRESS_LEVEL_LABELS,
  type StudentDetail,
} from '../../types/anamnesis'
import { AnswerRow, BoolRow } from './DetailRows'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

export function MedicalTab({ anamnesis }: { anamnesis: AnamnesisDetail }) {
  const { currentConditions, injuryHistory, medicationsAndCare, familyHistory, lifestyleHabits } =
    anamnesis.medicalHistory

  return (
    <div className="space-y-5 rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <section className="space-y-2">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          Condições atuais
        </h3>
        <AnswerRow label="Doença diagnosticada" item={currentConditions.diagnosedDisease} />
        <AnswerRow label="Problema cardíaco" item={currentConditions.heartProblem} />
        <AnswerRow
          label="Pressão arterial alta ou baixa"
          item={currentConditions.bloodPressureIssue}
        />
        <AnswerRow label="Diabetes" item={currentConditions.diabetes} />
        <AnswerRow label="Problemas respiratórios" item={currentConditions.respiratoryProblem} />
        <AnswerRow label="Problemas articulares" item={currentConditions.jointProblem} />
        <AnswerRow label="Problemas na coluna" item={currentConditions.spineProblem} />
        <AnswerRow label="Dores frequentes" item={currentConditions.frequentPain} />
        <AnswerRow label="Tontura ou desmaios" item={currentConditions.dizzinessOrFainting} />
        <AnswerRow
          label="Falta de ar durante atividades físicas"
          item={currentConditions.shortnessOfBreathDuringExercise}
        />
        <AnswerRow label="Outra condição de saúde" item={currentConditions.otherHealthCondition} />
      </section>

      <section className="space-y-2 border-t border-mk-hairline pt-4 dark:border-white/10">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          Histórico de lesões
        </h3>
        <AnswerRow label="Fratura" item={injuryHistory.fracture} />
        <AnswerRow label="Luxação" item={injuryHistory.dislocation} />
        <AnswerRow label="Lesão muscular" item={injuryHistory.muscleInjury} />
        <AnswerRow label="Lesão ligamentar" item={injuryHistory.ligamentInjury} />
        <AnswerRow label="Limitação de movimento" item={injuryHistory.movementLimitation} />
        <AnswerRow
          label="Dores durante movimentos específicos"
          item={injuryHistory.painDuringSpecificMovements}
        />
        <AnswerRow
          label="Cirurgia ou procedimento médico"
          item={injuryHistory.surgeryOrMedicalProcedure}
        />
        <AnswerRow
          label="Já interrompeu atividades físicas por saúde"
          item={injuryHistory.stoppedExerciseForHealthReason}
        />
        <AnswerRow
          label="Restrição médica para exercícios físicos"
          item={injuryHistory.medicalRestrictionForExercise}
        />
      </section>

      <section className="space-y-2 border-t border-mk-hairline pt-4 dark:border-white/10">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          Medicamentos e acompanhamento
        </h3>
        <BoolRow label="Utiliza medicamento atualmente" value={medicationsAndCare.usesMedication} />
        {medicationsAndCare.medicationsList && (
          <div className="rounded-[4px] border border-amber-300 bg-[#FFFDF5] p-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100">
            <strong>Medicamentos:</strong> {medicationsAndCare.medicationsList}
          </div>
        )}
        <BoolRow
          label="Acompanhamento médico regular"
          value={medicationsAndCare.regularMedicalFollowUp}
        />
        <BoolRow
          label="Acompanhamento com fisioterapeuta"
          value={medicationsAndCare.physiotherapyFollowUp}
        />
        <AnswerRow
          label="Recomendação ou restrição médica"
          item={medicationsAndCare.medicalRecommendationOrRestriction}
        />
        <BoolRow label="Possui exames recentes" value={medicationsAndCare.hasRecentHealthExams} />
      </section>

      <section className="space-y-2 border-t border-mk-hairline pt-4 dark:border-white/10">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          Histórico familiar &amp; Hábitos de vida
        </h3>
        <BoolRow label="Histórico familiar — Doenças cardíacas" value={familyHistory.heartDisease} />
        <BoolRow label="Histórico familiar — Diabetes" value={familyHistory.diabetes} />
        <BoolRow label="Histórico familiar — Hipertensão" value={familyHistory.hypertension} />
        <AnswerRow
          label="Histórico familiar — Doenças hereditárias"
          item={familyHistory.hereditaryDiseases}
        />
        {familyHistory.otherRelevantHistory && (
          <div className="rounded-[4px] border border-mk-hairline p-3 text-sm text-black dark:border-white/10 dark:text-mk-ivory">
            <strong>Outro histórico familiar:</strong> {familyHistory.otherRelevantHistory}
          </div>
        )}
        <div className="grid gap-2 pt-2 sm:grid-cols-3">
          <div className="rounded-[4px] bg-mk-alabaster p-3 text-xs dark:bg-mk-elevated">
            <p className="text-mk-stone dark:text-mk-stone-dark">Qualidade do sono</p>
            <p className="mt-0.5 text-sm font-bold text-black dark:text-mk-ivory">
              {SLEEP_QUALITY_LABELS[lifestyleHabits.sleepQuality]} (
              {lifestyleHabits.sleepHoursPerNight}h/noite)
            </p>
          </div>
          <div className="rounded-[4px] bg-mk-alabaster p-3 text-xs dark:bg-mk-elevated">
            <p className="text-mk-stone dark:text-mk-stone-dark">Nível de estresse</p>
            <p className="mt-0.5 text-sm font-bold text-black dark:text-mk-ivory">
              {STRESS_LEVEL_LABELS[lifestyleHabits.stressLevel]}
            </p>
          </div>
          <div className="rounded-[4px] bg-mk-alabaster p-3 text-xs dark:bg-mk-elevated">
            <p className="text-mk-stone dark:text-mk-stone-dark">Tabagismo / Álcool</p>
            <p className="mt-0.5 text-sm font-bold text-black dark:text-mk-ivory">
              Fuma: {lifestyleHabits.smokes ? 'Sim' : 'Não'} • Álcool freq.:{' '}
              {lifestyleHabits.frequentAlcoholConsumption ? 'Sim' : 'Não'}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
