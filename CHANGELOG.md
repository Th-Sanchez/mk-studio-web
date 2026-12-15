# Changelog

Todas as mudanças relevantes da aplicação web do **MK STUDIO** (`mk-studio-web`) são documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/) (`MAJOR.MINOR.PATCH`).

## [Unreleased]

### Security
- Autenticação migrada de `localStorage` para cookies `HttpOnly` first-party (`vercel.json` e `vite.config.ts` com proxy `/api`), validação de sessão via `GET /api/auth/me` em `ProtectedRoute`, renovação automática silenciosa via `POST /api/auth/refresh` e envio automático do cabeçalho CSRF `X-XSRF-TOKEN` (`PEL-21`).

### Fixed
- Removida a duplicação do prefixo `/api/api/` nas chamadas de equipe (`/admin/users`), agenda (`/admin/sessions`) e financeiro (`/admin/payments`), além de normalização defensiva de URL no cliente HTTP (`buildApiUrl`).

### Added
- Painel financeiro e controle de mensalidades (`/financeiro`, `BillingPage`) exclusivo para `ADMIN`, com totais mensais (`Recebido`, `A receber`, `Em atraso`, `Previsto no mês`), filtros por situação e integração com a aba **Cadastro & Emergência** (`StudentBillingSection`) para baixa rápida via PIX.
- Agenda semanal de sessões (`/agenda`, `SchedulePage`) com criação/exclusão para `ADMIN`, filtros por período/status e registro rápido de presença (`Presente`, `Falta`, `Cancelar`) para `ADMIN` e `INSTRUCTOR`.
- Card **Frequência e Sessões** (`StudentAttendanceSection`) integrado à aba **Treinos & Notas** do dossiê do aluno.

## [1.0.0] - 2026-12-14

### Added
- Wizard público de auto-cadastro em etapas com rascunho local, preenchimento de endereço via ViaCEP, captura de assinatura em canvas e aceite dos termos/LGPD (`/cadastro`), com aviso amigável em acordar servidor lento.
- Painel administrativo mobile-first em `/alunos` com busca, filtros por status e alertas de saúde, paginação, tema claro/escuro e troca de senha autenticada.
- Dossiê completo do aluno (`/alunos/:id`) com avaliação física editável, gráficos SVG de evolução temporal (peso, IMC, % gordura, massa muscular), registro de reavaliações com deltas, exportação de PDF, exportação JSON LGPD e aba **Treinos & Notas** com filtro por categoria.
- Gestão da equipe em `/equipe` e controle de permissões por papel (`ADMIN` e `INSTRUCTOR`), restringindo ações administrativas e habilitando modo somente leitura + acompanhamento técnico para instrutores.
- Fluxo de recuperação e redefinição de senha (`/esqueci-senha` e `/redefinir-senha`) e tratamento centralizado de expiração de sessão/rate limit (`401`/`429`).
- PWA instalável com `manifest.webmanifest`, ícones e Service Worker seguro para LGPD (sem cache de `/api/`).
- Monitoramento condicional de erros com Sentry sanitizado contra vazamento de PII e `ErrorBoundary` acessível.

### Changed
- Migração de `0.1.0` para versionamento semântico `1.0.0`, padronizando `package.json`, `package-lock.json`, `CHANGELOG.md` e releases por tag.
- Melhorias abrangentes de acessibilidade, navegação por teclado nas abas, semântica ARIA e contraste WCAG AA.

### Security
- Cabeçalhos HTTP endurecidos no `vercel.json` (`Content-Security-Policy` sem scripts inline, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) e externalização de `public/theme-init.js`.

### Infrastructure & CI
- Pipeline GitHub Actions com `npm run audit`, `lint`, testes unitários (Vitest), typecheck/build (`tsc` + Vite) e E2E (Playwright Chromium), cancelando preview deploys da Vercel fora da `main`.
- Workflow automático de GitHub Release ao publicar tags SemVer (`v*`).
