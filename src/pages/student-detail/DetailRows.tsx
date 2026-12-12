import type { YesNoDetail } from '../../types/anamnesis'

export function AnswerRow({ label, item }: { label: string; item: YesNoDetail }) {
  return (
    <div
      className={`rounded-[4px] border p-3 text-sm ${
        item.answer
          ? 'border-amber-300 bg-[#FFFDF5] text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100'
          : 'border-mk-hairline bg-white text-black dark:border-white/10 dark:bg-mk-elevated dark:text-mk-ivory'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span
          className={`shrink-0 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            item.answer
              ? 'bg-mk-gold text-black'
              : 'bg-mk-alabaster text-mk-stone dark:bg-white/10 dark:text-mk-stone-dark'
          }`}
        >
          {item.answer ? 'Sim' : 'Não'}
        </span>
      </div>
      {item.answer && item.details && (
        <p className="mt-1.5 text-xs font-medium text-amber-900 dark:text-amber-200">
          Detalhe: {item.details}
        </p>
      )}
    </div>
  )
}

export function BoolRow({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[4px] border border-mk-hairline bg-white p-3 text-sm text-black dark:border-white/10 dark:bg-mk-elevated dark:text-mk-ivory">
      <span>{label}</span>
      <span
        className={`shrink-0 rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
          value
            ? 'bg-black text-white dark:bg-mk-gold dark:text-black'
            : 'bg-mk-alabaster text-mk-stone dark:bg-white/10 dark:text-mk-stone-dark'
        }`}
      >
        {value ? 'Sim' : 'Não'}
      </span>
    </div>
  )
}
