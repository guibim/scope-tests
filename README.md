# Scope — E2E Test Suite

Suíte de testes end-to-end desenvolvida com **Playwright + TypeScript** para o **Scope**, plataforma de gestão de projetos para escritórios de arquitetura e engenharia.

Este repositório é parte do meu portfólio de QA e demonstra as práticas e técnicas que aplico em projetos reais.

---

## Stack e abordagem técnica

| Camada | Tecnologia |
|---|---|
| Framework | Playwright 1.44+ |
| Linguagem | TypeScript (strict mode) |
| Estratégia de isolamento | Network interception via `page.route()` |
| Autenticação nos testes | Injeção de sessão em `localStorage` (sem formulário) |
| Paralelismo | `fullyParallel: true` |
| Projetos Playwright | `desktop` (Chrome 1280×720) + `mobile` (iPhone 14 Pro 393×852) |

---

## Arquitetura da suíte

```
tests/e2e/
├── helpers/
│   ├── fixtures.ts   — dados sintéticos: usuários, projetos, leads, tarefas, pagamentos, orçamentos
│   ├── mock.ts       — interceptadores de rede para todos os endpoints Supabase (auth + REST)
│   └── auth.ts       — três modos de autenticação para os testes
│
├── smoke.spec.ts       — 7 testes P0 · gate de deploy · < 2 min
├── auth.spec.ts        — 14 testes · login, proteção de rotas, logout
├── dashboard.spec.ts   — 9 testes  · listagem, modal, navegação
├── projeto.spec.ts     — 13 testes · kanban, criação de tarefas, modal financeiro
├── leads.spec.ts       — 12 testes · CRM, criação, detalhe, filtros
├── orcamentos.spec.ts  — 15 testes · listagem, detalhe, criação, edição, status
├── financeiro.spec.ts  — 9 testes  · tabela financeira, colunas, totais, filtros
├── deadlines.spec.ts   — 7 testes  · prazos, filtros de período, regressão
├── globaltasks.spec.ts — 11 testes · visão cross-projeto, histórico, layout
└── mobile.spec.ts      — 25 testes · responsividade, bottom nav, touch targets, acessibilidade
```

---

## Estratégia de isolamento de produção

Nenhum teste lê ou escreve no banco de produção. Todos os requests HTTP ao Supabase são interceptados antes de sair do browser:

```
Browser → page.route() intercepta → fixture responde → App renderiza
                        ↕
            Supabase (produção) nunca é alcançado
```

Os endpoints interceptados em `helpers/mock.ts`:

```
**/auth/v1/token**   → retorna MOCK_SESSION (POST login)
**/auth/v1/user*     → retorna MOCK_USER (validação de sessão)
**/auth/v1/logout**  → 204 No Content
**/rest/v1/projetos**
**/rest/v1/tarefas**
**/rest/v1/pagamentos**
**/rest/v1/leads**
**/rest/v1/orcamentos**
```

---

## Três modos de autenticação

Cada modo é usado conforme o objetivo do teste:

```typescript
// 1. loginWithMock(page)
// Injeta sessão diretamente no localStorage via addInitScript()
// Usado em 95% dos testes — sem formulário, sem request real
await loginWithMock(page, '/financeiro')

// 2. loginViaForm(page)
// Preenche e submete o formulário real de login
// Usado apenas nos testes AU-02 e AU-03 (auth.spec.ts)
await loginViaForm(page)

// 3. setupUnauthenticatedState(page)
// Configura mocks para retornar 401 — simula sessão expirada
// Usado nos testes de proteção de rotas (AU-04 a AU-09)
await setupUnauthenticatedState(page)
```

---

## Dados de teste

Todos os dados em `helpers/fixtures.ts` são 100% sintéticos. Nenhum dado real de cliente, usuário ou projeto é utilizado:

- `access_token: 'mock-access-token'` — token inválido, não autentica em produção
- `id: '00000000-0000-0000-0000-000000000001'` — UUID zerado, claramente fictício
- CPF `123.456.789-00` e CNPJ `12.345.678/0001-90` — sequencialmente inválidos (falham no dígito verificador)
- Emails de domínio de teste: `teste@per5.com.br`, `abc@construtora.com`

---

## Distribuição de cobertura

**Por prioridade:**

| Prioridade | Testes | % |
|---|---|---|
| P0 — Crítico (Smoke) | 16 | 13% |
| P1 — Importante | 68 | 56% |
| P2 — Regressão | 38 | 31% |
| **Total** | **122** | **100%** |

**Por tipo:**

| Tipo | Testes |
|---|---|
| Funcional | 52 |
| Renderização | 35 |
| Layout / Responsivo | 14 |
| Navegação | 10 |
| Segurança (proteção de rotas) | 6 |
| Regressão | 5 |

**Rotas cobertas:** `/login` · `/` · `/projeto/:id` · `/leads` · `/lead/:slug` · `/orcamentos` · `/orcamentos/:id` · `/orcamentos/novo` · `/orcamentos/:id/editar` · `/financeiro` · `/deadlines` · `/globaltasks` · `/tarefasconcluidas`

---

## Documentação técnica

A pasta `docs/` contém o plano de testes completo gerado para esta suíte:

| Arquivo | Conteúdo |
|---|---|
| `plano-testes-scope.md` | Plano completo: arquitetura, BDD/Gherkin, catálogo de casos, fixtures, métricas |
| `scope-mapa-mental.pdf` | Mapa mental visual de todos os módulos e cobertura |
| `scope-gherkin-bdd.pdf` | Cenários Gherkin por módulo com syntax highlighting |
| `scope-casos-de-teste.pdf` | Catálogo dos 122 casos de teste com ID, tipo e prioridade |

---

## Sobre o projeto

**Scope** é uma plataforma de gestão de projetos de arquitetura e engenharia civil desenvolvida como produto da  empresa **PER5*. O sistema cobre o ciclo completo de um escritório: captação de leads, geração de propostas, gestão de projetos em kanban, controle financeiro e rastreamento de prazos.

---

**Guilherme Bim** · QA Engineer  
[github.com/guibim](https://github.com/guibim) · [guibim.github.io](https://guibim.github.io) · ISTQB CTFL
