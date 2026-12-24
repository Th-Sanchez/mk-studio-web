import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'

function renderShell(initialPath = '/painel') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AppShell breadcrumb="Painel › Teste" title="Título da tela">
        <div>Conteúdo principal</div>
      </AppShell>
    </MemoryRouter>,
  )
}

describe('AppShell', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )
  })

  it('exibe navegação completa para ADMIN e destaca Alunos em /alunos/:id', () => {
    renderShell('/alunos/abc-123')

    const desktopNav = screen.getByRole('navigation', { name: /navegação principal/i })
    expect(within(desktopNav).getByRole('link', { name: 'Início' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Alunos' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(desktopNav).getByRole('link', { name: 'Agenda' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Financeiro' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Relatórios' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Equipe' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Governança' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Configurações' })).toBeInTheDocument()
    expect(screen.getByText('Conteúdo principal')).toBeInTheDocument()
  })

  it('oculta Financeiro, Equipe e Governança para INSTRUCTOR', () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )

    renderShell('/painel')

    const desktopNav = screen.getByRole('navigation', { name: /navegação principal/i })
    expect(within(desktopNav).getByRole('link', { name: 'Início' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Alunos' })).toBeInTheDocument()
    expect(within(desktopNav).getByRole('link', { name: 'Agenda' })).toBeInTheDocument()
    expect(within(desktopNav).queryByRole('link', { name: 'Financeiro' })).not.toBeInTheDocument()
    expect(within(desktopNav).queryByRole('link', { name: 'Relatórios' })).not.toBeInTheDocument()
    expect(within(desktopNav).queryByRole('link', { name: 'Equipe' })).not.toBeInTheDocument()
    expect(within(desktopNav).queryByRole('link', { name: 'Governança' })).not.toBeInTheDocument()
    expect(within(desktopNav).queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument()

    const mobileNav = screen.getByRole('navigation', { name: /navegação móvel/i })
    expect(within(mobileNav).queryByRole('link', { name: 'Financeiro' })).not.toBeInTheDocument()
    expect(within(mobileNav).queryByRole('link', { name: 'Governança' })).not.toBeInTheDocument()
  })

  it('abre modal de troca de senha e monta sheet mobile condicionalmente', async () => {
    const user = userEvent.setup()
    renderShell('/painel')

    expect(screen.queryByRole('dialog', { name: /mais opções do painel/i })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /alterar senha/i })).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: /alterar senha/i }))
    expect(screen.getByRole('dialog', { name: /alterar senha/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^fechar$/i }))
    expect(screen.queryByRole('dialog', { name: /alterar senha/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /mais opções/i }))
    const sheet = screen.getByRole('dialog', { name: /mais opções do painel/i })
    expect(within(sheet).getByRole('link', { name: /relatórios gerenciais/i })).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: /gestão da equipe/i })).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: /governança & lgpd/i })).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: /configurações do estúdio/i })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: /sair/i })).toBeInTheDocument()
  })

  it('exibe botão de instalação PWA ao receber beforeinstallprompt', () => {
    renderShell('/painel')

    expect(screen.queryByRole('button', { name: /instalar aplicativo/i })).not.toBeInTheDocument()

    const beforeInstallEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
    }
    beforeInstallEvent.prompt = vi.fn().mockResolvedValue(undefined)
    beforeInstallEvent.userChoice = Promise.resolve({ outcome: 'accepted' })

    act(() => {
      window.dispatchEvent(beforeInstallEvent)
    })

    expect(screen.getByRole('button', { name: /instalar aplicativo/i })).toBeInTheDocument()
  })

  it('copia o link de auto-cadastro e exibe aviso de confirmação', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    renderShell('/painel')

    await user.click(screen.getByRole('button', { name: /copiar link de cadastro/i }))

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/cadastro`)
    expect(await screen.findByText('Link de anamnese copiado.')).toBeInTheDocument()
  })
})
