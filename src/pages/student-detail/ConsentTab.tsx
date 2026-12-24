import { FileJson, Loader2, ShieldCheck } from 'lucide-react'
import type { StudentDetail } from '../../types/anamnesis'
import { formatDateTimeBR } from '../../utils/formatters'

type AnamnesisDetail = NonNullable<StudentDetail['latestAnamnesis']>

interface ConsentTabProps {
  anamnesis: AnamnesisDetail
  onExportDataJson: () => void
  exportingDataJson: boolean
  allowExport?: boolean
  communicationsOptIn?: boolean
  onToggleCommunicationsOptIn?: (optIn: boolean) => Promise<void>
  savingOptIn?: boolean
}

export function ConsentTab({
  anamnesis,
  onExportDataJson,
  exportingDataJson,
  allowExport = true,
  communicationsOptIn = true,
  onToggleCommunicationsOptIn,
  savingOptIn = false,
}: ConsentTabProps) {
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

      {allowExport && onToggleCommunicationsOptIn && (
        <div className="border-t border-mk-hairline pt-4 dark:border-white/10">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[4px] bg-mk-alabaster p-4 dark:bg-mk-elevated">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
                Lembretes automáticos (LGPD)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-mk-stone dark:text-mk-stone-dark">
                Autoriza o envio automático de lembretes de sessões (D-1) e vencimentos Pix
                (D-2 / D+3) para este aluno.
              </p>
            </div>
            <input
              type="checkbox"
              checked={communicationsOptIn}
              disabled={savingOptIn}
              onChange={(e) => void onToggleCommunicationsOptIn(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-mk-gold"
            />
          </label>
        </div>
      )}

      {allowExport && (
        <div className="border-t border-mk-hairline pt-4 dark:border-white/10">
          <div className="flex flex-col gap-3 rounded-[4px] bg-mk-alabaster p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-mk-elevated">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
                Direitos do Titular (LGPD — Art. 18)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-mk-stone dark:text-mk-stone-dark">
                Exporte os dados cadastrais, histórico completo de anamneses e registros de
                consentimento em formato estruturado (JSON) para portabilidade ou atendimento ao
                titular.
              </p>
            </div>

            <button
              type="button"
              onClick={onExportDataJson}
              disabled={exportingDataJson}
              aria-label="Exportar dados do titular em JSON"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[4px] border border-mk-hairline bg-white px-4 text-[11px] font-bold uppercase tracking-wider text-black transition hover:border-black disabled:opacity-60 dark:border-white/15 dark:bg-mk-charcoal dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              {exportingDataJson ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-mk-gold-text dark:text-mk-gold" />
              ) : (
                <FileJson className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
              )}
              <span>{exportingDataJson ? 'Exportando...' : 'Exportar Dados (JSON)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
