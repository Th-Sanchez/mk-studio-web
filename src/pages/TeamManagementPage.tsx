import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, CircleDollarSign, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import {
  USER_ROLE_LABELS,
  clearLocalSession,
  getStoredAdminUser,
  type UserRole,
} from '../services/authService'
import { formatCurrencyBRL } from '../services/billingService'
import { listTrainingSessions, type TrainingSessionItem } from '../services/scheduleService'
import {
  createTeamUser,
  listTeamUsers,
  updateTeamUser,
  type TeamUser,
} from '../services/userService'
import { InstructorPayoutsTab } from './team/InstructorPayoutsTab'

type TeamTab = 'members' | 'payouts'

const INPUT_CLASS =
  'w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold'

const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted'

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getCurrentWeekBounds(): { from: string; to: string } {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday)
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  return {
    from: toIsoDate(monday),
    to: toIsoDate(sunday),
  }
}

export function TeamManagementPage() {
  const navigate = useNavigate()
  const currentUser = getStoredAdminUser()
  const weekBounds = useMemo(() => getCurrentWeekBounds(), [])

  const [activeTab, setActiveTab] = useState<TeamTab>('members')
  const [users, setUsers] = useState<TeamUser[]>([])
  const [sessions, setSessions] = useState<TrainingSessionItem[]>([])
  const [loaded, setLoaded] = useState(false)
  const loading = !loaded

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('INSTRUCTOR')
  const [creating, setCreating] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadTeamData() {
      try {
        const [usersList, weekSessions] = await Promise.all([
          listTeamUsers(),
          listTrainingSessions({ from: weekBounds.from, to: weekBounds.to }).catch(
            () => [] as TrainingSessionItem[],
          ),
        ])
        if (!active) return
        setUsers(usersList)
        setSessions(weekSessions)
        setErrorMessage(null)
      } catch (err) {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os usuários da equipe.',
        )
      } finally {
        if (active) setLoaded(true)
      }
    }

    void loadTeamData()
    return () => {
      active = false
    }
  }, [weekBounds.from, weekBounds.to, navigate])

  const sessionCountByInstructorId = useMemo(() => {
    const map = new Map<string, number>()
    for (const session of sessions) {
      if (session.status === 'CANCELED' || !session.instructorId) continue
      map.set(session.instructorId, (map.get(session.instructorId) ?? 0) + 1)
    }
    return map
  }, [sessions])

  const teamStats = useMemo(() => {
    let activeMembers = 0
    let instructorsCount = 0
    for (const member of users) {
      if (member.active) activeMembers++
      if (member.role === 'INSTRUCTOR' && member.active) instructorsCount++
    }
    const weeklySessionsCount = sessions.filter((s) => s.status !== 'CANCELED').length
    return { activeMembers, instructorsCount, weeklySessionsCount }
  }, [users, sessions])

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    setCreating(true)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const created = await createTeamUser({
        name,
        email,
        password,
        role,
      })
      setUsers((prev) => [...prev, created])
      setName('')
      setEmail('')
      setPassword('')
      setRole('INSTRUCTOR')
      setFeedbackMessage(`Usuário "${created.name}" adicionado à equipe.`)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível cadastrar o membro da equipe.',
      )
    } finally {
      setCreating(false)
    }
  }

  async function handleUpdateRole(target: TeamUser, nextRole: UserRole) {
    if (nextRole === target.role) return
    setUpdatingId(target.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const updated = await updateTeamUser(target.id, { role: nextRole })
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)))
      setFeedbackMessage(
        `Papel de "${updated.name}" atualizado para ${USER_ROLE_LABELS[updated.role]}.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o papel do usuário.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleToggleActive(target: TeamUser) {
    setUpdatingId(target.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const updated = await updateTeamUser(target.id, { active: !target.active })
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)))
      setFeedbackMessage(
        updated.active
          ? `Acesso de "${updated.name}" reativado.`
          : `Acesso de "${updated.name}" desativado.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível alterar o status do usuário.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <AppShell
      breadcrumb="Painel › Equipe"
      title="Gestão da equipe"
      subtitle="Instrutores visualizam fichas dos alunos e registram notas técnicas, sem editar dados cadastrais, excluir registros ou exportar dados."
    >
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Seções de gestão da equipe"
          className="flex items-center gap-6 border-b border-mk-rule dark:border-mk-dark-rule"
        >
          <button
            id="tab-membros"
            type="button"
            role="tab"
            aria-selected={activeTab === 'members'}
            aria-controls="panel-membros"
            onClick={() => setActiveTab('members')}
            className={`relative -mb-[1px] flex items-center gap-2 border-b-2 px-1 py-3 text-sm transition ${
              activeTab === 'members'
                ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
                : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Membros da Equipe</span>
          </button>

          <button
            id="tab-repasses"
            type="button"
            role="tab"
            aria-selected={activeTab === 'payouts'}
            aria-controls="panel-repasses"
            onClick={() => setActiveTab('payouts')}
            className={`relative -mb-[1px] flex items-center gap-2 border-b-2 px-1 py-3 text-sm transition ${
              activeTab === 'payouts'
                ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
                : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
            }`}
          >
            <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
            <span>Repasses &amp; Fechamento</span>
          </button>
        </div>

        {activeTab === 'payouts' ? (
          <InstructorPayoutsTab
            onRuleUpdated={() => {
              void listTeamUsers()
                .then((list) => setUsers(list))
                .catch(() => {})
            }}
          />
        ) : (
          <div id="panel-membros" role="tabpanel" aria-labelledby="tab-membros" className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-mk-crimson/30 bg-mk-crimson/5 px-4 py-3 text-sm text-mk-crimson dark:border-mk-crimson/40 dark:bg-mk-crimson/10"
          >
            {errorMessage}
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            className="rounded-xl border border-mk-emerald/30 bg-mk-emerald/5 px-4 py-3 text-sm text-mk-emerald dark:border-mk-emerald/40 dark:bg-mk-emerald/10"
          >
            {feedbackMessage}
          </div>
        )}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-emerald" aria-hidden="true" />
              <span>Membros ativos</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {teamStats.activeMembers}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-gold" aria-hidden="true" />
              <span>Instrutores</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {teamStats.instructorsCount}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-ink/30 dark:bg-mk-ivory/40" aria-hidden="true" />
              <span>Sessões na semana</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {teamStats.weeklySessionsCount}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="mb-4 flex items-center gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
            <UserPlus className="h-4 w-4 text-mk-gold" aria-hidden="true" />
            <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
              Novo membro da equipe
            </h3>
          </div>

          <form onSubmit={handleCreateUser} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="team-user-name" className={LABEL_CLASS}>
                Nome completo
              </label>
              <input
                id="team-user-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Camila Souza"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="team-user-email" className={LABEL_CLASS}>
                E-mail
              </label>
              <input
                id="team-user-email"
                type="email"
                required
                maxLength={180}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="instrutor@mkstudio.local"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="team-user-role" className={LABEL_CLASS}>
                Papel
              </label>
              <select
                id="team-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={INPUT_CLASS}
              >
                <option value="INSTRUCTOR">Instrutor</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>

            <div>
              <label htmlFor="team-user-password" className={LABEL_CLASS}>
                Senha temporária
              </label>
              <input
                id="team-user-password"
                type="password"
                required
                minLength={8}
                maxLength={120}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres (letras e números)"
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
              >
                <UserPlus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                <span>{creating ? 'Adicionando...' : 'Adicionar membro'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="mb-4 flex items-center gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
            <Users className="h-4 w-4 text-mk-gold" aria-hidden="true" />
            <h3 className="font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
              Usuários cadastrados
            </h3>
          </div>

          {loading ? (
            <p className="text-sm text-mk-muted dark:text-mk-dark-muted">
              Carregando equipe...
            </p>
          ) : users.length === 0 ? (
            <p className="text-sm text-mk-muted dark:text-mk-dark-muted">
              Nenhum usuário encontrado.
            </p>
          ) : (
            <div className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
              {users.map((member) => {
                const isSelf = currentUser?.id === member.id
                const isBusy = updatingId === member.id
                const weeklyCount = sessionCountByInstructorId.get(member.id) ?? 0
                const sessionLabel =
                  weeklyCount === 1
                    ? '1 sessão na semana'
                    : `${weeklyCount} sessões na semana`

                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-medium text-mk-ink dark:text-mk-ivory">
                          {member.name}
                        </span>
                        {isSelf && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-mk-gold/40 bg-mk-gold/10 px-2 py-0.5 text-[10px] font-medium text-mk-gold-text dark:text-mk-gold">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            <span>Você</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-mk-rule bg-mk-surface/50 px-2 py-0.5 text-[11px] font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              member.active ? 'bg-mk-emerald' : 'bg-mk-muted/60'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{member.active ? 'Ativo' : 'Inativo'}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mk-muted dark:text-mk-dark-muted">
                        <span>{member.email}</span>
                        <span>·</span>
                        <span className="font-mono">{sessionLabel}</span>
                        {member.payoutModel === 'FIXED_PER_SESSION' && member.payoutFixedCents ? (
                          <>
                            <span>·</span>
                            <span className="font-mono text-mk-gold-text dark:text-mk-gold">
                              {formatCurrencyBRL(member.payoutFixedCents)}/sessão
                            </span>
                          </>
                        ) : member.payoutModel === 'PERCENTAGE' && member.payoutPercentage != null ? (
                          <>
                            <span>·</span>
                            <span className="font-mono text-mk-gold-text dark:text-mk-gold">
                              {Number(member.payoutPercentage).toFixed(1).replace('.', ',')}% comissão
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/agenda?instructorId=${member.id}`}
                        aria-label={`Ver agenda de ${member.name}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
                      >
                        <span>Ver na agenda</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                      </Link>

                      <select
                        aria-label={`Papel de ${member.name}`}
                        value={member.role}
                        disabled={isSelf || isBusy}
                        onChange={(e) =>
                          handleUpdateRole(member, e.target.value as UserRole)
                        }
                        className="h-8 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                      >
                        <option value="ADMIN">Administrador</option>
                        <option value="INSTRUCTOR">Instrutor</option>
                      </select>

                      <button
                        type="button"
                        disabled={isSelf || isBusy}
                        onClick={() => handleToggleActive(member)}
                        className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink transition hover:border-mk-ink disabled:opacity-50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
                      >
                        {member.active ? 'Desativar' : 'Reativar'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
          </div>
        )}
      </div>
    </AppShell>
  )
}
