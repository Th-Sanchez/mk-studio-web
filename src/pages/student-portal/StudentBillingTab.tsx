import { useState } from 'react'
import { Check, Copy, QrCode, ReceiptText, X } from 'lucide-react'
import { PixChargeModal } from '../../components/PixChargeModal'
import { formatCurrencyBRL } from '../../services/billingService'
import type {
  StudentBillingResponse,
  StudentPortalPayment,
} from '../../services/studentPortalService'
import { formatDateBR } from '../../utils/formatters'

interface StudentBillingTabProps {
  data: StudentBillingResponse
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // Fallback abaixo
  }
  return false
}

export function StudentBillingTab({ data }: StudentBillingTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [receiptPayment, setReceiptPayment] = useState<StudentPortalPayment | null>(null)
  const [qrPayment, setQrPayment] = useState<StudentPortalPayment | null>(null)

  async function handleCopy(id: string, value: string) {
    await copyText(value)
    setCopiedId(id)
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current))
    }, 2000)
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
              Pagamento exclusivo via Pix
            </p>
            <h3 className="mt-1 font-display text-lg font-medium">
              {data.planName || 'Mensalidades do Estúdio'}
            </h3>
            {data.monthlyFeeCents != null && (
              <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                Valor mensal: <span className="font-mono font-semibold">{formatCurrencyBRL(data.monthlyFeeCents)}</span>
                {data.billingDueDay != null ? ` · Vencimento dia ${data.billingDueDay}` : ''}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">Em aberto</p>
            <p className="font-mono text-lg font-semibold">
              {formatCurrencyBRL(data.pendingAmountCents)}
            </p>
          </div>
        </div>

        {data.pixInfo.pixKey && (
          <div className="mt-4 rounded-xl border border-mk-rule bg-mk-paper/70 p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-mk-muted dark:text-mk-dark-muted">
                  Chave Pix ({data.pixInfo.pixKeyType}) · {data.pixInfo.recipientName}
                </p>
                <p className="mt-0.5 break-all font-mono text-sm font-medium">
                  {data.pixInfo.pixKey}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('pix-key', data.pixInfo.pixKey)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
              >
                {copiedId === 'pix-key' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Chave copiada
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar chave
                  </>
                )}
              </button>
            </div>
            {data.pixInfo.instructions && (
              <p className="mt-2 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                {data.pixInfo.instructions}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
          Histórico de mensalidades
        </h4>

        {data.payments.length === 0 ? (
          <div className="mt-4 rounded-xl bg-mk-surface/70 p-6 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
            <QrCode className="mx-auto mb-2 h-5 w-5 opacity-70" aria-hidden="true" />
            Nenhuma mensalidade lançada ainda.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-mk-rule dark:divide-mk-dark-rule">
            {data.payments.map((payment) => (
              <li key={payment.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{payment.description}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      Vencimento: {formatDateBR(payment.dueDate)}
                      {payment.paidAt ? ` · Pago em ${formatDateBR(payment.paidAt)}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold">
                      {formatCurrencyBRL(payment.amountCents)}
                    </p>
                    {payment.status === 'PAID' && (
                      <span className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                        Pago
                      </span>
                    )}
                    {payment.status === 'PENDING' && payment.overdue && (
                      <span className="mt-0.5 inline-block rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                        Em atraso
                      </span>
                    )}
                    {payment.status === 'PENDING' && !payment.overdue && (
                      <span className="mt-0.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                        Pendente
                      </span>
                    )}
                    {payment.status === 'CANCELED' && (
                      <span className="mt-0.5 inline-block rounded-full bg-mk-surface px-2 py-0.5 text-[10px] font-medium text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                        Cancelado
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {payment.status === 'PENDING' && payment.pixPayload && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopy(payment.id, payment.pixPayload!)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink"
                      >
                        {copiedId === payment.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                            Pix Copia e Cola copiado
                          </>
                        ) : (
                          <>
                            <QrCode className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                            Copiar Pix Copia e Cola
                          </>
                        )}
                      </button>

                      {payment.pixQrCodeDataUrl && (
                        <button
                          type="button"
                          onClick={() => setQrPayment(payment)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                        >
                          <QrCode className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
                          Ver QR Code
                        </button>
                      )}
                    </>
                  )}

                  {payment.status === 'PAID' && payment.receiptCode && (
                    <button
                      type="button"
                      onClick={() => setReceiptPayment(payment)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                    >
                      <ReceiptText className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
                      Ver recibo
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {qrPayment && (
        <PixChargeModal
          title={qrPayment.description}
          subtitle={data.pixInfo.recipientName}
          amountCents={qrPayment.amountCents}
          pixCopyPaste={qrPayment.pixPayload}
          pixQrCodeDataUrl={qrPayment.pixQrCodeDataUrl}
          onClose={() => setQrPayment(null)}
        />
      )}

      {receiptPayment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recibo de pagamento Pix"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-mk-rule bg-white p-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
                  Recibo de Pagamento
                </p>
                <h4 className="mt-1 font-display text-lg font-medium">MK STUDIO</h4>
              </div>
              <button
                type="button"
                aria-label="Fechar recibo"
                onClick={() => setReceiptPayment(null)}
                className="rounded-lg p-1 text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-4 space-y-2 border-y border-mk-rule py-4 text-xs dark:border-mk-dark-rule">
              <div className="flex justify-between gap-2">
                <dt className="text-mk-muted dark:text-mk-dark-muted">Código</dt>
                <dd className="font-mono font-semibold">{receiptPayment.receiptCode}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-mk-muted dark:text-mk-dark-muted">Descrição</dt>
                <dd className="text-right font-medium">{receiptPayment.description}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-mk-muted dark:text-mk-dark-muted">Valor pago</dt>
                <dd className="font-mono font-semibold">
                  {formatCurrencyBRL(receiptPayment.amountCents)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-mk-muted dark:text-mk-dark-muted">Data de pagamento</dt>
                <dd className="font-mono">
                  {receiptPayment.paidAt ? formatDateBR(receiptPayment.paidAt) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-mk-muted dark:text-mk-dark-muted">Forma</dt>
                <dd className="font-medium">Pix</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setReceiptPayment(null)}
              className="mt-4 h-10 w-full rounded-lg bg-mk-ink text-xs font-medium text-white dark:bg-mk-ivory dark:text-mk-ink"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
