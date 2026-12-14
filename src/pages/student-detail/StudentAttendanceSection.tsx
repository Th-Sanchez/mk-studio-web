import { Link } from 'react-router-dom'
import { Calendar, Clock, UserCheck, UserX } from 'lucide-react'
import {
  TRAINING_SESSION_STATUS_LABELS,
  type StudentAttendanceSummary,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../../services/scheduleService'
import { formatDateBR } from '../../utils/formatters'

interface StudentAttendanceSectionProps {
  studentId: string
  summary: StudentAttendanceSummary | null
  updatingSessionId: string | null
  onUpdateAttendance: (
    session: TrainingSessionItem,
    nextStatus: TrainingSessionStatus,
  ) => Promise<void>
}

export function StudentAttendanceSection({
  studentId,
  summary,
  updatingSessionId,
  onUpdateAttendance,
}: StudentAttendanceSectionProps) {
  if (!summary) {
    return null
  }

  return (
    <section className="rounded-[4px] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-hairline pb-3 dark:border-white/10">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
          <h3 className="font-serif text-lg font-semibold text-black dark:text-mk-ivory">
            Frequência e Sessões
          </h3>
        </div>
        <Link
          to={`/agenda?studentId=${studentId}`}
          className="text-[11px] font-bold uppercase tracking-wider text-mk-gold-text hover:underline dark:text-mk-gold"
        >
          Ver na agenda
        </Link>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-[4px] bg-mk-alabaster p-2.5 dark:bg-mk-elevated">
          <p className="text-[10px] font-bold uppercase tracking-wider text-mk-gold-text dark:text-mk-gold">
            Frequência
          </p>
          <p className="font-serif text-lg font-semibold">
            {summary.attendanceRatePercent.toFixed(0)}%
          </p>
        </div>
        <div className="rounded-[4px] bg-mk-alabaster p-2.5 dark:bg-mk-elevated">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Presenças
          </p>
          <p className="font-serif text-lg font-semibold">{summary.completedCount}</p>
        </div>
        <div className="rounded-[4px] bg-mk-alabaster p-2.5 dark:bg-mk-elevated">
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            Faltas
          </p>
          <p className="font-serif text-lg font-semibold">{summary.missedCount}</p>
        </div>
        <div className="rounded-[4px] bg-mk-alabaster p-2.5 dark:bg-mk-elevated">
          <p className="text-[10px] font-bold uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
            Agendadas
          </p>
          <p className="font-serif text-lg font-semibold">{summary.scheduledCount}</p>
        </div>
      </div>

      {summary.sessions.length === 0 ? (
        <p className="mt-3 text-xs text-mk-stone dark:text-mk-stone-dark">
          Nenhuma sessão agendada para este aluno ainda.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-mk-hairline dark:divide-white/10">
          {summary.sessions.slice(0, 5).map((session) => {
            const busy = updatingSessionId === session.id
            return (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-black dark:text-mk-ivory">
                    {formatDateBR(session.sessionDate)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-mk-stone dark:text-mk-stone-dark">
                    <Clock className="h-3 w-3" />
                    {session.startTime.slice(0, 5)}–{session.endTime.slice(0, 5)}
                  </span>
                  <span className="rounded-[3px] bg-mk-alabaster px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black dark:bg-mk-elevated dark:text-mk-ivory">
                    {TRAINING_SESSION_STATUS_LABELS[session.status]}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy || session.status === 'COMPLETED'}
                    onClick={() => void onUpdateAttendance(session, 'COMPLETED')}
                    aria-label={`Marcar presença em ${formatDateBR(session.sessionDate)}`}
                    className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 disabled:opacity-40 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <UserCheck className="h-3 w-3" />
                    Presente
                  </button>
                  <button
                    type="button"
                    disabled={busy || session.status === 'MISSED'}
                    onClick={() => void onUpdateAttendance(session, 'MISSED')}
                    aria-label={`Marcar falta em ${formatDateBR(session.sessionDate)}`}
                    className="inline-flex items-center gap-1 rounded-[3px] border border-rose-300 bg-rose-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-800 disabled:opacity-40 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <UserX className="h-3 w-3" />
                    Falta
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
