import type { Dispatch, SetStateAction } from 'react'
import { Loader2, Search } from 'lucide-react'
import {
  GENDER_LABELS,
  type Gender,
  type PublicRegistrationPayload,
} from '../../types/anamnesis'
import { formatPhone } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS, READONLY_INPUT_CLASS } from './wizardConfig'

interface Step1PersonalDataProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
  computedAge: number | null
  cepLoading: boolean
  onZipCodeChange: (rawZip: string) => void
}

export function Step1PersonalData({
  form,
  setForm,
  computedAge,
  cepLoading,
  onZipCodeChange,
}: Step1PersonalDataProps) {
  return (
    <div className="mt-5 space-y-4">
      <div>
        <label className={LABEL_CLASS}>Nome completo *</label>
        <input
          type="text"
          value={form.personalData.fullName}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              personalData: { ...prev.personalData, fullName: e.target.value },
            }))
          }
          placeholder="Seu nome completo"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={LABEL_CLASS}>Data de nascimento *</label>
          <input
            type="date"
            value={form.personalData.birthDate}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                personalData: { ...prev.personalData, birthDate: e.target.value },
              }))
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Idade</label>
          <input
            type="text"
            readOnly
            value={computedAge !== null ? `${computedAge} anos` : 'Automática'}
            className={READONLY_INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Sexo *</label>
          <select
            value={form.personalData.gender}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                personalData: { ...prev.personalData, gender: e.target.value as Gender },
              }))
            }
            className={INPUT_CLASS}
          >
            {(Object.keys(GENDER_LABELS) as Gender[]).map((key) => (
              <option key={key} value={key}>
                {GENDER_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Telefone / WhatsApp *</label>
          <input
            type="tel"
            inputMode="tel"
            value={form.personalData.phone}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                personalData: { ...prev.personalData, phone: formatPhone(e.target.value) },
              }))
            }
            placeholder="(11) 99999-8888"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>E-mail (opcional)</label>
          <input
            type="email"
            value={form.personalData.email ?? ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                personalData: {
                  ...prev.personalData,
                  email: e.target.value.trim() ? e.target.value : null,
                },
              }))
            }
            placeholder="voce@email.com"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="border-t border-mk-hairline pt-5 dark:border-white/10">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
          Endereço Residencial
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>CEP *</label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={form.personalData.address.zipCode}
                onChange={(e) => onZipCodeChange(e.target.value)}
                placeholder="12970-000"
                className={`${INPUT_CLASS} pr-9`}
              />
              <div className="pointer-events-none absolute right-3 top-2.5 text-mk-stone dark:text-mk-stone-dark">
                {cepLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-mk-gold" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Endereço (Rua / Avenida) *</label>
            <input
              type="text"
              value={form.personalData.address.street}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: { ...prev.personalData.address, street: e.target.value },
                  },
                }))
              }
              placeholder="Nome da rua"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>Número *</label>
            <input
              type="text"
              value={form.personalData.address.number}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: { ...prev.personalData.address, number: e.target.value },
                  },
                }))
              }
              placeholder="123"
              className={INPUT_CLASS}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Complemento (opcional)</label>
            <input
              type="text"
              value={form.personalData.address.complement ?? ''}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: {
                      ...prev.personalData.address,
                      complement: e.target.value || null,
                    },
                  },
                }))
              }
              placeholder="Apto, bloco, casa..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className={LABEL_CLASS}>Bairro *</label>
            <input
              type="text"
              value={form.personalData.address.neighborhood}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: { ...prev.personalData.address, neighborhood: e.target.value },
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Cidade *</label>
            <input
              type="text"
              value={form.personalData.address.city}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: { ...prev.personalData.address, city: e.target.value },
                  },
                }))
              }
              placeholder="Piracaia"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Estado (UF) *</label>
            <input
              type="text"
              maxLength={2}
              value={form.personalData.address.state}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  personalData: {
                    ...prev.personalData,
                    address: {
                      ...prev.personalData.address,
                      state: e.target.value.toUpperCase(),
                    },
                  },
                }))
              }
              placeholder="SP"
              className={`${INPUT_CLASS} uppercase`}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
