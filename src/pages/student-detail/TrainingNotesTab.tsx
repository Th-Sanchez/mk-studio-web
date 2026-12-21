import { useState, type FormEvent } from 'react'
import { Calendar, Loader2, NotebookPen, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  TRAINING_NOTE_CATEGORY_LABELS,
  type TrainingNoteCategory,
  type TrainingNoteItem,
  type TrainingNotePayload,
} from '../../types/anamnesis'
import { formatDateBR, formatDateTimeBR } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface TrainingNotesTabProps {
  notes: TrainingNoteItem[]
  onCreateNote: (payload: TrainingNotePayload) => Promise<void>
  onUpdateNote: (noteId: string, payload: TrainingNotePayload) => Promise<void>
  onDeleteNote: (noteId: string) => Promise<void>
  submitting: boolean
  deletingId: string | null
  allowDelete?: boolean
  initialOpenForm?: boolean
  initialSessionDate?: string
}

function getTodayIsoDate(): string {
  return new Date().toLocaleDateString('sv-SE')
}

function buildEmptyForm(sessionDate?: string): TrainingNotePayload {
  return {
    sessionDate: sessionDate || getTodayIsoDate(),
    category: 'WORKOUT',
    title: '',
    notes: '',
  }
}

const CATEGORY_BADGE_CLASSES: Record<TrainingNoteCategory, string> = {
  WORKOUT: 'bg-mk-alabaster text-black dark:bg-white/10 dark:text-mk-ivory',
  PROGRESSION: 'bg-[#FFF8E7] text-mk-gold-text dark:bg-mk-gold/15 dark:text-mk-gold',
  PAIN_RESTRICTION:
    'border border-amber-300 bg-[#FFFBEB] text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200',
  GENERAL: 'bg-mk-alabaster text-mk-stone dark:bg-white/8 dark:text-mk-stone-dark',
}

