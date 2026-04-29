/**
 * Test fixtures — 100% synthetic data.
 * No real credentials, no real UUIDs, no real client data.
 * CPF/CNPJ values are sequentially invalid (fail check-digit validation).
 */

export const MOCK_USER = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'teste@per5.com.br',
  role: 'admin',
  name: 'Usuário Teste',
  aud: 'authenticated',
  created_at: '2024-01-01T00:00:00Z',
}

export const MOCK_SESSION = {
  access_token: 'mock-access-token',
  refresh_token: 'mock-refresh-token',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer',
  user: MOCK_USER,
}

export const MOCK_LEADS = [
  {
    id: 'lead-1',
    nome: 'Construtora ABC',
    email: 'abc@construtora.com',
    telefone: '(11) 99999-0001',
    cpf_cnpj: '12.345.678/0001-90',
    status: 'fechado',
    created_at: '2024-01-10T00:00:00Z',
  },
  {
    id: 'lead-2',
    nome: 'João Arquiteto',
    email: 'joao@arquiteto.com',
    telefone: '(11) 99999-0002',
    cpf_cnpj: '123.456.789-00',
    status: 'em_contato',
    created_at: '2024-02-15T00:00:00Z',
  },
]

export const MOCK_PROJECTS = [
  {
    id: 'proj-1',
    nome: 'Residência Alto de Pinheiros',
    status: 'em_andamento',
    lead_id: 'lead-1',
    valor_orcado: 150000,
    valor_contratado: 120000,
    deadline: '2026-12-31',
    link_drive: 'https://drive.google.com/mock',
    created_at: '2024-01-15T00:00:00Z',
  },
  {
    id: 'proj-2',
    nome: 'Escritório Jardins',
    status: 'em_andamento',
    lead_id: 'lead-2',
    valor_orcado: 80000,
    valor_contratado: 75000,
    deadline: '2026-09-30',
    link_drive: 'https://drive.google.com/mock',
    created_at: '2024-03-01T00:00:00Z',
  },
  {
    id: 'proj-archived',
    nome: 'Projeto Encerrado',
    status: 'concluido',
    lead_id: 'lead-1',
    valor_orcado: 50000,
    valor_contratado: 50000,
    deadline: '2025-06-30',
    link_drive: null,
    created_at: '2023-06-01T00:00:00Z',
  },
]

export const MOCK_TASKS = [
  {
    id: 'task-1',
    projeto_id: 'proj-1',
    titulo: 'Levantamento arquitetônico',
    status: 'concluido',
    prioridade: 'alta',
    created_at: '2024-01-20T00:00:00Z',
  },
  {
    id: 'task-2',
    projeto_id: 'proj-1',
    titulo: 'Anteprojeto',
    status: 'em_andamento',
    prioridade: 'alta',
    created_at: '2024-02-01T00:00:00Z',
  },
  {
    id: 'task-3',
    projeto_id: 'proj-1',
    titulo: 'Memorial descritivo',
    status: 'todo',
    prioridade: 'media',
    created_at: '2024-02-10T00:00:00Z',
  },
  {
    id: 'task-4',
    projeto_id: 'proj-2',
    titulo: 'Projeto executivo',
    status: 'todo',
    prioridade: 'baixa',
    created_at: '2024-03-10T00:00:00Z',
  },
]

export const MOCK_PAYMENTS = [
  {
    id: 'pag-1',
    projeto_id: 'proj-1',
    tipo: 'recebido',
    valor: 30000,
    descricao: 'Nota Fiscal 51',
    data: '2024-04-01',
  },
  {
    id: 'pag-2',
    projeto_id: 'proj-1',
    tipo: 'recebido',
    valor: 30000,
    descricao: null,
    data: '2024-06-01',
  },
]

export const MOCK_ORCAMENTOS = [
  {
    id: 'orc-1',
    numero: 202604001,
    lead_id: 'lead-1',
    status: 'enviada',
    cidade: 'São Paulo',
    itens: [
      { descricao: 'Projeto arquitetônico', valor: 50000 },
      { descricao: 'Projeto estrutural',    valor: 20000 },
    ],
    total: 70000,
    created_at: '2026-04-01T00:00:00Z',
  },
  {
    id: 'orc-2',
    numero: 202604002,
    lead_id: 'lead-2',
    status: 'rascunho',
    cidade: 'Campinas',
    itens: [],
    total: 0,
    created_at: '2026-04-15T00:00:00Z',
  },
]
