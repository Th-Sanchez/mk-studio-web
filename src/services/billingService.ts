import { apiRequest } from './api'

export type PaymentStatus = 'PENDING' | 'PAID' | 'CANCELED'
export type PaymentFilterStatus = 'ALL' | PaymentStatus | 'OVERDUE'
export type PaymentMethod =
  | 'PIX'
  | 'CASH'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'BANK_TRANSFER'
  | 'OTHER'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  CANCELED: 'Cancelado',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  CASH: 'Dinheiro',
  CREDIT_CARD: 'Cartão de Crédito',
  DEBIT_CARD: 'Cartão de Débito',
  BANK_TRANSFER: 'Transferência',
  OTHER: 'Outro',
}

export interface PaymentItem {
  id: string
  studentId: string
  studentFullName: string
  studentPhone: string
  description: string
  referenceMonth: string
  amountCents: number
  dueDate: string
  status: PaymentStatus
  overdue: boolean
  paymentMethod: PaymentMethod | null
  paidAt: string | null
  notes: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
  pixTxid?: string | null
  pixCopyPaste?: string | null
  pixQrCodeDataUrl?: string | null
}

export type PixKeyType = 'EMAIL' | 'CPF' | 'CNPJ' | 'PHONE' | 'RANDOM'

export interface StudioPixSettings {
  pixKey: string
  pixKeyType: PixKeyType
  recipientName: string
  city: string
  instructions: string
}

export interface MonthlyBillingSummary {
  referenceMonth: string
  totalCount: number
  paidCount: number
  pendingCount: number
  overdueCount: number
  canceledCount: number
  expectedAmountCents: number
  receivedAmountCents: number
  pendingAmountCents: number
  overdueAmountCents: number
  payments: PaymentItem[]
}

export interface CreatePaymentPayload {
  studentId: string
  description: string
  referenceMonth: string
  amountCents: number
  dueDate: string
  paymentMethod?: PaymentMethod | null
  notes?: string | null
}

export interface MarkPaymentPaidPayload {
  paymentMethod: PaymentMethod
  paidAt?: string | null
  notes?: string | null
}

export interface GenerateMonthlyBillingPayload {
  referenceMonth?: string
  dryRun?: boolean
}

export interface MonthlyBillingCandidate {
  studentId: string
  studentFullName: string
  planName: string
  amountCents: number
  dueDate: string
}

export interface GenerateMonthlyBillingResponse {
  referenceMonth: string
  dryRun: boolean
  eligibleCount: number
  generatedCount: number
  alreadyBilledCount: number
  missingPlanCount: number
  totalAmountCents: number
  candidates: MonthlyBillingCandidate[]
  generatedPayments: PaymentItem[]
}

export function formatCurrencyBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100)
}

export function parseCurrencyToCents(raw: string): number | null {
  const cleaned = raw.replace(/[R$\s]/g, '').trim()
  if (!cleaned) return null

  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned

  const numeric = Number(normalized)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return null
  }
  return Math.round(numeric * 100)
}

export function fetchMonthlyBilling(params: {
  referenceMonth?: string
  studentId?: string
  status?: PaymentFilterStatus
} = {}): Promise<MonthlyBillingSummary> {
  const searchParams = new URLSearchParams()
  if (params.referenceMonth) searchParams.set('referenceMonth', params.referenceMonth)
  if (params.studentId) searchParams.set('studentId', params.studentId)
  if (params.status && params.status !== 'ALL') searchParams.set('status', params.status)
  const query = searchParams.toString()
  return apiRequest<MonthlyBillingSummary>(
    query ? `/admin/payments?${query}` : '/admin/payments',
    {},
    true,
  )
}

export function fetchStudentPayments(studentId: string): Promise<PaymentItem[]> {
  return apiRequest<PaymentItem[]>(`/admin/payments/students/${studentId}`, {}, true)
}

export function createPayment(payload: CreatePaymentPayload): Promise<PaymentItem> {
  return apiRequest<PaymentItem>(
    '/admin/payments',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function generateMonthlyBilling(
  payload: GenerateMonthlyBillingPayload = {},
): Promise<GenerateMonthlyBillingResponse> {
  return apiRequest<GenerateMonthlyBillingResponse>(
    '/admin/payments/generate-monthly',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function markPaymentPaid(
  paymentId: string,
  payload: MarkPaymentPaidPayload,
): Promise<PaymentItem> {
  return apiRequest<PaymentItem>(
    `/admin/payments/${paymentId}/pay`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function reopenPayment(paymentId: string): Promise<PaymentItem> {
  return apiRequest<PaymentItem>(
    `/admin/payments/${paymentId}/reopen`,
    { method: 'PATCH' },
    true,
  )
}

export function cancelPayment(paymentId: string): Promise<PaymentItem> {
  return apiRequest<PaymentItem>(
    `/admin/payments/${paymentId}/cancel`,
    { method: 'PATCH' },
    true,
  )
}

export function deletePayment(paymentId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/payments/${paymentId}`,
    { method: 'DELETE' },
    true,
  )
}

export function issuePaymentPix(paymentId: string): Promise<PaymentItem> {
  return apiRequest<PaymentItem>(
    `/admin/payments/${paymentId}/pix`,
    { method: 'POST' },
    true,
  )
}

export function fetchStudioPixSettings(): Promise<StudioPixSettings> {
  return apiRequest<StudioPixSettings>('/admin/payments/pix-settings', {}, true)
}

export function updateStudioPixSettings(
  payload: StudioPixSettings,
): Promise<StudioPixSettings> {
  return apiRequest<StudioPixSettings>(
    '/admin/payments/pix-settings',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}
