import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Loader2,
  LogOut,
  QrCode,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import {
  fetchCurrentStudentSession,
  getStoredStudentProfile,
  logoutStudent,
  type StudentPortalProfile,
} from '../services/studentPortalAuthService'
import {
  fetchStudentBilling,
  fetchStudentEvolution,
  fetchStudentSchedule,
  fetchStudentWorkouts,
  type StudentBillingResponse,
  type StudentEvolutionResponse,
  type StudentScheduleResponse,
  type StudentSessionRequestItem,
  type StudentWorkoutCompletion,
  type StudentWorkoutsResponse,
} from '../services/studentPortalService'
import { StudentBillingTab } from './student-portal/StudentBillingTab'
import { StudentEvolutionTab } from './student-portal/StudentEvolutionTab'
import { StudentScheduleTab } from './student-portal/StudentScheduleTab'
import { StudentWorkoutsTab } from './student-portal/StudentWorkoutsTab'

type PortalTab = 'workouts' | 'schedule' | 'evolution' | 'billing'

const PORTAL_TABS: Array<{ id: PortalTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'workouts', label: 'Treino', icon: Dumbbell },
  { id: 'schedule', label: 'Agenda', icon: CalendarDays },
  { id: 'evolution', label: 'Evolução', icon: Activity },
  { id: 'billing', label: 'Pix', icon: QrCode },
]

export function StudentPortalPage() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentPortalProfile | null>(() =>
    getStoredStudentProfile(),
  )
  const [activeTab, setActiveTab] = useState<PortalTab>('workouts')
  const [loadingTab, setLoadingTab] = useState<PortalTab | null>(null)
  const [tabError, setTabError] = useState<string | null>(null)

  const [workoutsData, setWorkoutsData] = useState<StudentWorkoutsResponse | null>(null)
  const [scheduleData, setScheduleData] = useState<StudentScheduleResponse | null>(null)
  const [evolutionData, setEvolutionData] = useState<StudentEvolutionResponse | null>(null)
  const [billingData, setBillingData] = useState<StudentBillingResponse | null>(null)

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

  useEffect(() => {
    const alreadyLoaded =
      (activeTab === 'workouts' && workoutsData !== null) ||
      (activeTab === 'schedule' && scheduleData !== null) ||
      (activeTab === 'evolution' && evolutionData !== null) ||
      (activeTab === 'billing' && billingData !== null)

    if (alreadyLoaded) {
      return
    }

    let active = true
    Promise.resolve()
      .then(() => {
        if (!active) return
        setLoadingTab(activeTab)
        setTabError(null)
        if (activeTab === 'workouts') return fetchStudentWorkouts().then((d) => active && setWorkoutsData(d))
        if (activeTab === 'schedule') return fetchStudentSchedule().then((d) => active && setScheduleData(d))
        if (activeTab === 'evolution') return fetchStudentEvolution().then((d) => active && setEvolutionData(d))
        return fetchStudentBilling().then((d) => active && setBillingData(d))
      })
      .catch((err) => {
        if (!active) return
        setTabError(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar os dados desta seção.',
        )
      })
      .finally(() => {
        if (active) setLoadingTab(null)
      })

    return () => {
      active = false
    }
  }, [activeTab, workoutsData, scheduleData, evolutionData, billingData])

  function handleWorkoutCompleted(completion: StudentWorkoutCompletion) {
    setWorkoutsData((prev) =>
      prev
        ? { ...prev, recentCompletions: [completion, ...prev.recentCompletions] }
        : prev,
    )
  }

  function handleSessionRequestCreated(sessionId: string, req: StudentSessionRequestItem) {
    setScheduleData((prev) =>
      prev
        ? {
            ...prev,
            upcomingSessions: prev.upcomingSessions.map((s) =>
              s.id === sessionId ? { ...s, canRequestChange: false, activeRequest: req } : s,
            ),
          }
        : prev,
    )
  }

  async function handleLogout() {
    await logoutStudent()
    navigate('/aluno/acesso', { replace: true })
  }

  const firstName = student?.fullName?.trim().split(/\s+/)[0] || 'Aluno'

  return (
    <div className="min-h-screen bg-mk-paper pb-20 text-mk-ink transition-colors sm:pb-8 dark:bg-mk-dark-bg dark:text-mk-ivory">
      <header className="sticky top-0 z-30 border-b border-mk-rule bg-white/95 backdrop-blur dark:border-mk-dark-rule dark:bg-mk-dark-surface/95">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-mk-gold-text dark:text-mk-gold">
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

        <nav
          aria-label="Seções do Portal do Aluno"
          className="mx-auto hidden max-w-4xl gap-1 px-6 pb-3 sm:flex"
        >
          {PORTAL_TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition ${
                  active
                    ? 'bg-mk-ink text-white dark:bg-mk-ivory dark:text-mk-ink'
                    : 'text-mk-muted hover:bg-mk-surface hover:text-mk-ink dark:text-mk-dark-muted dark:hover:bg-mk-dark-elevated dark:hover:text-mk-ivory'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-mk-gold' : ''}`} aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mk-rule bg-white px-5 py-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div>
            <h2 className="font-display text-xl font-medium tracking-tight">
              Olá, {firstName}
            </h2>
            <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
              {student?.planName ? `Plano: ${student.planName}` : 'Seu espaço exclusivo no MK STUDIO'}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wide text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
            {student?.status === 'ACTIVE' ? 'Ativo' : 'Em análise'}
          </span>
        </section>

        {tabError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {tabError}
          </div>
        )}

        {loadingTab === activeTab ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 rounded-2xl border border-mk-rule bg-white py-12 text-xs text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted"
          >
            <Loader2 className="h-4 w-4 animate-spin text-mk-gold" aria-hidden="true" />
            Carregando...
          </div>
        ) : (
          <>
            {activeTab === 'workouts' && workoutsData && (
              <StudentWorkoutsTab
                data={workoutsData}
                onCompleted={handleWorkoutCompleted}
              />
            )}
            {activeTab === 'schedule' && scheduleData && (
              <StudentScheduleTab
                data={scheduleData}
                onRequestCreated={handleSessionRequestCreated}
              />
            )}
            {activeTab === 'evolution' && evolutionData && (
              <StudentEvolutionTab data={evolutionData} />
            )}
            {activeTab === 'billing' && billingData && (
              <StudentBillingTab data={billingData} />
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Navegação mobile do Portal do Aluno"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-mk-rule bg-white/95 backdrop-blur sm:hidden dark:border-mk-dark-rule dark:bg-mk-dark-surface/95"
      >
        {PORTAL_TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                active
                  ? 'text-mk-ink dark:text-mk-ivory'
                  : 'text-mk-muted dark:text-mk-dark-muted'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-mk-gold' : ''}`} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
