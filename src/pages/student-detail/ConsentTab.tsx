import { ShieldCheck } from 'lucide-react'
import type { StudentDetail } from '../../types/anamnesis'
import { formatDateTimeBR } from '../../utils/formatters'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

export function ConsentTab({ anamnesis }: { anamnesis: AnamnesisDetail }) {
  return (
    <div className="space-y-4 rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <div className="flex items-center gap-2 border-b border-mk-hairline pb-4 dark:border-white/10">
        <ShieldCheck className="h-5 w-5 text-mk-gold-text dark:text-mk-gold" />
        <h3 className="font-serif text-lg font-semibold text-black dark:text-mk-ivory">
          Termo de Responsabilidade, LGPD e Assinatura
        </h3>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-[4px] bg-mk-alabaster p-3 dark:bg-mk-elevated">
          <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Assinante</p>
          <p className="font-bold text-black dark:text-mk-ivory">
            {anamnesis.consent.signerName}
          </p>
        </div>
        <div className="rounded-[4px] bg-mk-alabaster p-3 dark:bg-mk-elevated">
          <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Data e hora do aceite</p>
          <p className="font-bold text-black dark:text-mk-ivory">
            {formatDateTimeBR(anamnesis.consent.signedAt)} (Versão {anamnesis.consent.termsVersion})
          </p>
        </div>
      </div>

      <div className="space-y-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
        <p className="rounded-[4px] border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-800/60 dark:bg-emerald-950/40">
          ✓ Termo de Responsabilidade MK STUDIO aceito.
        </p>
        <p className="rounded-[4px] border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-800/60 dark:bg-emerald-950/40">
          ✓ Consentimento LGPD para dados pessoais e dados de saúde autorizado.
        </p>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-mk-stone dark:text-mk-stone-dark">
          Assinatura capturada
        </p>
        <div className="overflow-hidden rounded-[4px] border border-mk-gold/50 bg-[#FAF7F0] p-3">
          <img
            src={anamnesis.consent.signatureImage}
            alt={`Assinatura de ${anamnesis.consent.signerName}`}
            className="max-h-44 w-auto object-contain"
          />
        </div>
      </div>
    </div>
  )
}
