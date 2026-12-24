import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, CalendarDays, Dumbbell, LogOut, QrCode } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import {
  fetchCurrentStudentSession,
  getStoredStudentProfile,
  logoutStudent,
  type StudentPortalProfile,
} from '../services/studentPortalAuthService'

export function StudentPortalPage() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentPortalProfile | null>(() =>
    getStoredStudentProfile(),
  )

  useEffect(() => {
    let active = true
    fetchCurrentStudentSession().then((resolved) => {
      if (active && resolved) {
        setStudent(resolved)
      }
    })
    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    await logoutStudent()
    navigate('/aluno/acesso', { replace: true })
  }

  const firstName = student?.fullName?.trim().split(/\s+/)[0] || 'Aluno'

  return (
    <div className="min-h-screen bg-mk-paper text-mk-ink transition-colors dark:bg-mk-dark-bg dark:text-mk-ivory">
      <header className="border-b border-mk-rule bg-white/90 backdrop-blur dark:border-mk-dark-rule dark:bg-mk-dark-surface/90">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
              Portal do Aluno
            </p>
            <h1 className="font-display text-lg font-medium tracking-tight">MK STUDIO</h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-2xl border border-mk-rule bg-white p-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
                Acesso seguro autenticado
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium tracking-tight">
                Olá, {firstName}
              </h2>
              <p className="mt-1 text-sm text-mk-muted dark:text-mk-dark-muted">
                {student?.planName ? `Plano: ${student.planName}` : 'Seu espaço exclusivo no MK STUDIO'}
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wide text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
              {student?.status === 'ACTIVE' ? 'Ativo' : 'Cadastro em análise'}
            </span>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <article className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <Dumbbell className="h-4 w-4 text-mk-gold" aria-hidden="true" />
              Ficha de Treino
            </div>
            <p className="mt-2 text-xs leading-relaxed text-mk-muted dark:text-mk-dark-muted">
              Acompanhe seus treinos A/B/C e registre a conclusão das sessões diretamente pelo celular.
            </p>
          </article>

          <article className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <CalendarDays className="h-4 w-4 text-mk-gold" aria-hidden="true" />
              Agenda de Sessões
            </div>
            <p className="mt-2 text-xs leading-relaxed text-mk-muted dark:text-mk-dark-muted">
              Visualize seus próximos horários agendados com o estúdio.
            </p>
          </article>

          <article className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <Activity className="h-4 w-4 text-mk-gold" aria-hidden="true" />
              Evolução Física
            </div>
            <p className="mt-2 text-xs leading-relaxed text-mk-muted dark:text-mk-dark-muted">
              Consulte seu histórico de peso, IMC e medidas de perimetria.
            </p>
          </article>

          <article className="rounded-2xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <QrCode className="h-4 w-4 text-mk-gold" aria-hidden="true" />
              Mensalidades Pix
            </div>
            <p className="mt-2 text-xs leading-relaxed text-mk-muted dark:text-mk-dark-muted">
              Consulte status, recibos e dados para pagamento exclusivo via Pix.
            </p>
          </article>
        </section>
      </main>
    </div>
  )
}
