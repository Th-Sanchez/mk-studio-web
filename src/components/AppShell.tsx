import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Copy,
  Download,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { usePwaInstall } from '../hooks/usePwaInstall'
import {
  getStoredAdminUser,
  isInstructorUser,
  logoutAdmin,
} from '../services/authService'
import { ChangePasswordModal } from './ChangePasswordModal'
import { ThemeToggle } from './ThemeToggle'

export interface AppShellProps {
  breadcrumb?: string
  title?: string
  titleMuted?: string
  metaBadge?: string
  subtitle?: string
  backTo?: { to: string; label: string }
  headerActions?: ReactNode
  maxWidthClass?: string
  children: ReactNode
}

interface NavItem {
  to: string
  label: string
  Icon: typeof LayoutDashboard
  matchPrefix?: string
  adminOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/painel', label: 'Início', Icon: LayoutDashboard },
  { to: '/alunos', label: 'Alunos', Icon: Users, matchPrefix: '/alunos' },
  { to: '/agenda', label: 'Agenda', Icon: Calendar },
  { to: '/financeiro', label: 'Financeiro', Icon: CircleDollarSign, adminOnly: true },
  { to: '/relatorios', label: 'Relatórios', Icon: BarChart3, adminOnly: true },
  { to: '/equipe', label: 'Equipe', Icon: UserCog, adminOnly: true },
  { to: '/governanca', label: 'Governança', Icon: ShieldCheck, adminOnly: true },
  { to: '/configuracoes', label: 'Configurações', Icon: Settings, adminOnly: true },
]

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.matchPrefix) {
    return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`)
  }
  return pathname === item.to
}

export function AppShell({
  breadcrumb,
  title,
  titleMuted,
  metaBadge,
  subtitle,
  backTo,
  headerActions,
  maxWidthClass = 'max-w-6xl',
  children,
}: AppShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const adminUser = getStoredAdminUser()
  const isInstructor = isInstructorUser(adminUser)
  const { canInstall, promptInstall } = usePwaInstall()

  const [copied, setCopied] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || !isInstructor)
  const mobilePrimaryItems = visibleNavItems.filter(
    (item) =>
      item.to !== '/equipe' &&
      item.to !== '/governanca' &&
      item.to !== '/relatorios' &&
      item.to !== '/configuracoes',
  )
  const roleShortLabel = isInstructor ? 'Instrutor' : 'Admin'

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(null), 3500)
  }

  async function handleCopyRegistrationLink() {
    const url = `${window.location.origin}/cadastro`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      showToast('Link de anamnese copiado.')
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt('Copie o link de auto-cadastro:', url)
    }
  }

  function handleLogout() {
    setMobileMenuOpen(false)
    void logoutAdmin()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-mk-paper text-mk-ink transition-colors dark:bg-mk-dark-bg dark:text-mk-ivory">
      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-mk-rule bg-mk-surface/65 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[228px] lg:flex-col dark:border-mk-dark-rule dark:bg-mk-dark-surface">
        <div className="px-5 pb-5 pt-6">
          <Link to="/painel" className="block">
            <p className="font-display text-base font-semibold tracking-[0.06em] text-mk-ink dark:text-mk-ivory">
              MK STUDIO
            </p>
            <div className="mt-1.5 h-[2px] w-10 bg-mk-gold" />
            <p className="mt-2 text-[11px] text-mk-muted dark:text-mk-dark-muted">
              {isInstructor ? 'Painel do Instrutor' : 'Piracaia — SP'}
            </p>
          </Link>
        </div>

        <nav aria-label="Navegação principal" className="flex-1 space-y-0.5 px-3">
          {visibleNavItems.map((item) => {
            const active = isNavItemActive(location.pathname, item)
            const Icon = item.Icon
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? 'bg-white font-medium text-mk-ink dark:bg-mk-dark-elevated dark:text-mk-ivory'
                    : 'font-normal text-mk-muted hover:bg-white/60 hover:text-mk-ink dark:text-mk-dark-muted dark:hover:bg-mk-dark-elevated/60 dark:hover:text-mk-ivory'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-mk-gold"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-mk-ink dark:text-mk-gold' : 'text-mk-muted dark:text-mk-dark-muted'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="px-3 pb-4">
          <button
            type="button"
            onClick={() => void handleCopyRegistrationLink()}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-mk-emerald" aria-hidden="true" />
                <span>Link copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                <span>Copiar link de cadastro</span>
              </>
            )}
          </button>
        </div>

        <div className="border-t border-mk-rule px-4 py-3.5 dark:border-mk-dark-rule">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-mk-ink dark:text-mk-ivory">
              {adminUser?.name || (isInstructor ? 'Instrutor' : 'Personal MK')}{' '}
              <span className="font-normal text-mk-muted dark:text-mk-dark-muted">
                · {roleShortLabel}
              </span>
            </p>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <ThemeToggle />

            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                aria-label="Instalar aplicativo"
                title="Instalar aplicativo"
                className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-mk-rule bg-white px-2 text-xs font-medium text-mk-ink transition hover:border-mk-ink/30 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
              >
                <Download className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                <span>Instalar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              aria-label="Alterar senha"
              title="Alterar senha"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-muted transition hover:border-mk-ink/30 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:border-white/25 dark:hover:text-mk-ivory"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              title="Sair"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-mk-rule bg-white text-mk-muted transition hover:border-mk-ink/30 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:border-white/25 dark:hover:text-mk-ivory"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="min-h-screen lg:pl-[228px]">
        <header className="sticky top-0 z-20 border-b border-mk-rule bg-mk-paper/95 backdrop-blur dark:border-mk-dark-rule dark:bg-mk-dark-bg/95">
          <div
            className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-3 px-4 py-3 sm:px-6`}
          >
            <div className="flex min-w-0 items-center gap-3">
              {backTo && (
                <Link
                  to={backTo.to}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{backTo.label}</span>
                </Link>
              )}

              <div className="min-w-0">
                {breadcrumb && (
                  <p className="truncate text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
                    {breadcrumb}
                  </p>
                )}

                {title ? (
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h1 className="truncate font-display text-lg font-medium tracking-tight text-mk-ink sm:text-xl dark:text-mk-ivory">
                      {title}
                      {titleMuted && (
                        <>
                          {' '}
                          <span className="font-normal text-mk-muted dark:text-mk-dark-muted">
                            {titleMuted}
                          </span>
                        </>
                      )}
                    </h1>
                    {metaBadge && (
                      <span className="inline-flex items-center rounded border border-mk-rule bg-mk-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                        {metaBadge}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 lg:hidden">
                    <span className="font-display text-sm font-semibold tracking-[0.06em] text-mk-ink dark:text-mk-ivory">
                      MK STUDIO
                    </span>
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-mk-gold"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {subtitle && (
                  <p className="truncate text-xs text-mk-muted dark:text-mk-dark-muted">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {headerActions && (
              <div className="flex shrink-0 items-center gap-2">{headerActions}</div>
            )}
          </div>
        </header>

        <main className={`mx-auto ${maxWidthClass} px-4 py-6 pb-24 sm:px-6 lg:pb-10`}>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-mk-rule bg-white/95 backdrop-blur lg:hidden dark:border-mk-dark-rule dark:bg-mk-dark-surface/95"
      >
        <div
          className={`grid ${mobilePrimaryItems.length === 4 ? 'grid-cols-5' : 'grid-cols-4'}`}
        >
          {mobilePrimaryItems.map((item) => {
            const active = isNavItemActive(location.pathname, item)
            const Icon = item.Icon
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`-mt-[1px] flex flex-col items-center justify-center gap-1 border-t-2 py-2.5 text-[10px] font-medium transition ${
                  active
                    ? 'border-mk-gold text-mk-ink dark:text-mk-ivory'
                    : 'border-transparent text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}

          <button
            type="button"
            aria-label="Mais opções"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`-mt-[1px] flex flex-col items-center justify-center gap-1 border-t-2 py-2.5 text-[10px] font-medium transition ${
              mobileMenuOpen ||
              location.pathname === '/equipe' ||
              location.pathname === '/governanca' ||
              location.pathname === '/relatorios' ||
              location.pathname === '/configuracoes'
                ? 'border-mk-gold text-mk-ink dark:text-mk-ivory'
                : 'border-transparent text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Mais</span>
          </button>
        </div>
      </nav>

      {/* Mobile "Mais" Sheet — mounted conditionally to avoid duplicate DOM controls */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções do painel"
            className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
          >
            <div className="mb-4 flex items-center justify-between border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
              <div>
                <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                  {adminUser?.name || (isInstructor ? 'Instrutor' : 'Personal MK')}
                </p>
                <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                  {roleShortLabel}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  aria-label="Fechar painel de opções"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-mk-rule text-mk-muted dark:border-mk-dark-rule dark:text-mk-dark-muted"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {!isInstructor && (
                <>
                  <Link
                    to="/relatorios"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-mk-surface px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <BarChart3 className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                    <span>Relatórios gerenciais</span>
                  </Link>
                  <Link
                    to="/equipe"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-mk-surface px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <UserCog className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                    <span>Gestão da equipe</span>
                  </Link>
                  <Link
                    to="/governanca"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-mk-surface px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <ShieldCheck className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                    <span>Governança & LGPD</span>
                  </Link>
                  <Link
                    to="/configuracoes"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-mk-surface px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <Settings className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                    <span>Configurações do estúdio</span>
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  void handleCopyRegistrationLink()
                }}
                className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-input bg-white px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <Copy className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                <span>Copiar link de cadastro</span>
              </button>

              {canInstall && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    void promptInstall()
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-white px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                >
                  <Download className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                  <span>Instalar aplicativo</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setPasswordModalOpen(true)
                }}
                className="flex h-11 w-full items-center gap-3 rounded-lg border border-mk-rule bg-white px-3.5 text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <KeyRound className="h-4 w-4 text-mk-muted dark:text-mk-dark-muted" aria-hidden="true" />
                <span>Alterar senha</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex h-11 w-full items-center gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 text-sm font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onSuccess={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center gap-2.5 rounded-lg border border-mk-rule bg-mk-ink px-4 py-3 text-white lg:bottom-6 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
          <span className="text-xs font-medium">{toast}</span>
        </div>
      )}
    </div>
  )
}
