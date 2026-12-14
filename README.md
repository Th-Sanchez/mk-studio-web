# mk-studio-web

Aplicação Web Mobile-First do **MK STUDIO** construída em **React + TypeScript + Vite + Tailwind CSS**.

## Pré-requisitos
- Node.js 20+
- API `mk-studio-api` rodando em `http://localhost:8080`

## Como rodar localmente

```bash
npm install
npm run dev
```

A aplicação ficará disponível em `http://localhost:5173`.

Para apontar para outra URL da API ou definir o WhatsApp do estúdio, crie um arquivo `.env` a partir de `.env.example`.

## Versionamento e Releases

Este repositório adota [SemVer 2.0.0](https://semver.org/lang/pt-BR/) (`vMAJOR.MINOR.PATCH`) e mantém o histórico de mudanças em `CHANGELOG.md`.

Para publicar uma nova versão:
1. Atualize `"version"` em `package.json` e `package-lock.json` e mova os itens de `## [Unreleased]` para `## [X.Y.Z] - AAAA-MM-DD` em `CHANGELOG.md`.
2. Faça o commit e crie uma tag anotada:
```bash
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin main --follow-tags
```
3. O workflow `.github/workflows/release.yml` valida o alinhamento entre a tag e o `package.json`, extrai as notas do `CHANGELOG.md` e cria a GitHub Release automaticamente.
