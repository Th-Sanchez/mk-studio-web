import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Check, Clock, NotebookPen, Plus, UserCheck, UserX, X } from 'lucide-react'
import {
  TRAINING_SESSION_STATUS_LABELS,
  type StudentAttendanceSummary,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../../services/scheduleService'
import type { TeamUser } from '../../services/userService'
import { formatDateBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

export interface InlineCreateSessionPayload {
  instructorId?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  notes?: string | null
}

interface StudentAttendanceSectionProps {
  studentId: string
  summary: StudentAttendanceSummary | null
  updatingSessionId: string | null
  instructors?: TeamUser[]
  availabilityHint?: string | null
  readOnly?: boolean
  initialOpenForm?: boolean
  onUpdateAttendance: (
    session: TrainingSessionItem,
    nextStatus: TrainingSessionStatus,
  ) => Promise<void>
  onCreateSession?: (payload: InlineCreateSessionPayload) => Promise<void>
  onOpenNoteForDate?: (sessionDate: string) => void
}

function getTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const SESSION_DOT_CLASS: Record<TrainingSessionStatus, string> = {
  SCHEDULED: 'bg-mk-gold',
  COMPLETED: 'bg-mk-emerald',
  MISSED: 'bg-mk-crimson',
  CANCELED: 'bg-mk-muted/60',
}

export function StudentAttendanceSection({
  studentId,
  summary,
  updatingSessionId,
  instructors = [],
  availabilityHint,
  readOnly = false,
  initialOpenForm = false,
  onUpdateAttendance,
  onCreateSession,
  onOpenNoteForDate,
}: StudentAttendanceSectionProps) {
  const [showForm, setShowForm] = useState(() => !readOnly && initialOpenForm)
  const [sessionDate, setSessionDate] = useState(() => getTodayIso())
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('09:00')
  const [instructorId, setInstructorId] = useState('')
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)

  const canCreate = !readOnly && Boolean(onCreateSession)
  const activeInstructors = instructors.filter((member) => member.active)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!onCreateSession) return
    setCreating(true)
    try {
      await onCreateSession({
        instructorId: instructorId || null,
        sessionDate,
        startTime,
        endTime,
        notes: notes.trim() || null,
      })
      setNotes('')
      setShowForm(false)
    } catch {
      // Erro exibido pelo componente pai
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-mk-gold" aria-hidden="true" />
          <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
            Frequência e Sessões
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/agenda?studentId=${studentId}`}
            className="text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
          >
            Ver na agenda →
          </Link>

          {canCreate && (
            <button
              type="button"
              aria-expanded={showForm}
              onClick={() => setShowForm((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
                showForm
                  ? 'border border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted'
                  : 'bg-mk-ink text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white'
              }`}
            >
              {showForm ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              )}
              <span>{showForm ? 'Cancelar' : 'Agendar sessão'}</span>
            </button>
          )}
        </div>
      </div>

      {canCreate && showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-lg border border-mk-rule bg-mk-surface/50 p-4 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60"
        >
          {availabilityHint && (
            <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
              Disponibilidade informada na anamnese:{' '}
              <span className="font-medium text-mk-ink dark:text-mk-ivory">
                {availabilityHint}
              </span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="inline-session-date" className={LABEL_CLASS}>
                Data
              </label>
              <input
                id="inline-session-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="inline-session-start" className={LABEL_CLASS}>
                Início
              </label>
              <input
                id="inline-session-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="inline-session-end" className={LABEL_CLASS}>
                Término
              </label>
              <input
                id="inline-session-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="inline-session-instructor" className={LABEL_CLASS}>
                Instrutor (opcional)
              </label>
              <select
                id="inline-session-instructor"
                value={instructorId}
                onChange={(e) => setInstructorId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Padrão do estúdio</option>
                {activeInstructors.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="inline-session-notes" className={LABEL_CLASS}>
              Observações (opcional)
            </label>
            <input
              id="inline-session-notes"
              type="text"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Foco em membros inferiores / adaptação"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
              <span>{creating ? 'Agendando...' : 'Confirmar sessão'}</span>
            </button>
          </div>
        </form>
      )}

      {summary && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
              Frequência
            </p>
            <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
              {summary.attendanceRatePercent.toFixed(0)}%
            </p>
          </div>
          <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
              Presenças
            </p>
            <p className="mt-0.5 font-mono text-lg font-medium text-mk-emerald dark:text-emerald-300">
              {summary.completedCount}
            </p>
          </div>
          <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
              Faltas
            </p>
            <p className="mt-0.5 font-mono text-lg font-medium text-mk-crimson dark:text-rose-300">
              {summary.missedCount}
            </p>
          </div>
          <div className="rounded-lg border border-mk-rule bg-mk-paper p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated">
            <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
              Agendadas
            </p>
            <p className="mt-0.5 font-mono text-lg font-medium text-mk-ink dark:text-mk-ivory">
              {summary.scheduledCount}
            </p>
          </div>
        </div>
      )}

      {!summary || summary.sessions.length === 0 ? (
        <p className="rounded-lg bg-mk-surface/50 p-3.5 text-center text-xs text-mk-muted dark:bg-mk-dark-elevated/60 dark:text-mk-dark-muted">
          Nenhuma sessão agendada para este aluno ainda.
        </p>
      ) : (
        <ul className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
          {summary.sessions.slice(0, 6).map((session) => {
            const busy = updatingSessionId === session.id
            return (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                    {formatDateBR(session.sessionDate)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-mk-muted dark:text-mk-dark-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {session.startTime.slice(0, 5)}–{session.endTime.slice(0, 5)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-mk-rule bg-white px-2 py-0.5 text-[11px] font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${SESSION_DOT_CLASS[session.status]}`}
                      aria-hidden="true"
                    />
                    {TRAINING_SESSION_STATUS_LABELS[session.status]}
                  </span>
                  {session.instructorName && (
                    <span className="text-mk-muted dark:text-mk-dark-muted">
                      · {session.instructorName}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy || session.status === 'COMPLETED'}
                    onClick={() => void onUpdateAttendance(session, 'COMPLETED')}
                    aria-label={`Marcar presença em ${formatDateBR(session.sessionDate)}`}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-input bg-white px-2 text-[11px] font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <UserCheck className="h-3 w-3 text-mk-emerald" aria-hidden="true" />
                    Presente
                  </button>
                  <button
                    type="button"
                    disabled={busy || session.status === 'MISSED'}
                    onClick={() => void onUpdateAttendance(session, 'MISSED')}
                    aria-label={`Marcar falta em ${formatDateBR(session.sessionDate)}`}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-muted transition hover:text-mk-crimson disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted"
                  >
                    <UserX className="h-3 w-3" aria-hidden="true" />
                    Falta
                  </button>
                  {onOpenNoteForDate && (
                    <button
                      type="button"
                      onClick={() => onOpenNoteForDate(session.sessionDate)}
                      aria-label={`Registrar nota em ${formatDateBR(session.sessionDate)}`}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-[11px] font-medium text-mk-muted transition hover:border-mk-ink/30 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                    >
                      <NotebookPen className="h-3 w-3" aria-hidden="true" />
                      Nota
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
