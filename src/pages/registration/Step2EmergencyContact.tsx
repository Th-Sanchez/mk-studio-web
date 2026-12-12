import type { Dispatch, SetStateAction } from 'react'
import type { PublicRegistrationPayload } from '../../types/anamnesis'
import { formatPhone } from '../../utils/formatters'
import { INPUT_CLASS, LABEL_CLASS } from './wizardConfig'

interface StepProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
}

export function Step2EmergencyContact({ form, setForm }: StepProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
        Informe alguém de confiança para acionarmos caso ocorra qualquer imprevisto durante o treino.
      </p>

      <div>
        <label htmlFor="reg-emergency-name" className={LABEL_CLASS}>
          Nome completo do contato de emergência *
        </label>
        <input
          id="reg-emergency-name"
          type="text"
          value={form.emergencyContact.fullName}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              emergencyContact: { ...prev.emergencyContact, fullName: e.target.value },
            }))
          }
          placeholder="Nome do familiar ou responsável"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-emergency-relationship" className={LABEL_CLASS}>
            Grau de parentesco *
          </label>
          <input
            id="reg-emergency-relationship"
            type="text"
            value={form.emergencyContact.relationship}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                emergencyContact: {
                  ...prev.emergencyContact,
                  relationship: e.target.value,
                },
              }))
            }
            placeholder="Ex.: Mãe, Cônjuge, Irmão..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="reg-emergency-phone" className={LABEL_CLASS}>
            Telefone para contato *
          </label>
          <input
            id="reg-emergency-phone"
            type="tel"
            inputMode="tel"
            value={form.emergencyContact.phone}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                emergencyContact: {
                  ...prev.emergencyContact,
                  phone: formatPhone(e.target.value),
                },
              }))
            }
            placeholder="(11) 98888-7777"
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </div>
  )
}
