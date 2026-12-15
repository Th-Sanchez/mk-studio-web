import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, LogOut, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import {
  USER_ROLE_LABELS,
  clearLocalSession,
  getStoredAdminUser,
  logoutAdmin,
  type UserRole,
} from '../services/authService'
import {
  createTeamUser,
  listTeamUsers,
  updateTeamUser,
  type TeamUser,
} from '../services/userService'

export function TeamManagementPage() {
  const navigate = useNavigate()
  const currentUser = getStoredAdminUser()

  const [users, setUsers] = useState<TeamUser[]>([])
  const [loading, setLoading] = useState(true)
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

    async function loadUsers() {
      setLoading(true)
      setErrorMessage(null)
      try {
        const list = await listTeamUsers()
        if (active) {
          setUsers(list)
        }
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
        if (active) setLoading(false)
      }
    }

    loadUsers()
    return () => {
      active = false
    }
  }, [navigate])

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
    <div className="min-h-screen bg-mk-canvas text-black dark:bg-mk-ink dark:text-mk-ivory">
      <header className="sticky top-0 z-20 border-b border-mk-hairline bg-white/95 backdrop-blur dark:border-white/10 dark:bg-mk-surface/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/alunos"
              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-mk-hairline bg-white px-3 text-xs font-bold uppercase tracking-[0.12em] text-black hover:border-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Alunos</span>
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold leading-none tracking-[0.12em] text-black dark:text-mk-ivory">
                MK STUDIO
              </h1>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-mk-gold-text dark:text-mk-gold">
                {currentUser?.name || 'Administração'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => {
                void logoutAdmin()
                navigate('/login', { replace: true })
              }}
              title="Sair"
              aria-label="Sair"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-mk-hairline bg-white text-mk-stone hover:border-black hover:text-black dark:border-white/15 dark:bg-mk-elevated dark:text-mk-stone-dark dark:hover:border-mk-gold dark:hover:text-mk-ivory"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-mk-gold-text dark:text-mk-gold">
            Administração do Estúdio
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-black sm:text-3xl dark:text-mk-ivory">
            Gestão da Equipe
          </h2>
          <p className="mt-1 text-sm text-mk-stone dark:text-mk-stone-dark">
            Instrutores visualizam fichas dos alunos e registram notas de acompanhamento técnico, sem editar dados cadastrais, excluir registros ou exportar dados.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-[4px] border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200"
          >
            {errorMessage}
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            className="rounded-[4px] border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            {feedbackMessage}
          </div>
        )}

        <section className="rounded-[6px] border border-mk-hairline bg-white p-5 dark:border-white/10 dark:bg-mk-surface">
          <div className="mb-4 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
              Novo membro da equipe
            </h3>
          </div>

          <form onSubmit={handleCreateUser} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="team-user-name"
                className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
              >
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
                className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="team-user-email"
                className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
              >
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
                className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="team-user-role"
                className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
              >
                Papel
              </label>
              <select
                id="team-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
              >
                <option value="INSTRUCTOR">Instrutor</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="team-user-password"
                className="block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark"
              >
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
                className="w-full rounded-[4px] border border-mk-hairline bg-white px-3 py-2 text-sm text-black focus:border-mk-gold focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-mk-gold px-4 text-xs font-bold uppercase tracking-[0.14em] text-black transition hover:bg-mk-gold-hover disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {creating ? 'Adicionando...' : 'Adicionar membro'}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-[6px] border border-mk-hairline bg-white p-5 dark:border-white/10 dark:bg-mk-surface">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-mk-gold-text dark:text-mk-gold" />
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-black dark:text-mk-ivory">
              Usuários cadastrados
            </h3>
          </div>

          {loading ? (
            <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
              Carregando equipe...
            </p>
          ) : users.length === 0 ? (
            <p className="text-sm text-mk-stone dark:text-mk-stone-dark">
              Nenhum usuário encontrado.
            </p>
          ) : (
            <div className="divide-y divide-mk-hairline dark:divide-white/10">
              {users.map((member) => {
                const isSelf = currentUser?.id === member.id
                const isBusy = updatingId === member.id

                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-black dark:text-mk-ivory">
                          {member.name}
                        </span>
                        {isSelf && (
                          <span className="inline-flex items-center gap-1 rounded-[3px] border border-mk-gold/40 bg-mk-gold/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-mk-gold-text dark:text-mk-gold">
                            <ShieldCheck className="h-3 w-3" />
                            Você
                          </span>
                        )}
                        <span
                          className={`rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                            member.active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-mk-stone-dark'
                          }`}
                        >
                          {member.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      <p className="text-xs text-mk-stone dark:text-mk-stone-dark">
                        {member.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Papel de ${member.name}`}
                        value={member.role}
                        disabled={isSelf || isBusy}
                        onChange={(e) =>
                          handleUpdateRole(member, e.target.value as UserRole)
                        }
                        className="h-9 rounded-[4px] border border-mk-hairline bg-white px-2.5 text-xs font-semibold text-black disabled:opacity-50 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory"
                      >
                        <option value="ADMIN">Administrador</option>
                        <option value="INSTRUCTOR">Instrutor</option>
                      </select>

                      <button
                        type="button"
                        disabled={isSelf || isBusy}
                        onClick={() => handleToggleActive(member)}
                        className="inline-flex h-9 items-center rounded-[4px] border border-mk-hairline bg-white px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-black hover:border-black disabled:opacity-50 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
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
      </main>
    </div>
  )
}