export function TrainingNotesTab({
  notes,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  submitting,
  deletingId,
  allowDelete = true,
  initialOpenForm = false,
  initialSessionDate,
}: TrainingNotesTabProps) {
  const [showForm, setShowForm] = useState(() => initialOpenForm)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [form, setForm] = useState<TrainingNotePayload>(() => buildEmptyForm(initialSessionDate))
  const [categoryFilter, setCategoryFilter] = useState<TrainingNoteCategory | 'ALL'>('ALL')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  const filteredNotes =
    categoryFilter === 'ALL' ? notes : notes.filter((note) => note.category === categoryFilter)

  function handleOpenCreate() {
    setEditingNoteId(null)
    setForm(buildEmptyForm())
    setValidationError(null)
    setShowForm(true)
  }

  function handleOpenEdit(note: TrainingNoteItem) {
    setEditingNoteId(note.id)
    setForm({
      sessionDate: note.sessionDate,
      category: note.category,
      title: note.title,
      notes: note.notes,
    })
    setValidationError(null)
    setShowForm(true)
  }

  function handleCancelForm() {
    setEditingNoteId(null)
    setValidationError(null)
    setShowForm(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setValidationError(null)

    if (!form.sessionDate) {
      setValidationError('Informe a data da sessão ou observação.')
      return
    }
    if (!form.title.trim()) {
      setValidationError('Informe um título para a anotação.')
      return
    }
    if (!form.notes.trim()) {
      setValidationError('Descreva os detalhes do treino ou observação.')
      return
    }

    const payload: TrainingNotePayload = {
      sessionDate: form.sessionDate,
      category: form.category,
      title: form.title.trim(),
      notes: form.notes.trim(),
    }

    try {
      if (editingNoteId) {
        await onUpdateNote(editingNoteId, payload)
      } else {
        await onCreateNote(payload)
      }
      setShowForm(false)
      setEditingNoteId(null)
    } catch {
      // Erro exibido pelo componente pai
    }
  }

  return (
    <section className="space-y-5 rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" aria-hidden="true" />
            <h3 className="font-serif text-lg font-semibold tracking-tight text-black dark:text-mk-ivory">
              Acompanhamento de Treinos &amp; Notas
            </h3>
            <span className="rounded-[3px] bg-mk-alabaster px-2 py-0.5 font-mono text-[10px] font-semibold text-mk-stone dark:bg-white/10 dark:text-mk-stone-dark">
              {notes.length} {notes.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-mk-stone dark:text-mk-stone-dark">
            Registre treinos prescritos, evolução de cargas, dores ou adaptações em linha do tempo.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showForm}
          aria-controls="training-note-form"
          onClick={showForm ? handleCancelForm : handleOpenCreate}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
            showForm
              ? 'border border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory'
              : 'bg-mk-ink text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white'
          }`}
        >
          {showForm ? (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{showForm ? 'Cancelar' : 'Nova Anotação'}</span>
        </button>
      </div>

      {showForm && (
        <form
          id="training-note-form"
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[4px] border border-mk-gold/40 bg-mk-alabaster/60 p-4 dark:border-mk-gold/30 dark:bg-mk-elevated/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-mk-gold-text dark:text-mk-gold">
              {editingNoteId ? 'Editar Anotação Datada' : 'Novo Registro de Acompanhamento'}
            </span>
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-[4px] border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {validationError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="training-note-date" className={LABEL_CLASS}>
                Data da sessão
              </label>
              <input
                id="training-note-date"
                type="date"
                required
                value={form.sessionDate}
                onChange={(e) => setForm((prev) => ({ ...prev, sessionDate: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="training-note-category" className={LABEL_CLASS}>
                Categoria
              </label>
              <select
                id="training-note-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as TrainingNoteCategory,
                  }))
                }
                className={INPUT_CLASS}
              >
                {(Object.keys(TRAINING_NOTE_CATEGORY_LABELS) as TrainingNoteCategory[]).map(
                  (categoryKey) => (
                    <option key={categoryKey} value={categoryKey}>
                      {TRAINING_NOTE_CATEGORY_LABELS[categoryKey]}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="training-note-title" className={LABEL_CLASS}>
              Título
            </label>
            <input
              id="training-note-title"
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Ex.: Treino A — Adaptação membros inferiores"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="training-note-content" className={LABEL_CLASS}>
              Detalhes do treino / observação
            </label>
            <textarea
              id="training-note-content"
              rows={4}
              required
              maxLength={4000}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Exercícios, séries, cargas, percepção de esforço ou restrições observadas..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelForm}
              className="rounded-[4px] border border-mk-hairline bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-mk-stone transition hover:text-black dark:border-white/15 dark:bg-mk-charcoal dark:text-mk-stone-dark dark:hover:text-mk-ivory"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-mk-ink px-4 py-2 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-60 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {submitting
                  ? 'Salvando...'
                  : editingNoteId
                    ? 'Salvar Alterações'
                    : 'Registrar Anotação'}
              </span>
            </button>
          </div>
        </form>
      )}

      <div
        role="group"
        aria-label="Filtrar anotações por categoria"
        className="flex flex-wrap gap-1.5"
      >
        {(
          [
            { key: 'ALL', label: 'Todas' },
            ...(Object.keys(TRAINING_NOTE_CATEGORY_LABELS) as TrainingNoteCategory[]).map((key) => ({
              key,
              label: TRAINING_NOTE_CATEGORY_LABELS[key],
            })),
          ] as Array<{ key: TrainingNoteCategory | 'ALL'; label: string }>
        ).map((item) => {
          const active = categoryFilter === item.key
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setCategoryFilter(item.key)}
              className={`rounded-[3px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-black bg-black text-white dark:border-mk-gold dark:bg-mk-gold dark:text-black'
                  : 'border-mk-hairline bg-mk-alabaster/60 text-mk-stone hover:border-black hover:text-black dark:border-white/10 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {filteredNotes.length === 0 ? (
        <p className="rounded-[4px] bg-mk-alabaster/60 p-4 text-center text-xs text-mk-stone dark:bg-mk-elevated dark:text-mk-stone-dark">
          {notes.length === 0
            ? 'Nenhuma anotação de treino registrada para este aluno.'
            : 'Nenhuma anotação encontrada para a categoria selecionada.'}
        </p>
      ) : (
        <ol className="space-y-3">
          {filteredNotes.map((note) => {
            const isConfirmingDelete = confirmDeleteId === note.id
            const isDeleting = deletingId === note.id

            return (
              <li
                key={note.id}
                className="rounded-[4px] border border-mk-hairline/80 bg-mk-alabaster/35 p-4 dark:border-white/10 dark:bg-mk-elevated/60"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-[3px] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-black shadow-2xs dark:bg-mk-charcoal dark:text-mk-ivory">
                        <Calendar
                          className="h-3 w-3 text-mk-gold-text dark:text-mk-gold"
                          aria-hidden="true"
                        />
                        {formatDateBR(note.sessionDate)}
                      </span>
                      <span
                        className={`rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${CATEGORY_BADGE_CLASSES[note.category]}`}
                      >
                        {TRAINING_NOTE_CATEGORY_LABELS[note.category]}
                      </span>
                    </div>
                    <h4 className="font-serif text-base font-semibold text-black dark:text-mk-ivory">
                      {note.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(note)}
                      aria-label={`Editar anotação ${note.title}`}
                      className="inline-flex items-center gap-1 rounded-[3px] border border-mk-hairline bg-white px-2.5 py-1 text-[11px] font-semibold text-mk-stone transition hover:border-black hover:text-black dark:border-white/15 dark:bg-mk-charcoal dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Editar</span>
                    </button>

                    {allowDelete &&
                      (isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => {
                              void onDeleteNote(note.id).finally(() => setConfirmDeleteId(null))
                            }}
                            className="inline-flex items-center gap-1 rounded-[3px] bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isDeleting ? 'Excluindo...' : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex items-center rounded-[3px] border border-mk-hairline bg-white px-2 py-1 text-[11px] font-semibold text-mk-stone hover:text-black dark:border-white/15 dark:bg-mk-charcoal dark:text-mk-stone-dark"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(note.id)}
                          aria-label={`Excluir anotação ${note.title}`}
                          className="inline-flex items-center gap-1 rounded-[3px] border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800/50 dark:bg-mk-charcoal dark:text-rose-300 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      ))}
                  </div>
                </div>

                <p className="mt-2.5 whitespace-pre-line rounded-[3px] bg-white px-3 py-2.5 text-xs leading-relaxed text-black dark:bg-mk-charcoal dark:text-mk-ivory">
                  {note.notes}
                </p>

                <p className="mt-2 text-[10px] text-mk-stone dark:text-mk-stone-dark">
                  Registrado{note.createdByName ? ` por ${note.createdByName}` : ''} em{' '}
                  {formatDateTimeBR(note.createdAt)}
                </p>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
