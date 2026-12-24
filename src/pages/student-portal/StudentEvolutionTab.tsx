import { useMemo } from 'react'
import { Activity } from 'lucide-react'
import type { AnamnesisHistoryItem } from '../../types/anamnesis'
import type { StudentEvolutionResponse } from '../../services/studentPortalService'
import { formatDateBR } from '../../utils/formatters'
import { PhysicalEvolutionSection } from '../student-detail/PhysicalEvolutionSection'

interface StudentEvolutionTabProps {
  data: StudentEvolutionResponse
}

const PERIMETRY_LABELS: Array<{ key: keyof NonNullable<AnamnesisHistoryItem['physicalAssessment']['perimetry']>; label: string }> = [
  { key: 'chestCm', label: 'Tórax' },
  { key: 'waistCm', label: 'Cintura' },
  { key: 'abdomenCm', label: 'Abdômen' },
  { key: 'hipCm', label: 'Quadril' },
  { key: 'rightArmCm', label: 'Braço D' },
  { key: 'leftArmCm', label: 'Braço E' },
  { key: 'rightThighCm', label: 'Coxa D' },
  { key: 'leftThighCm', label: 'Coxa E' },
  { key: 'calfCm', label: 'Panturrilha' },
]

export function StudentEvolutionTab({ data }: StudentEvolutionTabProps) {
  const mappedHistory = useMemo<AnamnesisHistoryItem[]>(
    () =>
      data.assessments.map((a) => ({
        id: a.id,
        primaryGoal: 'HEALTH_AND_QUALITY_OF_LIFE',
        primaryGoalOther: null,
        secondaryGoal: null,
        focusBodyArea: null,
        weeklyAvailability: '',
        intendedWeeklyFrequency: 0,
        physicalAssessment: {
          weightKg: a.weightKg,
          heightCm: a.heightCm,
          bodyFatPercentage: a.bodyFatPercentage,
          muscleMassKg: a.muscleMassKg,
          bloodPressure: a.bloodPressure,
          restingHeartRate: a.restingHeartRate,
          perimetry: a.perimetry ?? undefined,
          professionalNotes: null,
        },
        hasHealthAlerts: false,
        healthAlertsCount: 0,
        healthAlerts: [],
        termsVersion: '',
        signedAt: a.createdAt,
        createdAt: a.createdAt,
        updatedAt: a.createdAt,
      })),
    [data.assessments],
  )

  if (data.assessments.length === 0) {
    return (
      <section className="rounded-2xl border border-mk-rule bg-white p-6 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <Activity className="mx-auto h-6 w-6 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
        <h3 className="mt-3 font-display text-lg font-medium">Nenhuma avaliação física registrada</h3>
        <p className="mt-1 text-xs text-mk-muted dark:text-mk-dark-muted">
          Seus gráficos de peso, IMC e perimetria aparecerão aqui após sua primeira avaliação.
        </p>
      </section>
    )
  }

  const latest = data.assessments[0]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Peso atual</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {latest.weightKg != null ? `${latest.weightKg.toFixed(1)} kg` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">IMC</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {latest.bmi != null ? latest.bmi.toFixed(1) : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">% Gordura</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {latest.bodyFatPercentage != null ? `${latest.bodyFatPercentage.toFixed(1)}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Massa muscular</p>
          <p className="mt-1 font-mono text-lg font-semibold">
            {latest.muscleMassKg != null ? `${latest.muscleMassKg.toFixed(1)} kg` : '—'}
          </p>
        </div>
      </div>

      <PhysicalEvolutionSection history={mappedHistory} />

      {latest.perimetry && (
        <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
              Última perimetria (cm)
            </h4>
            <span className="font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
              {formatDateBR(latest.createdAt)}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {PERIMETRY_LABELS.map(({ key, label }) => {
              const value = latest.perimetry?.[key]
              if (value == null) return null
              return (
                <div
                  key={key}
                  className="rounded-lg bg-mk-surface/70 px-3 py-2 dark:bg-mk-dark-elevated"
                >
                  <p className="text-[10px] text-mk-muted dark:text-mk-dark-muted">{label}</p>
                  <p className="font-mono text-sm font-semibold">{Number(value).toFixed(1)} cm</p>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
