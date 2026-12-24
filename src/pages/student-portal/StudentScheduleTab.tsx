import { useState, type FormEvent } from 'react'
import { CalendarDays, Clock, Loader2 } from 'lucide-react'
import { ApiError } from '../../services/api'
import {
  requestStudentSessionChange,
  type StudentPortalSessionItem,
  type StudentScheduleResponse,
  type StudentSessionRequestItem,
  type StudentSessionRequestType,
} from '../../services/studentPortalService'
import { formatDateBR } from '../../utils/formatters'

interface StudentScheduleTabProps {
  data: StudentScheduleResponse
  onRequestCreated: (sessionId: string, request: StudentSessionRequestItem) => void
}

const SESSION_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendada',
  COMPLETED: 'Realizada',
  MISSED: 'Falta',
  CANCELED: 'Cancelada',
}

const REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Aguardando estúdio',
  ACKNOWLEDGED: 'Recebida',
  APPROVED: 'Aprovada',
  REJECTED: 'Recusada',
}

function formatDeadline(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function StudentScheduleTab({ data, onRequestCreated }: StudentScheduleTabProps) {
  const [openSessionId, setOpenSessionId] = useState<string | null>(null)
  const [requestType, setRequestType] = useState<StudentSessionRequestType>('ABSENCE_NOTICE')
  const [reason, setReason] = useState('')
  const [preferredDate, setPreferredDate] = useState('')
  const [preferredTime, setPreferredTime] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function openForm(session: StudentPortalSessionItem, type: StudentSessionRequestType) {
    setOpenSessionId(session.id)
    setRequestType(type)
    setReason('')
    setPreferredDate('')
    setPreferredTime('')
    setError(null)
  }

  async function handleSubmit(e: FormEvent, sessionId: string) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await requestStudentSessionChange(sessionId, {
        requestType,
        reason,
        preferredDate: requestType === 'RESCHEDULE' ? preferredDate || null : null,
        preferredTime: requestType === 'RESCHEDULE' ? preferredTime || null : null,
      })
      onRequestCreated(sessionId, created)
      setOpenSessionId(null)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível enviar sua solicitação agora.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="font-mono text-xl font-semibold">{data.scheduledCount}</p>
          <p className="mt-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">Agendadas</p>
        </div>
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="font-mono text-xl font-semibold">{data.completedCount}</p>
          <p className="mt-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">Realizadas</p>
        </div>
        <div className="rounded-xl border border-mk-rule bg-white p-3.5 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <p className="font-mono text-xl font-semibold text-mk-gold-text dark:text-mk-gold">
            {data.attendanceRatePercent}%
          </p>
          <p className="mt-0.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">Frequência</p>
        </div>
      </div>

      <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-medium">Próximas sessões</h3>
          <span className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
            Aviso com {data.noticeWindowHours}h de antecedência
          </span>
        </div>

        {data.upcomingSessions.length === 0 ? (
          <div className="mt-4 rounded-xl bg-mk-surface/70 p-6 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
            <CalendarDays className="mx-auto mb-2 h-5 w-5 opacity-70" aria-hidden="true" />
            Nenhuma sessão futura agendada no momento.
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {data.upcomingSessions.map((session) => (
              <li
                key={session.id}
                className="rounded-xl border border-mk-rule bg-mk-paper/60 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-semibold">
                      {formatDateBR(session.sessionDate)} · {session.startTime.slice(0, 5)}–
                      {session.endTime.slice(0, 5)}
                    </p>
                    <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                      {session.instructorName
                        ? `Instrutor: ${session.instructorName}`
                        : 'Personal MK Studio'}
                    </p>
                  </div>

                  {session.activeRequest ? (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">
                      {session.activeRequest.requestType === 'ABSENCE_NOTICE'
                        ? 'Falta avisada'
                        : 'Remarcação solicitada'}{' '}
                      · {REQUEST_STATUS_LABELS[session.activeRequest.status] ?? session.activeRequest.status}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] text-mk-muted dark:bg-mk-dark-surface dark:text-mk-dark-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Até {formatDeadline(session.noticeDeadline)}
                    </span>
                  )}
                </div>

                {session.canRequestChange ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openForm(session, 'ABSENCE_NOTICE')}
                      className="rounded-lg border border-mk-input bg-white px-3 py-1.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory dark:hover:bg-mk-dark-elevated"
                    >
                      Avisar falta
                    </button>
                    <button
                      type="button"
                      onClick={() => openForm(session, 'RESCHEDULE')}
                      className="rounded-lg border border-mk-input bg-white px-3 py-1.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory dark:hover:bg-mk-dark-elevated"
                    >
                      Solicitar remarcação
                    </button>
                  </div>
                ) : (
                  !session.activeRequest && (
                    <p className="mt-2.5 text-[11px] text-mk-muted dark:text-mk-dark-muted">
                      Prazo de antecedência encerrado. Para imprevistos, fale diretamente com o estúdio.
                    </p>
                  )
                )}

                {openSessionId === session.id && (
                  <form
                    onSubmit={(e) => handleSubmit(e, session.id)}
                    className="mt-3 space-y-3 border-t border-mk-rule pt-3 dark:border-mk-dark-rule"
                  >
                    <p className="text-xs font-medium">
                      {requestType === 'ABSENCE_NOTICE'
                        ? 'Avisar ausência nesta sessão'
                        : 'Solicitar remarcação de horário'}
                    </p>

                    {error && (
                      <div
                        role="alert"
                        className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
                      >
                        {error}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor={`reason-${session.id}`}
                        className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                      >
                        Motivo
                      </label>
                      <textarea
                        id={`reason-${session.id}`}
                        required
                        maxLength={500}
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Informe o motivo brevemente"
                        className="w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-xs text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory dark:focus:border-mk-gold"
                      />
                    </div>

                    {requestType === 'RESCHEDULE' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`pref-date-${session.id}`}
                            className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                          >
                            Data preferida
                          </label>
                          <input
                            id={`pref-date-${session.id}`}
                            type="date"
                            value={preferredDate}
                            onChange={(e) => setPreferredDate(e.target.value)}
                            className="w-full rounded-lg border border-mk-input bg-white px-2.5 py-2 text-xs dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`pref-time-${session.id}`}
                            className="mb-1 block text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                          >
                            Horário preferido
                          </label>
                          <input
                            id={`pref-time-${session.id}`}
                            type="text"
                            maxLength={40}
                            value={preferredTime}
                            onChange={(e) => setPreferredTime(e.target.value)}
                            placeholder="Ex.: 18:00"
                            className="w-full rounded-lg border border-mk-input bg-white px-2.5 py-2 text-xs dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-ivory"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting || !reason.trim()}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink"
                      >
                        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                        Enviar solicitação
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenSessionId(null)}
                        className="h-9 rounded-lg px-3 text-xs text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.recentSessions.length > 0 && (
        <section className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-mk-muted dark:text-mk-dark-muted">
            Histórico recente
          </h4>
          <ul className="mt-3 divide-y divide-mk-rule text-xs dark:divide-mk-dark-rule">
            {data.recentSessions.map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="font-mono">
                  {formatDateBR(session.sessionDate)} · {session.startTime.slice(0, 5)}
                </span>
                <span className="text-mk-muted dark:text-mk-dark-muted">
                  {SESSION_STATUS_LABELS[session.status] ?? session.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
