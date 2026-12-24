import { useState } from 'react'
import { Check, Copy, Loader2, QrCode, RefreshCw, X } from 'lucide-react'
import { formatCurrencyBRL } from '../services/billingService'

interface PixChargeModalProps {
  title: string
  subtitle?: string
  amountCents: number
  pixCopyPaste: string | null | undefined
  pixQrCodeDataUrl: string | null | undefined
  onRenew?: () => Promise<void>
  renewing?: boolean
  onClose: () => void
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback silencioso
  }
  return false
}

export function PixChargeModal({
  title,
  subtitle,
  amountCents,
  pixCopyPaste,
  pixQrCodeDataUrl,
  onRenew,
  renewing = false,
  onClose,
}: PixChargeModalProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    if (!pixCopyPaste) return
    await copyToClipboard(pixCopyPaste)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cobrança Pix"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-mk-rule bg-white p-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
              Pagamento via Pix
            </p>
            <h3 className="mt-1 font-display text-lg font-medium text-mk-ink dark:text-mk-ivory">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Fechar QR Code Pix"
            onClick={onClose}
            className="rounded-lg p-1 text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-baseline justify-between rounded-xl bg-mk-surface/70 px-4 py-3 dark:bg-mk-dark-elevated">
          <span className="text-xs text-mk-muted dark:text-mk-dark-muted">Valor</span>
          <span className="font-mono text-lg font-semibold text-mk-ink dark:text-mk-ivory">
            {formatCurrencyBRL(amountCents)}
          </span>
        </div>

        {pixQrCodeDataUrl ? (
          <div className="mt-4 flex flex-col items-center">
            <div className="rounded-xl border border-mk-rule bg-white p-3">
              <img
                src={pixQrCodeDataUrl}
                alt={`QR Code Pix de ${title}`}
                className="h-48 w-48 object-contain"
              />
            </div>
            <p className="mt-2 text-center text-[11px] text-mk-muted dark:text-mk-dark-muted">
              Escaneie no app do banco ou use o Copia e Cola abaixo.
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-mk-rule p-6 text-center text-xs text-mk-muted dark:border-mk-dark-rule dark:text-mk-dark-muted">
            <QrCode className="mx-auto mb-2 h-6 w-6 opacity-60" aria-hidden="true" />
            QR Code ainda não gerado para esta cobrança.
          </div>
        )}

        {pixCopyPaste && (
          <div className="mt-4 space-y-2">
            <label
              htmlFor="pix-copy-paste-field"
              className="block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
            >
              Pix Copia e Cola
            </label>
            <textarea
              id="pix-copy-paste-field"
              readOnly
              rows={2}
              value={pixCopyPaste}
              className="w-full resize-none rounded-lg border border-mk-input bg-mk-paper/60 px-3 py-2 font-mono text-[11px] text-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                  Pix Copia e Cola copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                  Copiar Pix Copia e Cola
                </>
              )}
            </button>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          {onRenew && (
            <button
              type="button"
              disabled={renewing}
              onClick={() => void onRenew()}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-60 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
            >
              {renewing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {pixCopyPaste ? 'Atualizar QR Code' : 'Gerar QR Code'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 flex-1 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:border-mk-dark-rule dark:bg-transparent dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  )
}
