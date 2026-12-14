import { Link } from 'react-router-dom'
import { CheckCircle2, CircleDollarSign } from 'lucide-react'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatCurrencyBRL,
  type PaymentItem,
} from '../../services/billingService'
import { formatDateBR } from '../../utils/formatters'

interface StudentBillingSectionProps {
  studentId: string
  payments: PaymentItem[]
  updatingPaymentId: string | null
  onMarkPaidPix: (payment: PaymentItem) => Promise<void>
}

export function StudentBillingSection({
  studentId,
  payments,
  updatingPaymentId,
  onMarkPaidPix,
}: StudentBillingSectionProps) {
  return (
    <section className="rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-hairline pb-3 dark:border-white/10">
        <div className="flex items-center gap-2">
          <CircleDollarSign className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
          <h3 className="font-serif text-lg font-semibold text-black dark:text-mk-ivory">
            Mensalidades e Pagamentos
          </h3>
        </div>
        <Link
          to={`/financeiro?studentId=${studentId}`}
          className="text-[11px] font-bold uppercase tracking-wider text-mk-gold-text hover:underline dark:text-mk-gold"
        >
          Gerenciar no financeiro
        </Link>
      </div>

      {payments.length === 0 ? (
        <p className="mt-3 text-xs text-mk-stone dark:text-mk-stone-dark">
          Nenhuma cobrança registrada para este aluno.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-mk-hairline dark:divide-white/10">
          {payments.slice(0, 5).map((payment) => {
            const busy = updatingPaymentId === payment.id
            return (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-black dark:text-mk-ivory">
                      {formatCurrencyBRL(payment.amountCents)}
                    </span>
                    <span className="text-mk-stone dark:text-mk-stone-dark">
                      {payment.description}
                    </span>
                    <span
                      className={`rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        payment.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : payment.overdue
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-mk-alabaster text-black dark:bg-mk-elevated dark:text-mk-ivory'
                      }`}
                    >
                      {payment.overdue ? 'Em atraso' : PAYMENT_STATUS_LABELS[payment.status]}
                    </span>
                  </div>
                  <p className="text-[11px] text-mk-stone dark:text-mk-stone-dark">
                    Vencimento: {formatDateBR(payment.dueDate)}
                    {payment.paymentMethod
                      ? ` • ${PAYMENT_METHOD_LABELS[payment.paymentMethod]}`
                      : ''}
                  </p>
                </div>

                {payment.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onMarkPaidPix(payment)}
                    aria-label={`Dar baixa PIX em ${payment.description}`}
                    className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 disabled:opacity-40 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Dar baixa (PIX)
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
