import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { Loader2, Pencil, Phone, Save, Trash2, X } from 'lucide-react'
import {
  GENDER_LABELS,
  type Gender,
  type StudentDetail,
  type UpdateStudentPayload,
} from '../../types/anamnesis'
import { formatPhone, formatZipCode } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './constants'

interface PersonalTabProps {
  student: StudentDetail
  studentForm: UpdateStudentPayload
  editing: boolean
  saving: boolean
  deleting: boolean
  onToggleEdit: () => void
  onChange: Dispatch<SetStateAction<UpdateStudentPayload | null>>
  onSubmit: (e: FormEvent) => void
  onDelete: () => void
  readOnly?: boolean
}

export function PersonalTab({
  student,
  studentForm,
  editing,
  saving,
  deleting,
  onToggleEdit,
  onChange,
  onSubmit,
  onDelete,
  readOnly = false,
}: PersonalTabProps) {
  return (
    <div className="rounded-[4px] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
      <div className="flex items-center justify-between gap-2 border-b border-mk-hairline pb-4 dark:border-white/10">
        <h3 className="font-serif text-lg font-semibold text-black dark:text-mk-ivory">
          Dados Pessoais, Endereço e Emergência
        </h3>
        {!readOnly && (
          <button
            type="button"
            aria-expanded={editing}
            onClick={onToggleEdit}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-mk-hairline px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black dark:border-white/15 dark:text-mk-ivory dark:hover:border-mk-gold"
          >
            {editing ? (
              <>
                <X className="h-3.5 w-3.5" />
                Cancelar
              </>
            ) : (
              <>
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </>
            )}
          </button>
        )}
      </div>

      {!readOnly && editing ? (
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-student-full-name" className={LABEL_CLASS}>
                Nome completo
              </label>
              <input
                id="edit-student-full-name"
                type="text"
                required
                value={studentForm.fullName}
                onChange={(e) =>
                  onChange((prev) => prev && { ...prev, fullName: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="edit-student-phone" className={LABEL_CLASS}>
                WhatsApp
              </label>
              <input
                id="edit-student-phone"
                type="tel"
                required
                value={studentForm.phone}
                onChange={(e) =>
                  onChange((prev) => prev && { ...prev, phone: formatPhone(e.target.value) })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="edit-student-birth-date" className={LABEL_CLASS}>
                Data de nascimento
              </label>
              <input
                id="edit-student-birth-date"
                type="date"
                required
                value={studentForm.birthDate}
                onChange={(e) =>
                  onChange((prev) => prev && { ...prev, birthDate: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="edit-student-gender" className={LABEL_CLASS}>
                Sexo
              </label>
              <select
                id="edit-student-gender"
                value={studentForm.gender}
                onChange={(e) =>
                  onChange((prev) => prev && { ...prev, gender: e.target.value as Gender })
                }
                className={INPUT_CLASS}
              >
                {(Object.keys(GENDER_LABELS) as Gender[]).map((g) => (
                  <option key={g} value={g}>
                    {GENDER_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 border-t border-mk-hairline pt-4 sm:grid-cols-3 dark:border-white/10">
            <div>
              <label htmlFor="edit-student-emergency-name" className={LABEL_CLASS}>
                Contato de emergência
              </label>
              <input
                id="edit-student-emergency-name"
                type="text"
                required
                value={studentForm.emergencyContact.fullName}
                onChange={(e) =>
                  onChange(
                    (prev) =>
                      prev && {
                        ...prev,
                        emergencyContact: {
                          ...prev.emergencyContact,
                          fullName: e.target.value,
                        },
                      },
                  )
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="edit-student-emergency-relationship" className={LABEL_CLASS}>
                Parentesco
              </label>
              <input
                id="edit-student-emergency-relationship"
                type="text"
                required
                value={studentForm.emergencyContact.relationship}
                onChange={(e) =>
                  onChange(
                    (prev) =>
                      prev && {
                        ...prev,
                        emergencyContact: {
                          ...prev.emergencyContact,
                          relationship: e.target.value,
                        },
                      },
                  )
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="edit-student-emergency-phone" className={LABEL_CLASS}>
                Telefone emergência
              </label>
              <input
                id="edit-student-emergency-phone"
                type="tel"
                required
                value={studentForm.emergencyContact.phone}
                onChange={(e) =>
                  onChange(
                    (prev) =>
                      prev && {
                        ...prev,
                        emergencyContact: {
                          ...prev.emergencyContact,
                          phone: formatPhone(e.target.value),
                        },
                      },
                  )
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-[4px] bg-mk-gold px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-black hover:bg-mk-gold-hover disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Salvar alterações
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-4 text-sm text-black dark:text-mk-ivory">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-mk-stone dark:text-mk-stone-dark">E-mail</p>
              <p className="font-medium">{student.email || 'Não informado'}</p>
            </div>
            <div>
              <p className="text-xs text-mk-stone dark:text-mk-stone-dark">WhatsApp</p>
              <p className="font-medium">{formatPhone(student.phone)}</p>
            </div>
          </div>

          <div className="border-t border-mk-hairline pt-3 dark:border-white/10">
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">Endereço</p>
            <p className="mt-0.5 font-medium">
              {student.address.street}, {student.address.number}
              {student.address.complement ? ` — ${student.address.complement}` : ''}
            </p>
            <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
              {student.address.neighborhood} • {student.address.city}/{student.address.state} • CEP{' '}
              {formatZipCode(student.address.zipCode)}
            </p>
          </div>

          <div className="rounded-[4px] border border-rose-300 bg-rose-50/70 p-3.5 dark:border-rose-800/60 dark:bg-rose-950/35">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-800 dark:text-rose-300">
              Contato de Emergência
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-black dark:text-mk-ivory">
                  {student.emergencyContact.fullName} ({student.emergencyContact.relationship})
                </p>
                <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
                  {formatPhone(student.emergencyContact.phone)}
                </p>
              </div>
              <a
                href={`tel:${student.emergencyContact.phone}`}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-rose-600 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-rose-700"
              >
                <Phone className="h-3.5 w-3.5" />
                Ligar
              </a>
            </div>
          </div>

          {!readOnly && (
            <div className="border-t border-mk-hairline pt-4 dark:border-white/10">
              <button
                type="button"
                disabled={deleting}
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-800/60 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Excluindo...' : 'Excluir cadastro do aluno'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
