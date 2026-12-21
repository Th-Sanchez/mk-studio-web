import { expect, test } from '@playwright/test'
import { MOCK_TERMS, installMockApi } from './mockApi'

test.describe('Fluxo principal MK Studio', () => {
  test('fluxo completo: cadastro público, login, listagem, avaliação, status e download de PDF', async ({
    page,
  }) => {
    await installMockApi(page)

    // 1. Auto-cadastro público (/cadastro)
    await page.goto('/cadastro')
    await expect(page.getByText('1. Dados Pessoais')).toBeVisible()

    await page.getByPlaceholder('Seu nome completo').fill('Maria Silva')
    await page.locator('input[type="date"]').fill('1995-05-10')
    await page.getByPlaceholder('(11) 99999-8888').fill('11987654321')
    await page.getByPlaceholder('voce@email.com').fill('maria@exemplo.com')
    await page.getByPlaceholder('12970-000').fill('12970000')
    await expect(page.getByPlaceholder('Nome da rua')).toHaveValue('Rua das Flores')
    await page.getByPlaceholder('123').fill('100')
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 2 — Contato de Emergência
    await expect(page.getByText('2. Contato de Emergência')).toBeVisible()
    await page.getByPlaceholder('Nome do familiar ou responsável').fill('João Silva')
    await page.getByPlaceholder('Ex.: Mãe, Cônjuge, Irmão...').fill('Cônjuge')
    await page.getByPlaceholder('(11) 98888-7777').fill('1133334444')
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 3 — Histórico Médico
    await expect(page.getByText('3. Histórico Médico e Saúde')).toBeVisible()
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 4 — Atividade Física
    await expect(page.getByText('4. Atividade Física')).toBeVisible()
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 5 — Objetivos
    await expect(page.getByText('5. Objetivos e Expectativas')).toBeVisible()
    await page.getByRole('button', { name: 'Hipertrofia muscular' }).click()
    await page
      .getByPlaceholder('Ex.: Segunda, quarta e sexta às 18h ou manhã cedo')
      .fill('Seg, Qua e Sex às 18h')
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 6 — Informações Físicas
    await expect(page.getByText('6. Informações Físicas')).toBeVisible()
    await page.getByPlaceholder('Ex.: 72.5').fill('64.5')
    await page.getByPlaceholder('Ex.: 175').fill('168')
    await page.getByRole('button', { name: /próximo/i }).click()

    // Etapa 7 — Termo, LGPD e Assinatura em canvas real
    await expect(page.getByText('7. Termo, LGPD e Assinatura')).toBeVisible()
    await expect(page.locator('input[type="text"]').first()).toHaveValue('Maria Silva')

    await page.getByLabel(MOCK_TERMS.termsAcceptanceLabel).check()
    await page.getByLabel(MOCK_TERMS.lgpdConsentLabel).check()

    const canvas = page.locator('canvas')
    await canvas.scrollIntoViewIfNeeded()
    const box = await canvas.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(box!.x + 30, box!.y + 60)
    await page.mouse.down()
    await page.mouse.move(box!.x + 120, box!.y + 80, { steps: 5 })
    await page.mouse.move(box!.x + 180, box!.y + 50, { steps: 5 })
    await page.mouse.up()

    await page.getByRole('button', { name: /finalizar cadastro/i }).click()
    await expect(page.getByText('Cadastro enviado com sucesso')).toBeVisible()
    await expect(page.getByText('Maria Silva')).toBeVisible()

    // 2. Redirecionamento de rota protegida sem login -> /login
    await page.goto('/alunos')
    await expect(page).toHaveURL(/\/login$/)

    // 3. Login do personal -> /alunos
    await page.locator('#email').fill('personal@mkstudio.com')
    await page.locator('#password').fill('senha123')
    await page.getByRole('button', { name: /entrar no painel/i }).click()

    await expect(page).toHaveURL(/\/alunos$/)
    await expect(page.getByRole('link', { name: 'Maria Silva' })).toBeVisible()
    const tokenInStorage = await page.evaluate(() => localStorage.getItem('mk_studio_access_token'))
    expect(tokenInStorage).toBeNull()

    // Busca e abre o dossiê do aluno (/alunos/:id)
    await page.getByPlaceholder('Buscar aluno por nome ou WhatsApp...').fill('Maria')
    await page.getByRole('link', { name: 'Maria Silva' }).click()
    await expect(page).toHaveURL(/\/alunos\//)
    await expect(page.getByRole('heading', { name: 'Maria Silva' })).toBeVisible()

    // 4. Salva avaliação, registra reavaliação no histórico, altera status e exporta PDF
    await page
      .getByLabel(/observações do profissional responsável/i)
      .fill('Foco em fortalecimento de core')
    await page.getByRole('button', { name: /salvar avaliação/i }).click()
    await expect(page.getByText('Avaliação salva com sucesso')).toBeVisible()

    await page.getByRole('button', { name: /nova reavaliação/i }).click()
    await page.getByLabel(/novo peso \(kg\)/i).fill('62.8')
    await page.getByLabel(/observações da reavaliação/i).fill('Reavaliação 30 dias')
    await page.getByRole('button', { name: /registrar reavaliação/i }).click()
    await expect(page.getByText('Reavaliação registrada com sucesso')).toBeVisible()
    await expect(page.getByText('2 registros')).toBeVisible()
    await expect(page.getByText('-1.7 kg').first()).toBeVisible()
    await expect(page.getByRole('img', { name: /gráfico de evolução de peso/i })).toBeVisible()
    await page.getByRole('button', { name: /^IMC/i }).click()
    await expect(page.getByRole('img', { name: /gráfico de evolução de imc/i })).toBeVisible()

    await page.getByRole('button', { name: /^Ativo$/i }).click()
    await expect(page.getByText('Status alterado para Ativo')).toBeVisible()

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /exportar ficha em pdf/i }).click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i)
    await expect(page.getByText('Ficha PDF exportada')).toBeVisible()

    // Anotação datada de treino pela aba Treinos & Notas
    await page.getByRole('tab', { name: /treinos & notas/i }).click()
    await page.getByRole('button', { name: /nova anotação/i }).click()
    await page.getByLabel(/data da sessão/i).fill('2026-12-13')
    await page.getByLabel(/^categoria$/i).selectOption('WORKOUT')
    await page.getByLabel(/título/i).fill('Treino A — Adaptação')
    await page
      .getByLabel(/detalhes do treino/i)
      .fill('Agachamento livre 3x12 e remada baixa 3x12')
    await page.getByRole('button', { name: /registrar anotação/i }).click()
    await expect(page.getByText('Anotação de treino registrada')).toBeVisible()
    await expect(page.getByText('Treino A — Adaptação')).toBeVisible()

    // Exportação LGPD em JSON pela aba Termo & Assinatura
    await page.getByRole('tab', { name: /termo & assinatura/i }).click()
    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /exportar dados do titular em json/i }).click(),
    ])
    expect(jsonDownload.suggestedFilename()).toMatch(/\.json$/i)
    await expect(page.getByText('Dados do titular exportados (JSON)')).toBeVisible()
  })

  test('login rejeita credenciais inválidas exibindo erro', async ({ page }) => {
    await installMockApi(page)

    await page.goto('/login')
    await page.locator('#email').fill('personal@mkstudio.com')
    await page.locator('#password').fill('senha-errada')
    await page.getByRole('button', { name: /entrar no painel/i }).click()

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByText('E-mail ou senha inválidos.')).toBeVisible()
  })

  test('resposta 401 autenticada desloga e redireciona para /login com aviso de sessão expirada', async ({
    page,
  }) => {
    await installMockApi(page, { forceAdminUnauthorized: true })
    await page.addInitScript(() => {
      localStorage.setItem(
        'mk_studio_admin_user',
        JSON.stringify({
          id: '00000000-0000-0000-0000-000000000001',
          name: 'Personal MK',
          email: 'personal@mkstudio.com',
          role: 'ADMIN',
        }),
      )
    })

    await page.goto('/alunos')
    await expect(page).toHaveURL(/\/login$/)
    await expect(
      page.getByText('Sua sessão expirou. Entre novamente para continuar.'),
    ).toBeVisible()

    const storedUser = await page.evaluate(() => localStorage.getItem('mk_studio_admin_user'))
    const storedToken = await page.evaluate(() => localStorage.getItem('mk_studio_access_token'))
    expect(storedUser).toBeNull()
    expect(storedToken).toBeNull()
  })

  test('fluxo de recuperação e troca de senha do administrador', async ({ page }) => {
    await installMockApi(page)

    await page.goto('/login')
    await page.getByRole('link', { name: /esqueci minha senha/i }).click()
    await expect(page).toHaveURL(/\/esqueci-senha$/)

    await page.getByLabel(/e-mail cadastrado/i).fill('personal@mkstudio.com')
    await page.getByRole('button', { name: /enviar instruções/i }).click()
    await expect(
      page.getByText(/se o e-mail estiver cadastrado, enviaremos as instruções/i),
    ).toBeVisible()

    // Redefinição via link com token e login com nova senha
    await page.goto('/redefinir-senha?token=e2e-reset-token')
    await page.getByLabel(/^nova senha$/i).fill('NovaSenha2026')
    await page.getByLabel(/confirmar nova senha/i).fill('NovaSenha2026')
    await page.getByRole('button', { name: /salvar nova senha/i }).click()

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByText(/senha redefinida com sucesso/i)).toBeVisible()

    await page.locator('#email').fill('personal@mkstudio.com')
    await page.locator('#password').fill('NovaSenha2026')
    await page.getByRole('button', { name: /entrar no painel/i }).click()
    await expect(page).toHaveURL(/\/painel$/)

    // Troca autenticada no modal do painel
    await page.getByRole('button', { name: /alterar senha/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByLabel(/senha atual/i).fill('NovaSenha2026')
    await page.getByLabel(/^nova senha$/i).fill('SenhaFinal2027')
    await page.getByLabel(/confirmar nova senha/i).fill('SenhaFinal2027')
    await page.getByRole('button', { name: /atualizar senha/i }).click()

    await expect(page.getByText('Senha alterada com sucesso.')).toBeVisible()
  })
})
