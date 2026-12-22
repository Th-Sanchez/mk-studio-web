import type { DayOfWeekKey } from '../services/scheduleService'

export const RECURRENCE_WEEKS_OPTIONS = [4, 8, 12] as const

export const WEEKDAY_OPTIONS: Array<{
  key: DayOfWeekKey
  shortLabel: string
  fullLabel: string
}> = [
  { key: 'MONDAY', shortLabel: 'Seg', fullLabel: 'Segunda-feira' },
  { key: 'TUESDAY', shortLabel: 'Ter', fullLabel: 'Terça-feira' },
  { key: 'WEDNESDAY', shortLabel: 'Qua', fullLabel: 'Quarta-feira' },
  { key: 'THURSDAY', shortLabel: 'Qui', fullLabel: 'Quinta-feira' },
  { key: 'FRIDAY', shortLabel: 'Sex', fullLabel: 'Sexta-feira' },
  { key: 'SATURDAY', shortLabel: 'Sáb', fullLabel: 'Sábado' },
  { key: 'SUNDAY', shortLabel: 'Dom', fullLabel: 'Domingo' },
]

const JS_DAY_TO_KEY: Record<number, DayOfWeekKey> = {
  0: 'SUNDAY',
  1: 'MONDAY',
  2: 'TUESDAY',
  3: 'WEDNESDAY',
  4: 'THURSDAY',
  5: 'FRIDAY',
  6: 'SATURDAY',
}

function getDayOfWeekKey(isoDate: string): DayOfWeekKey {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [year, month, day] = isoDate.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return JS_DAY_TO_KEY[date.getDay()] ?? 'MONDAY'
  }
  return JS_DAY_TO_KEY[new Date().getDay()] ?? 'MONDAY'
}

export function suggestDaysOfWeek(
  frequency: number | null | undefined,
  fallbackIsoDate: string,
): DayOfWeekKey[] {
  if (!frequency || frequency <= 1) {
    return [getDayOfWeekKey(fallbackIsoDate)]
  }
  if (frequency === 2) return ['TUESDAY', 'THURSDAY']
  if (frequency === 3) return ['MONDAY', 'WEDNESDAY', 'FRIDAY']
  if (frequency === 4) return ['MONDAY', 'TUESDAY', 'THURSDAY', 'FRIDAY']
  if (frequency === 5) {
    return ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']
  }
  if (frequency === 6) {
    return ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
  }
  return [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
  ]
}
