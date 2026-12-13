export type DetailTab = 'assessment' | 'training' | 'medical' | 'activity' | 'personal' | 'consent'

export const INPUT_CLASS =
  'w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-black focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

export const LABEL_CLASS =
  'mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-mk-stone dark:text-mk-stone-dark'

export function classifyBmi(bmi: number): string {
  if (bmi < 18.5) return 'Abaixo do peso'
  if (bmi < 25) return 'Peso normal'
  if (bmi < 30) return 'Sobrepeso'
  return 'Obesidade'
}
