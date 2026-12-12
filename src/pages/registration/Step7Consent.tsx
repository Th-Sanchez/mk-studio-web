import type { Dispatch, SetStateAction } from 'react'
import { SignaturePad } from '../../components/SignaturePad'
import type { PublicRegistrationPayload, TermsResponse } from '../../types/anamnesis'
import { INPUT_CLASS, LABEL_CLASS, READONLY_INPUT_CLASS } from './wizardConfig'

interface Step7ConsentProps {
  form: PublicRegistrationPayload
  setForm: Dispatch<SetStateAction<PublicRegistrationPayload>>
  terms: TermsResponse
}

export function Step7Consent({ form, setForm, terms }: Step7ConsentProps) {
  return (
    <div className="mt-5 space-y-5">
      <div className="rounded-[4px] border border-mk-hairline bg-mk-alabaster p-4 dark:border-white/12 dark:bg-mk-elevated">
        <h3 className="font-serif text-sm font-semibold uppercase tracking-[0.08em] text-black dark:text-mk-gold">
          {terms.title}
        </h3>
        <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-mk-stone sm:text-sm dark:text-mk-ivory/85">
          {terms.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="reg-terms-accepted"
          className="flex cursor-pointer items-start gap-3 rounded-[4px] border border-mk-hairline p-3.5 hover:border-black dark:border-white/15 dark:hover:border-mk-gold"
        >
          <input
            id="reg-terms-accepted"
            type="checkbox"
            checked={form.consent.termsAccepted}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                consent: { ...prev.consent, termsAccepted: e.target.checked },
              }))
            }
            className="mt-0.5 h-5 w-5 rounded-[2px] border-mk-hairline accent-black dark:accent-mk-gold"
          />
          <span className="text-sm text-black dark:text-mk-ivory">
            {terms.termsAcceptanceLabel}
          </span>
        </label>

        <label
          htmlFor="reg-lgpd-accepted"
          className="flex cursor-pointer items-start gap-3 rounded-[4px] border border-mk-hairline p-3.5 hover:border-black dark:border-white/15 dark:hover:border-mk-gold"
        >
          <input
            id="reg-lgpd-accepted"
            type="checkbox"
            checked={form.consent.lgpdConsentAccepted}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                consent: { ...prev.consent, lgpdConsentAccepted: e.target.checked },
              }))
            }
            className="mt-0.5 h-5 w-5 rounded-[2px] border-mk-hairline accent-black dark:accent-mk-gold"
          />
          <span className="text-sm text-black dark:text-mk-ivory">{terms.lgpdConsentLabel}</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="reg-signer-name" className={LABEL_CLASS}>
            Nome completo do aluno (ou responsável legal) *
          </label>
          <input
            id="reg-signer-name"
            type="text"
            value={form.consent.signerName}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                consent: { ...prev.consent, signerName: e.target.value },
              }))
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="reg-fill-date" className={LABEL_CLASS}>
            Data do preenchimento
          </label>
          <input
            id="reg-fill-date"
            type="text"
            readOnly
            value={new Date().toLocaleDateString('pt-BR')}
            className={READONLY_INPUT_CLASS}
          />
        </div>
      </div>

      <SignaturePad
        value={form.consent.signatureImage}
        onChange={(dataUrl) =>
          setForm((prev) => ({
            ...prev,
            consent: { ...prev.consent, signatureImage: dataUrl },
          }))
        }
      />
    </div>
  )
}
