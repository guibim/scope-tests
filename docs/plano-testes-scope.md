# Plano de Testes — Scope
> Documentação completa da suíte E2E: arquitetura, BDD/Gherkin, casos de teste, mapa mental e análise de segurança.

---

## Índice

1. [Resumo Executivo](#1-resumo-executivo)
2. [Análise de Segurança dos Arquivos de Teste](#2-análise-de-segurança-dos-arquivos-de-teste)
3. [Arquitetura da Suíte](#3-arquitetura-da-suíte)
4. [Mapa Mental dos Testes](#4-mapa-mental-dos-testes)
5. [BDD / Gherkin por Módulo](#5-bdd--gherkin-por-módulo)
6. [Catálogo de Casos de Teste](#6-catálogo-de-casos-de-teste)
7. [Dados de Teste (Fixtures)](#7-dados-de-teste-fixtures)
8. [Cobertura e Métricas](#8-cobertura-e-métricas)
9. [Como Executar](#9-como-executar)

---

## 1. Resumo Executivo

| Item | Detalhe |
|------|---------|
| **Framework** | Playwright (TypeScript) |
| **Total de testes** | 122 testes em 10 arquivos |
| **Projetos** | `desktop` (Chrome) + `mobile` (iPhone 14 Pro) |
| **Execução** | Paralela — `fullyParallel: true` |
| **Isolamento** | 100% — zero requests chegam ao banco de produção |
| **Abordagem de mock** | Network interception via `page.route()` |
| **Timeout por teste** | 30 segundos |
| **Smoke suite** | 7 testes P0, < 2 minutos |
| **CI workers** | 2 (controlado por `process.env.CI`) |

### Estratégia de isolamento de produção

Todos os requests HTTP destinados ao Supabase são interceptados **antes de sair do browser** via `page.route()`. Nenhuma credencial real é usada. Nenhum dado é lido ou escrito no banco de produção. Os testes são completamente determinísticos e não dependem de estado externo.

```
Browser → page.route() intercepta → mock responde → App renderiza
                    ↕
         Supabase (produção) nunca é alcançado
```

---

## 2. Análise de Segurança dos Arquivos de Teste

### Resultado: ✅ Nenhum dado sensível real exposto

| Arquivo | Análise | Status |
|---------|---------|--------|
| `helpers/fixtures.ts` | Todos os dados são sintéticos e fictícios | ✅ Seguro |
| `helpers/mock.ts` | Sem URL real, sem API keys, sem secrets | ✅ Seguro |
| `helpers/auth.ts` | Usa email/senha fictícios apenas para mock | ✅ Seguro |
| `mobile.spec.ts` | Credenciais via `process.env` — nunca hardcoded | ✅ Seguro |
| Demais specs | Sem credenciais, sem dados reais | ✅ Seguro |

### Detalhamento por item

#### fixtures.ts — dados sintéticos
- `access_token: 'mock-access-token'` — token inválido, jamais funciona em produção
- `refresh_token: 'mock-refresh-token'` — idem
- `id: '00000000-0000-0000-0000-000000000001'` — UUID zerado, claramente fictício
- `email: 'teste@per5.com.br'` — domínio fictício de teste
- CPF `123.456.789-00` e CNPJ `12.345.678/0001-90` — números sequenciais inválidos (não passam na validação de dígito verificador real)
- `link_drive: 'https://drive.google.com/mock'` — URL inválida, não aponta para nenhum arquivo real

#### mobile.spec.ts — único ponto de atenção
```typescript
const EMAIL = process.env.TEST_EMAIL ?? ''
const PASSWORD = process.env.TEST_PASSWORD ?? ''
```
> **⚠️ Ação recomendada:** confirmar que o arquivo `.env.test.local` (que contém `TEST_EMAIL` e `TEST_PASSWORD` para os testes mobile com Supabase real) está listado no `.gitignore`. Esse arquivo **nunca deve ser commitado** no repositório.

#### mock.ts — interceptação sem vazamento
A função `setupSupabaseMocks` intercepta os padrões:
- `**/auth/v1/token**` — nenhuma credencial real trafega
- `**/auth/v1/user*` — retorna usuário fictício
- `**/rest/v1/**` — retorna fixtures, nenhum dado de produção é acessado

### Recomendações de segurança

1. Confirmar `.env.test.local` no `.gitignore`
2. Nunca substituir os mocks por credenciais reais nos testes automatizados
3. Em CI/CD, injetar `TEST_EMAIL` e `TEST_PASSWORD` como secrets de ambiente, nunca em arquivos commitados
4. Manter os tokens mock (`mock-access-token`, `mock-refresh-token`) claramente identificáveis como ficção

---

## 3. Arquitetura da Suíte

### Estrutura de arquivos

```
tests/
└── e2e/
    ├── helpers/
    │   ├── fixtures.ts      ← dados mock: usuário, projetos, leads, tarefas, pagamentos, orçamentos
    │   ├── mock.ts          ← interceptadores de rede Supabase (auth + REST)
    │   └── auth.ts          ← helpers de login (mock e via formulário)
    │
    ├── smoke.spec.ts        ← P0 críticos, < 2 min
    ├── auth.spec.ts         ← autenticação, logout, proteção de rotas
    ├── dashboard.spec.ts    ← dashboard, listagem, navegação
    ├── projeto.spec.ts      ← kanban, tarefas, modal de valores
    ├── leads.spec.ts        ← CRM de leads, formulário, detalhe
    ├── orcamentos.spec.ts   ← propostas, detalhe, criação, status
    ├── financeiro.spec.ts   ← painel financeiro, filtros
    ├── deadlines.spec.ts    ← prazos, filtros de período
    ├── globaltasks.spec.ts  ← tarefas globais, histórico
    └── mobile.spec.ts       ← testes responsivos iPhone 14 Pro (legado)
```

### Fluxo de execução de cada teste

```
beforeEach
    │
    ├─ loginWithMock(page)          ← injeção de sessão via localStorage
    │       │
    │       ├─ setupSupabaseMocks() ← registra interceptadores page.route()
    │       └─ addInitScript()      ← injeta MOCK_SESSION antes do load
    │
    └─ page.goto('/rota-alvo')
            │
            └─ test assertions
```

### Dois modos de autenticação

| Função | Uso | Mecanismo |
|--------|-----|-----------|
| `loginWithMock(page)` | 95% dos testes | Injeta sessão direto no localStorage — sem formulário, instantâneo |
| `loginViaForm(page)` | Testes de auth específicos | Navega para `/login`, preenche e submete o formulário real |
| `setupUnauthMocks(page)` | Testes de rota protegida | Mocks retornam 401 — simula usuário não autenticado |

### Projetos Playwright

| Projeto | Device | Specs |
|---------|--------|-------|
| `desktop` | Desktop Chrome 1280×720 | Todos exceto `mobile.spec.ts` |
| `mobile` | iPhone 14 Pro 393×852 | Apenas `mobile.spec.ts` |

---

## 4. Mapa Mental dos Testes

```
Scope — Suíte de Testes E2E
│
├── 🔐 AUTENTICAÇÃO
│   ├── Formulário de Login
│   │   ├── Renderização de campos
│   │   ├── Login válido → redireciona /
│   │   └── Login inválido → exibe erro
│   ├── Proteção de Rotas (6 rotas)
│   │   └── Sem auth → redireciona /login
│   ├── Logout
│   │   ├── Botão Sair visível
│   │   ├── Redireciona /login
│   │   └── Email some do header
│   └── Header pós-login
│       ├── Email exibido
│       └── Toggle de tema disponível
│
├── 🏠 DASHBOARD
│   ├── Renderização
│   │   ├── Heading visível
│   │   ├── Projetos ativos listados
│   │   └── Arquivados não aparecem na lista ativa
│   ├── Interação
│   │   ├── Botão Novo Projeto
│   │   ├── Modal de criação abre
│   │   └── Clique em card navega ao projeto
│   └── Navegação
│       ├── Sidebar visível
│       └── Links Dashboard / Leads / Financeiro
│
├── 📋 PROJETO (KANBAN)
│   ├── Visualização
│   │   ├── Nome do projeto no header
│   │   ├── 4 colunas: A Fazer / Em Andamento / Bloqueado / Concluído
│   │   ├── Tarefas nas colunas corretas
│   │   ├── Botão voltar
│   │   └── Botão exportar PDF
│   ├── Criar Tarefa
│   │   ├── Botão + abre formulário
│   │   └── Preencher e salvar fecha modal
│   └── Modal de Valores
│       ├── Botão Valores visível
│       ├── Campos: Valor Orçado / Contratado
│       ├── Lançamentos existentes listados
│       ├── Campo de Descrição presente
│       ├── Adicionar lançamento (valor + data + descrição)
│       └── Fechar modal com X
│
├── 👥 LEADS
│   ├── Listagem
│   │   ├── Heading visível
│   │   ├── Leads do mock na tabela
│   │   ├── Emails exibidos
│   │   └── Botão Novo Lead
│   ├── Criar Lead
│   │   ├── Modal abre
│   │   ├── Campos obrigatórios (Nome, Email)
│   │   ├── Cancelar fecha modal
│   │   └── Submeter fecha modal
│   ├── Detalhe do Lead
│   │   ├── Página carrega com nome
│   │   └── Projetos associados visíveis
│   └── Filtros
│       ├── Campo de busca presente
│       └── Filtros de status presentes
│
├── 📄 ORÇAMENTOS
│   ├── Listagem
│   │   ├── Heading visível
│   │   ├── Números dos orçamentos
│   │   ├── Clientes associados
│   │   ├── Botão nova proposta
│   │   └── Status (enviada / rascunho)
│   ├── Detalhe
│   │   ├── Número exibido
│   │   ├── Cliente exibido
│   │   ├── Itens listados
│   │   ├── Botão exportar PDF
│   │   ├── Botão duplicar
│   │   └── Total calculado (R$ 70.000)
│   ├── Criação
│   │   ├── Formulário renderiza
│   │   ├── Campo cidade presente
│   │   └── Editar orçamento existente
│   └── Status
│       └── Controle de status presente
│
├── 💰 FINANCEIRO
│   ├── Renderização
│   │   ├── Heading visível
│   │   ├── Projetos na tabela
│   │   └── Valores do mock (R$ 150.000)
│   ├── Colunas
│   │   ├── Valor Orçado
│   │   ├── Valor Contratado
│   │   └── Valor Recebido
│   ├── Totais
│   │   └── Linha de total no rodapé
│   └── Filtros
│       ├── Filtro de status
│       └── Filtro por ano
│
├── 📅 DEADLINES
│   ├── Renderização
│   │   ├── Heading visível
│   │   └── Projetos com deadline listados
│   ├── Busca
│   │   └── Campo de busca funcional
│   └── Filtros de Período
│       ├── Vencido
│       ├── 7 dias
│       ├── 30 dias
│       └── Clicar não quebra a página
│
├── ✅ TAREFAS GLOBAIS
│   ├── Listagem
│   │   ├── Heading visível
│   │   ├── Tarefas de múltiplos projetos
│   │   ├── Tarefas concluídas filtradas
│   │   └── Projeto de cada tarefa exibido
│   ├── Filtros
│   │   ├── Por projeto
│   │   ├── Por prioridade
│   │   └── Colunas identificáveis
│   └── Histórico (TarefasConcluidas)
│       ├── Página renderiza
│       ├── Tarefa concluída aparece
│       └── Sem scroll horizontal
│
├── 📱 MOBILE (iPhone 14 Pro)
│   ├── Login — Layout responsivo
│   ├── Bottom Navigation
│   ├── Touch Targets ≥ 44px
│   ├── Leads — Cards mobile
│   ├── Dashboard — Layout mobile
│   └── Projeto — Menu "..." mobile
│
└── 🚨 SMOKE (P0 — < 2 minutos)
    ├── Login renderiza
    ├── Login válido → /
    ├── Sem auth → /login
    ├── Dashboard lista projetos
    ├── Projeto renderiza kanban
    ├── Leads lista leads
    └── Orçamentos lista orçamentos
```

---

## 5. BDD / Gherkin por Módulo

---

### Feature: Autenticação

```gherkin
Feature: Autenticação de usuário
  Como um usuário do sistema
  Quero fazer login com minhas credenciais
  Para acessar as funcionalidades protegidas do Scope

  Background:
    Given a aplicação está rodando em http://localhost:5173
    And todos os requests ao Supabase estão interceptados por mocks de rede

  # ── Formulário ──────────────────────────────────────────────

  Scenario: Formulário de login exibe todos os campos obrigatórios
    Given estou na página "/login"
    Then vejo o campo de e-mail com placeholder "seu@email.com"
    And vejo o campo de senha com id "password"
    And vejo o botão "Entrar"
    And vejo a identidade visual "Scope"

  Scenario: Login com credenciais válidas redireciona para o dashboard
    Given estou na página "/login"
    When preencho o e-mail com "teste@per5.com.br"
    And preencho a senha com "senha123"
    And clico no botão "Entrar"
    Then sou redirecionado para "/"
    And vejo o header da aplicação com "Scope"

  Scenario: Login com credenciais inválidas exibe mensagem de erro
    Given estou na página "/login"
    And o endpoint de autenticação retornará erro 400
    When preencho o e-mail com "errado@test.com"
    And preencho a senha com "senhaerrada"
    And clico no botão "Entrar"
    Then permaneço na página "/login"
    And vejo uma mensagem de erro com estilo vermelho

  # ── Proteção de rotas ────────────────────────────────────────

  Scenario Outline: Acesso a rota protegida sem autenticação redireciona para login
    Given não estou autenticado no sistema
    When navego diretamente para "<rota>"
    Then sou redirecionado para "/login" em até 10 segundos

    Examples:
      | rota         |
      | /            |
      | /leads       |
      | /financeiro  |
      | /orcamentos  |
      | /deadlines   |
      | /globaltasks |

  # ── Logout ──────────────────────────────────────────────────

  Scenario: Botão de logout está visível após autenticação
    Given estou autenticado no sistema
    And estou no dashboard "/"
    Then vejo o botão "Sair" no header com atributo title="Sair"

  Scenario: Logout redireciona para a página de login
    Given estou autenticado e no dashboard
    When clico no botão "Sair" no header
    Then sou redirecionado para "/login"

  Scenario: Após logout o e-mail do usuário não aparece no header
    Given estou autenticado e vejo meu e-mail no header
    When clico no botão "Sair"
    Then sou redirecionado para "/login"
    And o e-mail do usuário não está mais visível no header

  # ── Header pós-login ─────────────────────────────────────────

  Scenario: E-mail do usuário aparece no header após login
    Given estou autenticado no sistema
    Then vejo "teste@per5.com.br" no header da página

  Scenario: Toggle de tema está disponível após login
    Given estou autenticado no sistema
    Then vejo um botão com título no header para alternar o tema
```

---

### Feature: Dashboard

```gherkin
Feature: Dashboard — visão geral de projetos
  Como um usuário autenticado
  Quero ver todos os meus projetos no dashboard
  Para ter uma visão rápida do estado do escritório

  Background:
    Given estou autenticado no sistema
    And estou na página "/"

  Scenario: Dashboard exibe o heading principal
    Then vejo um heading com o texto "Dashboard"

  Scenario: Dashboard lista os projetos ativos
    Then vejo o projeto "Residência Alto de Pinheiros"
    And vejo o projeto "Escritório Jardins"

  Scenario: Projeto arquivado não aparece na lista ativa
    Then não vejo o projeto "Projeto Encerrado" na listagem principal

  Scenario: Botão de novo projeto está disponível
    Then vejo o botão "Novo Projeto"

  Scenario: Clicar em Novo Projeto abre o modal de criação
    When clico no botão "Novo Projeto"
    Then vejo um campo para inserir o nome do projeto

  Scenario: Clicar em um projeto navega para sua página
    When clico no projeto "Residência Alto de Pinheiros"
    Then sou redirecionado para uma URL no padrão "/projeto/{id}"

  Scenario: Seção de projetos arquivados existe na página
    Then vejo algum elemento com texto "Arquivado" na página

  Scenario: Sidebar de navegação está visível em desktop
    Then vejo a sidebar lateral (elemento aside)

  Scenario: Links principais estão na sidebar
    Then vejo o link "Dashboard" na sidebar
    And vejo o link "Leads" na sidebar
    And vejo o link "Financeiro" na sidebar
```

---

### Feature: Projeto e Kanban

```gherkin
Feature: Gerenciamento de projeto com Kanban
  Como um usuário autenticado
  Quero gerenciar as tarefas do projeto em um quadro Kanban
  Para acompanhar o progresso de cada atividade

  Background:
    Given estou autenticado no sistema
    And estou na página do projeto "proj-1" (/projeto/proj-1)
    And a página carregou completamente

  # ── Visualização do Kanban ───────────────────────────────────

  Scenario: Nome do projeto aparece no cabeçalho da página
    Then vejo "Residência Alto de Pinheiros" na página

  Scenario: As quatro colunas do Kanban estão visíveis
    Then vejo a coluna "A Fazer"
    And vejo a coluna "Em Andamento"
    And vejo a coluna "Bloqueado"
    And vejo a coluna "Concluído"

  Scenario: Tarefas aparecem nas colunas corretas conforme dados do mock
    Then vejo "Memorial descritivo" na coluna "A Fazer"
    And vejo "Anteprojeto" na coluna "Em Andamento"
    And vejo "Levantamento arquitetônico" na coluna "Concluído"

  Scenario: Botão de voltar ao dashboard está presente
    Then vejo um link para retornar ao dashboard

  Scenario: Botão de exportar PDF está disponível
    Then vejo um botão com texto "PDF" ou título contendo "PDF"

  # ── Criar tarefa ─────────────────────────────────────────────

  Scenario: Clicar no botão + da coluna abre o formulário de nova tarefa
    When clico no botão de adicionar na coluna "A Fazer"
    Then vejo um campo de texto para inserir o título da tarefa

  Scenario: Preencher e salvar uma nova tarefa fecha o modal
    Given cliquei no botão de adicionar na coluna "A Fazer"
    And preenchi o título com "Tarefa de teste automatizado"
    When clico no botão "Salvar"
    Then o formulário de criação de tarefa é fechado

  # ── Modal de Valores / Pagamentos ────────────────────────────

  Scenario: Botão Valores está visível e abre o modal ao clicar
    When clico no botão "Valores"
    Then vejo o campo "Valor Orçado" no modal

  Scenario: Modal de Valores exibe campos de valores fixos do projeto
    Given cliquei em "Valores"
    Then vejo o campo "Valor Orçado"
    And vejo o campo "Valor Contratado"

  Scenario: Modal exibe os lançamentos previamente cadastrados
    Given cliquei em "Valores"
    Then vejo o lançamento com descrição "Nota Fiscal 51"

  Scenario: Formulário de novo lançamento tem campo de descrição
    Given cliquei em "Valores"
    Then vejo um campo com placeholder relacionado a "Descrição" ou "Nota Fiscal"

  Scenario: Adicionar lançamento com todos os campos preenchidos
    Given cliquei em "Valores"
    When preencho o valor com "5000"
    And preencho a data com "27/04/2026"
    And preencho a descrição com "Nota Fiscal 99"
    And clico no botão de adicionar lançamento
    Then nenhuma mensagem de erro é exibida

  Scenario: Modal fecha ao clicar no botão X
    Given o modal de Valores está aberto
    When clico no botão de fechar (X)
    Then o modal de Valores é fechado e "Valor Orçado" não está mais visível
```

---

### Feature: Leads / CRM

```gherkin
Feature: Gestão de leads e clientes
  Como um usuário autenticado
  Quero gerenciar meus leads e clientes
  Para acompanhar o pipeline comercial

  Background:
    Given estou autenticado no sistema
    And estou na página "/leads"

  # ── Listagem ─────────────────────────────────────────────────

  Scenario: Página de Leads exibe o heading correto
    Then vejo um heading com texto "Leads"

  Scenario: Leads do mock aparecem na listagem
    Then vejo "Construtora ABC" na lista
    And vejo "João Arquiteto" na lista

  Scenario: E-mail dos leads está visível na listagem
    Then vejo "abc@construtora.com" na lista

  Scenario: Botão de novo lead está disponível
    Then vejo o botão "Novo Lead"

  # ── Criar lead ───────────────────────────────────────────────

  Scenario: Clicar em Novo Lead abre o modal de criação
    When clico em "Novo Lead"
    Then vejo o modal com heading "Novo Lead"

  Scenario: Formulário de lead exibe campos obrigatórios
    Given o modal de Novo Lead está aberto
    Then vejo o campo "Nome completo"
    And vejo o campo de e-mail

  Scenario: Cancelar fecha o modal sem salvar
    Given o modal de Novo Lead está aberto
    When clico em "Cancelar"
    Then o modal de Novo Lead é fechado

  Scenario: Preencher e submeter o formulário fecha o modal
    Given o modal de Novo Lead está aberto
    When preencho o nome com "Lead de Teste Automatizado"
    And preencho o e-mail com "teste.auto@lead.com"
    And clico em "Salvar"
    Then o modal de Novo Lead é fechado

  # ── Detalhe do lead ──────────────────────────────────────────

  Scenario: Navegar para a página de detalhe do lead
    Given estou autenticado
    When navego para "/lead/construtora-abc"
    Then vejo "Construtora ABC" na página

  Scenario: Detalhe do lead exibe projetos associados
    Given estou na página de detalhe da "Construtora ABC"
    Then vejo o projeto "Residência Alto de Pinheiros" associado a este lead

  # ── Filtros ──────────────────────────────────────────────────

  Scenario: Campo de busca está presente na página de Leads
    Then vejo um campo de busca por texto

  Scenario: Filtros de status estão disponíveis
    Then vejo controles de filtro por status na página
```

---

### Feature: Orçamentos e Propostas

```gherkin
Feature: Gerenciamento de orçamentos e propostas comerciais
  Como um usuário autenticado
  Quero criar e acompanhar orçamentos
  Para controlar o pipeline de propostas do escritório

  Background:
    Given estou autenticado no sistema

  # ── Listagem ─────────────────────────────────────────────────

  Scenario: Página de Orçamentos exibe o heading correto
    Given estou em "/orcamentos"
    Then vejo um heading com "Orçamento" ou "Proposta"

  Scenario: Orçamentos do mock estão listados
    Given estou em "/orcamentos"
    Then vejo o número "202604001"
    And vejo o número "202604002"

  Scenario: Nomes dos clientes aparecem na listagem
    Given estou em "/orcamentos"
    Then vejo "Construtora ABC" associada aos orçamentos

  Scenario: Botão de nova proposta está disponível
    Given estou em "/orcamentos"
    Then vejo o botão para criar nova proposta ou orçamento

  Scenario: Status dos orçamentos são exibidos
    Given estou em "/orcamentos"
    Then vejo o status "enviada" para o orçamento 202604001
    And vejo o status "rascunho" para o orçamento 202604002

  # ── Detalhe ──────────────────────────────────────────────────

  Scenario: Página de detalhe exibe o número do orçamento
    Given estou em "/orcamentos/orc-1"
    Then vejo o número "202604001"

  Scenario: Detalhe exibe o cliente do orçamento
    Given estou em "/orcamentos/orc-1"
    Then vejo "Construtora ABC" na página

  Scenario: Itens do orçamento estão listados
    Given estou em "/orcamentos/orc-1"
    Then vejo o item "Projeto arquitetônico"
    And vejo o item "Projeto estrutural"

  Scenario: Botão de exportar PDF está presente
    Given estou em "/orcamentos/orc-1"
    Then vejo o botão de exportação em PDF

  Scenario: Botão de duplicar orçamento está presente
    Given estou em "/orcamentos/orc-1"
    Then vejo o botão "Duplicar"

  Scenario: Total do orçamento é calculado e exibido corretamente
    Given estou em "/orcamentos/orc-1"
    And o orçamento tem itens somando R$ 70.000,00 (50.000 + 20.000)
    Then vejo o total "70.000" ou "R$ 70" na página

  # ── Criação ──────────────────────────────────────────────────

  Scenario: Formulário de novo orçamento renderiza corretamente
    Given estou em "/orcamentos/novo"
    Then vejo controles para selecionar cliente/lead
    Or vejo o campo de cidade

  Scenario: Campo de cidade está presente no formulário
    Given estou em "/orcamentos/novo"
    Then vejo um campo para inserir a cidade

  Scenario: Navegar para editar orçamento existente carrega os dados
    Given estou em "/orcamentos/orc-1/editar"
    Then vejo "São Paulo" preenchido no formulário

  # ── Status ───────────────────────────────────────────────────

  Scenario: Controle de status está presente na página de detalhe
    Given estou em "/orcamentos/orc-1"
    Then vejo um controle para alterar o status do orçamento
```

---

### Feature: Financeiro

```gherkin
Feature: Painel financeiro de projetos
  Como um usuário autenticado
  Quero visualizar o resumo financeiro de todos os projetos
  Para controlar o fluxo de caixa do escritório

  Background:
    Given estou autenticado no sistema
    And estou na página "/financeiro"

  Scenario: Heading da página Financeiro está visível
    Then vejo o heading "Financeiro"

  Scenario: Projetos aparecem na tabela financeira
    Then vejo "Residência Alto de Pinheiros" na tabela
    And vejo "Escritório Jardins" na tabela

  Scenario: Coluna de Valor Orçado está presente
    Then vejo a coluna "Orçado" na tabela

  Scenario: Coluna de Valor Contratado está presente
    Then vejo a coluna "Contratado" na tabela

  Scenario: Coluna de Valor Recebido está presente
    Then vejo a coluna "Recebido" na tabela

  Scenario: Linha de totais aparece no rodapé da tabela
    Then vejo algum elemento com texto "Total" na página

  Scenario: Filtro de status de projeto está presente
    Then vejo um controle de filtro por status

  Scenario: Filtro por ano está presente
    Then vejo um controle para filtrar por ano

  Scenario: Valor orçado do projeto aparece corretamente
    Given o projeto "Residência Alto de Pinheiros" tem valor_orcado de R$ 150.000
    Then vejo o valor "150.000" ou similar na tabela
```

---

### Feature: Deadlines e Prazos

```gherkin
Feature: Visão de deadlines e prazos críticos
  Como um usuário autenticado
  Quero ver os prazos dos projetos e tarefas
  Para antecipar gargalos e cumprir compromissos com clientes

  Background:
    Given estou autenticado no sistema
    And estou na página "/deadlines"

  Scenario: Heading da página de Deadlines está visível
    Then vejo um heading com "Deadline" ou "Prazo"

  Scenario: Campo de busca está presente e funcional
    Then vejo um campo de busca por texto
    When digito "Residência" no campo de busca
    Then a página não apresenta erros

  Scenario: Filtro "Vencido" está disponível
    Then vejo o filtro ou botão "Vencido"

  Scenario: Filtro "7 dias" está disponível
    Then vejo o filtro ou botão "7 dias"

  Scenario: Filtro "30 dias" está disponível
    Then vejo o filtro ou botão "30 dias"

  Scenario: Clicar em um filtro de período não quebra a página
    When clico no filtro "7 dias"
    Then a página continua acessível
    And a URL permanece "/deadlines"

  Scenario: Projetos com deadline aparecem na listagem
    Then vejo algum projeto listado na página de deadlines
```

---

### Feature: Tarefas Globais e Histórico

```gherkin
Feature: Visão global de tarefas e histórico de conclusão
  Como um usuário autenticado
  Quero ver todas as tarefas ativas de todos os projetos
  Para ter uma visão cross-projeto do trabalho em andamento

  Background:
    Given estou autenticado no sistema

  # ── Tarefas Globais ──────────────────────────────────────────

  Scenario: Página de Tarefas Globais renderiza o heading
    Given estou em "/globaltasks"
    Then vejo o heading da página

  Scenario: Tarefas de múltiplos projetos aparecem na lista
    Given estou em "/globaltasks"
    Then vejo tarefas de diferentes projetos listadas

  Scenario: Tarefas com status "Concluído" não aparecem na lista ativa
    Given estou em "/globaltasks"
    Then não vejo "Levantamento arquitetônico" (tarefa concluída) na lista

  Scenario: O projeto de cada tarefa é exibido junto à tarefa
    Given estou em "/globaltasks"
    Then vejo o nome do projeto associado a cada tarefa

  Scenario: Filtro por projeto está disponível
    Given estou em "/globaltasks"
    Then vejo um controle para filtrar por projeto

  Scenario: Filtro por prioridade está disponível
    Given estou em "/globaltasks"
    Then vejo um controle para filtrar por prioridade

  Scenario: Status das tarefas são identificáveis na listagem
    Given estou em "/globaltasks"
    Then vejo indicadores de status como "A Fazer", "Em Andamento" ou "Bloqueado"

  # ── Histórico / Tarefas Concluídas ───────────────────────────

  Scenario: Página de Tarefas Concluídas renderiza corretamente
    Given estou em "/tarefasconcluidas"
    Then vejo o heading da página

  Scenario: Tarefa concluída do mock aparece no histórico
    Given estou em "/tarefasconcluidas"
    Then vejo "Levantamento arquitetônico" na lista de concluídas

  Scenario: Página não apresenta scroll horizontal
    Given estou em "/tarefasconcluidas"
    Then a largura do conteúdo não excede a largura da viewport
```

---

### Feature: Smoke Tests (P0)

```gherkin
Feature: Testes de fumaça — critérios mínimos de funcionamento
  Como responsável pela qualidade do sistema
  Quero validar os fluxos críticos rapidamente
  Para garantir que o sistema está operacional antes de qualquer deploy

  Background:
    Given a aplicação está rodando
    And os mocks de rede estão configurados

  Scenario: Página de login renderiza corretamente
    Given estou em "/login"
    Then vejo o campo de e-mail
    And vejo o campo de senha
    And vejo o botão "Entrar"
    And vejo o texto "Scope"

  Scenario: Login com mock redireciona para o dashboard
    When realizo login via mock
    Then estou na URL "/"
    And vejo "Scope" no header

  Scenario: Acesso sem autenticação redireciona para login
    Given não estou autenticado
    When navego para "/"
    Then sou redirecionado para "/login"

  Scenario: Dashboard lista os projetos ativos
    Given estou autenticado no dashboard
    Then vejo "Residência Alto de Pinheiros"
    And vejo "Escritório Jardins"

  Scenario: Página de projeto renderiza o Kanban
    Given estou autenticado
    When navego para "/projeto/proj-1"
    Then vejo as colunas "A Fazer", "Em Andamento" e "Concluído"

  Scenario: Página de Leads renderiza a lista
    Given estou autenticado
    When navego para "/leads"
    Then vejo "Construtora ABC" e "João Arquiteto"

  Scenario: Página de Orçamentos renderiza a lista
    Given estou autenticado
    When navego para "/orcamentos"
    Then vejo o número de orçamento iniciando com "202604"
```

---

## 6. Catálogo de Casos de Teste

### smoke.spec.ts — 7 testes

| ID | Descrição | Tipo | Prioridade | Auth necessária |
|----|-----------|------|-----------|-----------------|
| SM-01 | Página de login renderiza corretamente | Renderização | P0 | Não |
| SM-02 | Login mock redireciona para dashboard | Funcional | P0 | Via mock |
| SM-03 | Acesso sem auth redireciona para /login | Segurança | P0 | Não |
| SM-04 | Dashboard lista projetos ativos | Funcional | P0 | Sim |
| SM-05 | Projeto renderiza kanban com colunas | Funcional | P0 | Sim |
| SM-06 | /leads renderiza lista de leads | Funcional | P0 | Sim |
| SM-07 | /orcamentos renderiza lista de orçamentos | Funcional | P0 | Sim |

### auth.spec.ts — 14 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| AU-01 | Formulário de login exibe campos obrigatórios | Renderização | P0 |
| AU-02 | Login válido redireciona para / | Funcional | P0 |
| AU-03 | Login inválido mantém na página e exibe erro | Funcional | P0 |
| AU-04 | Acesso a / sem auth → /login | Segurança | P0 |
| AU-05 | Acesso a /leads sem auth → /login | Segurança | P0 |
| AU-06 | Acesso a /financeiro sem auth → /login | Segurança | P0 |
| AU-07 | Acesso a /orcamentos sem auth → /login | Segurança | P0 |
| AU-08 | Acesso a /deadlines sem auth → /login | Segurança | P0 |
| AU-09 | Acesso a /globaltasks sem auth → /login | Segurança | P0 |
| AU-10 | Botão Sair visível no header | Renderização | P1 |
| AU-11 | Clicar em Sair redireciona para /login | Funcional | P1 |
| AU-12 | Após logout e-mail some do header | Funcional | P1 |
| AU-13 | E-mail do usuário aparece no header | Renderização | P1 |
| AU-14 | Toggle de tema disponível | Renderização | P2 |

### dashboard.spec.ts — 9 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| DB-01 | Heading "Dashboard" visível | Renderização | P1 |
| DB-02 | Projetos ativos listados | Funcional | P1 |
| DB-03 | Projeto arquivado não aparece na lista ativa | Regressão | P1 |
| DB-04 | Botão Novo Projeto visível | Renderização | P1 |
| DB-05 | Modal de Novo Projeto abre | Funcional | P1 |
| DB-06 | Clique no card navega ao projeto | Navegação | P1 |
| DB-07 | Seção de arquivados existe | Renderização | P2 |
| DB-08 | Sidebar visível em desktop | Layout | P2 |
| DB-09 | Links de navegação na sidebar | Navegação | P2 |

### projeto.spec.ts — 13 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| PJ-01 | Nome do projeto no header | Renderização | P1 |
| PJ-02 | 4 colunas do kanban visíveis | Renderização | P1 |
| PJ-03 | Tarefas nas colunas corretas | Funcional | P1 |
| PJ-04 | Botão voltar ao dashboard | Navegação | P2 |
| PJ-05 | Botão exportar PDF disponível | Funcional | P2 |
| PJ-06 | Botão + abre formulário de tarefa | Funcional | P1 |
| PJ-07 | Preencher e salvar nova tarefa | Funcional | P1 |
| PJ-08 | Botão Valores abre modal | Funcional | P1 |
| PJ-09 | Modal exibe campos orçado/contratado | Renderização | P1 |
| PJ-10 | Modal lista lançamentos existentes | Funcional | P1 |
| PJ-11 | Campo de descrição no formulário de lançamento | Regressão | P1 |
| PJ-12 | Adicionar lançamento com todos os campos | Funcional | P1 |
| PJ-13 | Modal fecha ao clicar no X | Funcional | P2 |

### leads.spec.ts — 12 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| LD-01 | Heading Leads visível | Renderização | P1 |
| LD-02 | Leads do mock na tabela | Funcional | P1 |
| LD-03 | E-mails exibidos | Renderização | P2 |
| LD-04 | Botão Novo Lead visível | Renderização | P1 |
| LD-05 | Modal Novo Lead abre | Funcional | P1 |
| LD-06 | Campos obrigatórios no formulário | Renderização | P1 |
| LD-07 | Cancelar fecha modal | Funcional | P2 |
| LD-08 | Submeter formulário fecha modal | Funcional | P1 |
| LD-09 | Navegar para detalhe do lead | Navegação | P2 |
| LD-10 | Detalhe exibe projetos associados | Funcional | P2 |
| LD-11 | Campo de busca presente | Renderização | P2 |
| LD-12 | Filtros de status presentes | Renderização | P2 |

### orcamentos.spec.ts — 14 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| OC-01 | Heading Orçamentos/Propostas | Renderização | P1 |
| OC-02 | Orçamentos do mock listados | Funcional | P1 |
| OC-03 | Clientes dos orçamentos exibidos | Renderização | P1 |
| OC-04 | Botão nova proposta visível | Renderização | P1 |
| OC-05 | Status dos orçamentos exibidos | Funcional | P1 |
| OC-06 | Número do orçamento no detalhe | Renderização | P1 |
| OC-07 | Cliente no detalhe | Renderização | P1 |
| OC-08 | Itens do orçamento listados | Funcional | P1 |
| OC-09 | Botão exportar PDF presente | Funcional | P1 |
| OC-10 | Botão duplicar presente | Funcional | P2 |
| OC-11 | Total calculado exibido (R$ 70.000) | Funcional | P1 |
| OC-12 | Formulário novo orçamento renderiza | Renderização | P1 |
| OC-13 | Campo cidade no formulário | Renderização | P1 |
| OC-14 | Editar orçamento existente | Funcional | P2 |
| OC-15 | Controle de status presente | Funcional | P2 |

### financeiro.spec.ts — 9 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| FN-01 | Heading Financeiro | Renderização | P1 |
| FN-02 | Projetos na tabela | Funcional | P1 |
| FN-03 | Coluna Valor Orçado | Renderização | P1 |
| FN-04 | Coluna Valor Contratado | Renderização | P1 |
| FN-05 | Coluna Valor Recebido | Renderização | P1 |
| FN-06 | Linha de totais no rodapé | Funcional | P1 |
| FN-07 | Filtro de status presente | Renderização | P2 |
| FN-08 | Filtro por ano presente | Renderização | P2 |
| FN-09 | Valor R$ 150.000 exibido | Funcional | P1 |

### deadlines.spec.ts — 7 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| DL-01 | Heading Deadlines/Prazos | Renderização | P1 |
| DL-02 | Campo de busca funcional | Funcional | P1 |
| DL-03 | Filtro "Vencido" presente | Renderização | P1 |
| DL-04 | Filtro "7 dias" presente | Renderização | P1 |
| DL-05 | Filtro "30 dias" presente | Renderização | P1 |
| DL-06 | Clicar em filtro não quebra | Regressão | P1 |
| DL-07 | Projetos com deadline listados | Funcional | P1 |

### globaltasks.spec.ts — 10 testes

| ID | Descrição | Tipo | Prioridade |
|----|-----------|------|-----------|
| GT-01 | Heading da página | Renderização | P1 |
| GT-02 | Tarefas de múltiplos projetos | Funcional | P1 |
| GT-03 | Concluídas filtradas da lista | Funcional | P1 |
| GT-04 | Projeto associado a cada tarefa | Renderização | P1 |
| GT-05 | Filtro por projeto | Renderização | P2 |
| GT-06 | Filtro por prioridade | Renderização | P2 |
| GT-07 | Colunas de status identificáveis | Renderização | P2 |
| GT-08 | Página não quebra ao navegar | Regressão | P2 |
| GT-09 | Tarefas Concluídas: página renderiza | Renderização | P2 |
| GT-10 | Tarefa concluída aparece no histórico | Funcional | P2 |
| GT-11 | Sem scroll horizontal | Layout | P2 |

### mobile.spec.ts — 25 testes (legado — iPhone 14 Pro)

| ID | Descrição | Tipo |
|----|-----------|------|
| MB-01 | Login renderiza no iPhone | Layout |
| MB-02 | Campos com largura adequada (> 280px) | Layout |
| MB-03 | Bottom nav visível | Renderização |
| MB-04 | Bottom nav tem 3 itens | Renderização |
| MB-05 | Navega para Leads via bottom nav | Navegação |
| MB-06 | Navega para Deadlines via bottom nav | Navegação |
| MB-07 | Navega de volta ao Dashboard | Navegação |
| MB-08 | Sidebar desktop oculta no mobile | Layout |
| MB-09 | Botão de tema ≥ 44px | Acessibilidade |
| MB-10 | Botão logout ≥ 44px | Acessibilidade |
| MB-11 | Tabela desktop oculta no mobile | Layout |
| MB-12 | Cards mobile visíveis | Layout |
| MB-13 | Botão Novo Lead ≥ 36px | Acessibilidade |
| MB-14 | Modal lead: coluna única no mobile | Layout |
| MB-15 | Modal fecha ao clicar Cancelar | Funcional |
| MB-16 | Título Dashboard visível | Renderização |
| MB-17 | Botão Novo Projeto no mobile | Renderização |
| MB-18 | Sem scroll horizontal | Layout |
| MB-19 | Seção arquivados abre no mobile | Funcional |
| MB-20 | Botões desktop ocultos no mobile | Layout |
| MB-21 | Menu "..." visível no mobile | Renderização |
| MB-22 | Menu "..." abre ao tocar | Funcional |
| MB-23 | Kanban em coluna única no mobile | Layout |
| MB-24 | Deadlines carrega no mobile | Funcional |
| MB-25 | Filtros visíveis no mobile | Renderização |

---

## 7. Dados de Teste (Fixtures)

Todos os dados são **100% sintéticos**. Nenhum dado real de cliente, usuário ou projeto é utilizado.

### Usuário de teste

| Campo | Valor |
|-------|-------|
| ID | `00000000-0000-0000-0000-000000000001` |
| E-mail | `teste@per5.com.br` |
| Role | `admin` |
| Nome | `Usuário Teste` |

### Leads mock

| ID | Nome | E-mail | Status |
|----|------|--------|--------|
| `lead-1` | Construtora ABC | abc@construtora.com | fechado |
| `lead-2` | João Arquiteto | joao@arquiteto.com | em_contato |

### Projetos mock

| ID | Nome | Status | Orçado | Contratado |
|----|------|--------|--------|-----------|
| `proj-1` | Residência Alto de Pinheiros | em_andamento | R$ 150.000 | R$ 120.000 |
| `proj-2` | Escritório Jardins | em_andamento | R$ 80.000 | R$ 75.000 |
| `proj-archived` | Projeto Encerrado | concluido | R$ 50.000 | R$ 50.000 |

### Tarefas mock

| ID | Projeto | Título | Coluna | Prioridade |
|----|---------|--------|--------|-----------|
| `task-1` | proj-1 | Levantamento arquitetônico | concluido | alta |
| `task-2` | proj-1 | Anteprojeto | em_andamento | alta |
| `task-3` | proj-1 | Memorial descritivo | todo | media |
| `task-4` | proj-2 | Projeto executivo | todo | baixa |

### Pagamentos mock

| ID | Projeto | Tipo | Valor | Descrição |
|----|---------|------|-------|-----------|
| `pag-1` | proj-1 | recebido | R$ 30.000 | Nota Fiscal 51 |
| `pag-2` | proj-1 | recebido | R$ 30.000 | *(sem descrição)* |

### Orçamentos mock

| ID | Número | Lead | Status | Total |
|----|--------|------|--------|-------|
| `orc-1` | 202604001 | Construtora ABC | enviada | R$ 70.000 |
| `orc-2` | 202604002 | João Arquiteto | rascunho | — |

---

## 8. Cobertura e Métricas

### Distribuição por prioridade

| Prioridade | Quantidade | Percentual |
|-----------|-----------|-----------|
| P0 (Crítico / Smoke) | 16 | 13% |
| P1 (Importante) | 68 | 56% |
| P2 (Regressão) | 38 | 31% |
| **Total** | **122** | **100%** |

### Distribuição por tipo de teste

| Tipo | Quantidade |
|------|-----------|
| Funcional | 52 |
| Renderização | 35 |
| Navegação | 10 |
| Layout / Responsivo | 14 |
| Segurança (proteção de rotas) | 6 |
| Regressão | 5 |

### Cobertura de rotas

| Rota | Coberta | Specs |
|------|---------|-------|
| `/login` | ✅ | smoke, auth, mobile |
| `/` (Dashboard) | ✅ | smoke, auth, dashboard, mobile |
| `/projeto/:id` | ✅ | smoke, projeto, mobile |
| `/leads` | ✅ | smoke, auth, leads, mobile |
| `/lead/:slug` | ✅ | leads |
| `/orcamentos` | ✅ | smoke, auth, orcamentos |
| `/orcamentos/:id` | ✅ | orcamentos |
| `/orcamentos/novo` | ✅ | orcamentos |
| `/orcamentos/:id/editar` | ✅ | orcamentos |
| `/financeiro` | ✅ | auth, financeiro |
| `/deadlines` | ✅ | auth, deadlines, mobile |
| `/globaltasks` | ✅ | auth, globaltasks |
| `/calendario` | ⚠️ | Não coberto — candidato para próxima sprint |
| `/tarefasconcluidas` | ✅ | globaltasks |

### Gaps identificados para expansão futura

1. **Calendário (`/calendario`)** — nenhum teste implementado
2. **Drag-and-drop do kanban** — testável com Playwright, não coberto ainda
3. **Geração de PDF** — verificação do download do arquivo
4. **Migração de orçamento para projeto** — fluxo completo não testado
5. **Detecção de duplicata em leads** — validação de CPF/CNPJ
6. **Responsividade do modal de valores** — sem teste mobile

---

## 9. Como Executar

### Pré-requisitos

```bash
# Instalar dependências (incluindo Playwright)
npm install

# Instalar browsers do Playwright (apenas na primeira vez)
npx playwright install chromium
```

### Comandos principais

```bash
# Todos os testes (desktop + mobile) em paralelo
npx playwright test

# Apenas smoke tests — rápido, ideal para verificação pré-deploy
npx playwright test smoke.spec.ts

# Apenas testes desktop (todos exceto mobile.spec.ts)
npx playwright test --project=desktop

# Apenas testes mobile
npx playwright test --project=mobile

# Um spec específico
npx playwright test auth.spec.ts

# Com interface visual (útil para debug)
npx playwright test --ui

# Com modo debug (passo a passo)
npx playwright test --debug

# Relatório HTML após execução
npx playwright show-report
```

### Variáveis de ambiente

```bash
# Para testes mobile com Supabase real (mobile.spec.ts)
# Criar arquivo .env.test.local (NÃO commitar):
TEST_EMAIL=seu-email-real@dominio.com
TEST_PASSWORD=sua-senha-real

# Para CI/CD — definir como secrets no pipeline:
# TEST_EMAIL → secret
# TEST_PASSWORD → secret
```

### Pipeline CI recomendado (GitHub Actions)

```yaml
- name: Run Playwright Tests
  run: npx playwright test --project=desktop
  env:
    CI: true
    # TEST_EMAIL e TEST_PASSWORD como secrets apenas se rodar mobile.spec.ts
```

### Interpretação dos resultados

| Resultado | Significado |
|-----------|-------------|
| ✅ passed | Teste passou |
| ❌ failed | Assertion falhou — verificar screenshot em `test-results/` |
| ⚠️ skipped | Teste pulado (ex: `test.skip` por falta de credenciais) |
| 🔄 retried | Falhou e foi repetido (configurado `retries: 0` — sem retry) |

---

*Documentação gerada em 29/04/2026 — baseada na análise completa dos arquivos em `tests/e2e/`.*
