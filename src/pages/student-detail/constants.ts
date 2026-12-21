export type DetailTab =
  | 'assessment'
  | 'training'
  | 'billing'
  | 'medical'
  | 'activity'
  | 'personal'
  | 'consent'

export const INPUT_CLASS =
  'w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

export const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted'

export function classifyBmi(bmi: number): string {
  if (bmi < 18.5) return 'Abaixo do peso'
  if (bmi < 25) return 'Peso normal'
  if (bmi < 30) return 'Sobrepeso'
  return 'Obesidade'
}
