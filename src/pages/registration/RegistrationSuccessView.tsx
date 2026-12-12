import { Link } from 'react-router-dom'
import { CheckCircle2, MessageCircle } from 'lucide-react'
import type { PublicRegistrationResponse } from '../../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR } from '../../utils/formatters'

export function RegistrationSuccessView({ completed }: { completed: PublicRegistrationResponse }) {
  const studioWhatsApp = import.meta.env.VITE_STUDIO_WHATSAPP_NUMBER
  const notifyUrl = studioWhatsApp
    ? buildWhatsAppUrl(
        studioWhatsApp,
        `Olá! Acabei de preencher minha ficha de anamnese online do MK STUDIO (${completed.fullName}).`,
      )
    : null

  return (
    <div className="flex min-h-screen items-center justify-center bg-mk-alabaster px-4 py-10 dark:bg-black">
      <div className="w-full max-w-md rounded-[4px] border border-mk-hairline bg-white p-7 text-center shadow-xs sm:p-9 dark:border-white/12 dark:bg-mk-charcoal">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-mk-gold/40 bg-[#FFF8E7] text-mk-gold-text dark:bg-mk-gold/15 dark:text-mk-gold">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.24em] text-mk-gold-text dark:text-mk-gold">
          MK STUDIO • Piracaia — SP
        </p>
        <h1 className="mt-2 font-serif text-2xl font-semibold text-black dark:text-mk-ivory">
          Cadastro enviado com sucesso
        </h1>
        <div className="mx-auto my-4 h-[1px] w-12 bg-mk-gold" />
        <p className="text-sm leading-relaxed text-mk-stone dark:text-mk-stone-dark">
          Obrigado, <strong className="text-black dark:text-mk-ivory">{completed.fullName}</strong>.
          Sua anamnese foi registrada com segurança no sistema do{' '}
          <strong className="text-black dark:text-mk-ivory">MK STUDIO</strong>.
        </p>
        <p className="mt-2 text-xs text-mk-stone/80 dark:text-mk-stone-dark/70">
          Data de registro: {formatDateBR(completed.signedAt)}
        </p>

        <div className="mt-7 space-y-3">
          {notifyUrl && (
            <a
              href={notifyUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-[4px] bg-emerald-600 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Avisar o personal no WhatsApp
            </a>
          )}
          <Link
            to="/"
            className="flex w-full items-center justify-center rounded-[4px] border border-black bg-white px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-black hover:bg-black hover:text-white dark:border-white/20 dark:bg-transparent dark:text-mk-ivory dark:hover:border-mk-gold"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  )
}
