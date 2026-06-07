# Gestão de Mudanças de Processo
## Documentação de Projeto — Agile Scrum

**Stack:** React + TypeScript · Supabase · Cloudflare Pages · Make  
**Versão:** 1.0 · Junho de 2026  
**Metodologia:** Agile Scrum — sprints de 2 semanas (exceto Sprint 4 e 5: 1 semana)

---

## Visão Geral das Sprints

| Sprint | Nome | Duração | Objetivo |
|---|---|---|---|
| Sprint 1 | Fundação & Infraestrutura | 2 semanas | Setup completo do projeto, banco, auth e deploy |
| Sprint 2 | Gestão de Pessoas & Propostas | 2 semanas | CRUD de propostas e pessoas com seleção + e-mail |
| Sprint 3 | Motor de Aprovação | 2 semanas | Votação, quórum e transições de status |
| Sprint 4 | Notificações via Make | 1 semana | Webhooks Supabase → Make → E-mail e Slack |
| Sprint 5 | Histórico, Versões & Polimento | 1 semana | Auditoria, versões de processos e QA final |

**Duração total estimada:** 8 semanas

---

## Fluxo de Status das Propostas

```
[RASCUNHO]
    │
    │ Solicitante envia para revisão
    ▼
[EM REVISÃO]
    │
    ├─── Aprovador solicita ajuste ──► [AJUSTE SOLICITADO]
    │                                         │
    │                             Solicitante corrige e resubmete
    │                                         │
    │                             ◄───────────┘ (volta para Em Revisão)
    │
    ├─── Aprovador rejeita ──────────────► [REJEITADO]
    │
    └─── Quórum atingido ────────────────► [APROVADO]
                                           Operação comunicada via Make
```

---

## Banco de Dados — Schema Completo

```sql
-- Pessoas cadastradas no sistema
CREATE TABLE people (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  role        TEXT NOT NULL CHECK (role IN ('solicitante', 'aprovador', 'observador', 'admin')),
  area        TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Configuração global de quórum
CREATE TABLE quorum_config (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule        TEXT NOT NULL CHECK (rule IN ('todos', 'maioria', 'basta_um')),
  updated_at  TIMESTAMPTZ DEFAULT now(),
  updated_by  UUID REFERENCES people(id)
);

-- Propostas de mudança
CREATE TABLE proposals (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title               TEXT NOT NULL,
  area                TEXT NOT NULL,
  version             TEXT,
  requester_id        UUID NOT NULL REFERENCES people(id),
  status              TEXT NOT NULL DEFAULT 'rascunho'
                        CHECK (status IN ('rascunho','em_revisao','ajuste_solicitado','aprovado','rejeitado')),
  current_process     TEXT,
  proposed_process    TEXT,
  justification       TEXT,
  quorum_rule         TEXT NOT NULL CHECK (quorum_rule IN ('todos','maioria','basta_um')),
  submitted_at        TIMESTAMPTZ,
  resolved_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- Aprovadores vinculados a uma proposta
CREATE TABLE proposal_approvers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  UNIQUE(proposal_id, person_id)
);

-- Observadores/consentidores vinculados a uma proposta
CREATE TABLE proposal_observers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  UNIQUE(proposal_id, person_id)
);

-- Votos dos aprovadores
CREATE TABLE votes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  decision     TEXT NOT NULL CHECK (decision IN ('aprovado','rejeitado','ajuste_solicitado')),
  comment      TEXT,
  voted_at     TIMESTAMPTZ DEFAULT now(),
  UNIQUE(proposal_id, person_id)
);

-- Checklist de validação por proposta
CREATE TABLE checklist_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  checked      BOOLEAN DEFAULT false,
  checked_by   UUID REFERENCES people(id),
  checked_at   TIMESTAMPTZ
);

-- Log de auditoria (histórico de todas as ações)
CREATE TABLE audit_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID REFERENCES proposals(id) ON DELETE SET NULL,
  person_id    UUID REFERENCES people(id),
  action       TEXT NOT NULL,
  old_status   TEXT,
  new_status   TEXT,
  metadata     JSONB,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Processos aprovados e publicados (controle de versão)
CREATE TABLE processes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id       UUID REFERENCES proposals(id),
  title             TEXT NOT NULL,
  area              TEXT NOT NULL,
  version           TEXT NOT NULL,
  content           TEXT NOT NULL,
  approved_by       JSONB,
  published_at      TIMESTAMPTZ DEFAULT now()
);
```

---

## Cenários Make — Webhooks

| Cenário | Gatilho | Ação Make |
|---|---|---|
| 1. Proposta enviada | INSERT proposals (status = em_revisao) | E-mail para todos os aprovadores |
| 2. Voto registrado | INSERT votes | E-mail para o solicitante |
| 3. Proposta aprovada | UPDATE proposals (status = aprovado) | E-mail solicitante + observadores + Slack |
| 4. Proposta rejeitada | UPDATE proposals (status = rejeitado) | E-mail solicitante + observadores |
| 5. Ajuste solicitado | UPDATE proposals (status = ajuste_solicitado) | E-mail para o solicitante |

---

---

# Sprint 1 — Fundação & Infraestrutura

**Período:** Semanas 1–2  
**Objetivo:** Base técnica funcionando — projeto criado, banco configurado, auth ativa e deploy no Cloudflare Pages.

---

## Meta da Sprint

Ao final desta sprint, o sistema deve ter:
- Projeto React + TS rodando localmente e publicado no Cloudflare Pages
- Supabase com schema completo criado e Row-Level Security ativado
- Login com Google SSO ou Magic Link funcionando
- Rotas protegidas (só acessa logado)
- Layout base com menu de navegação

---

## Backlog da Sprint 1

### US-01 — Setup do Projeto Frontend
**Como** desenvolvedor  
**Quero** um projeto React + TypeScript configurado com Vite, Tailwind e shadcn/ui  
**Para** ter a base técnica pronta para desenvolvimento

**Tarefas:**
- [ ] `npm create vite@latest` com template React + TypeScript
- [ ] Instalar e configurar Tailwind CSS
- [ ] Instalar e configurar shadcn/ui
- [ ] Instalar dependências: `@supabase/supabase-js`, `@tanstack/react-query`, `react-router-dom`, `zustand`
- [ ] Configurar variáveis de ambiente (`.env.local`) para Supabase URL e anon key
- [ ] Criar estrutura de pastas do projeto

**Critérios de aceite:**
- `npm run dev` sobe sem erros
- Tailwind aplicado na página inicial
- Componente Button do shadcn/ui renderizando

**Story Points:** 3

---

### US-02 — Estrutura de Pastas e Rotas
**Como** desenvolvedor  
**Quero** uma estrutura de rotas e pastas organizada  
**Para** facilitar o desenvolvimento e manutenção

**Estrutura de pastas:**
```
src/
├── components/
│   ├── ui/              # shadcn/ui components
│   ├── layout/          # Header, Sidebar, Layout
│   └── shared/          # StatusBadge, PersonSelect, etc.
├── pages/
│   ├── Dashboard.tsx
│   ├── NewProposal.tsx
│   ├── ProposalDetail.tsx
│   ├── People.tsx
│   ├── Processes.tsx
│   └── Settings.tsx
├── hooks/               # useProposals, usePeople, useVotes
├── lib/
│   ├── supabase.ts      # client Supabase
│   └── queryClient.ts   # TanStack Query config
├── stores/              # Zustand stores
├── types/               # TypeScript interfaces
└── utils/               # helpers
```

**Rotas:**
```
/                → Dashboard (lista de propostas)
/proposta/nova   → Formulário nova proposta
/proposta/:id    → Detalhe da proposta + votação
/pessoas         → Gestão de pessoas
/processos       → Processos aprovados publicados
/configuracoes   → Quórum, Make webhook, Slack
/login           → Página de login
```

**Critérios de aceite:**
- Todas as rotas navegam sem erro 404
- Layout com header e menu lateral renderizado em todas as páginas protegidas

**Story Points:** 2

---

### US-03 — Schema do Banco de Dados no Supabase
**Como** desenvolvedor  
**Quero** o schema SQL completo criado no Supabase  
**Para** ter a estrutura de dados pronta para o sistema

**Tarefas:**
- [ ] Criar todas as tabelas conforme schema definido acima
- [ ] Configurar Row-Level Security (RLS) em todas as tabelas
- [ ] Criar índices para `proposal_id` nas tabelas relacionadas
- [ ] Inserir registro padrão na tabela `quorum_config` (regra: `todos`)
- [ ] Inserir itens padrão do checklist para novas propostas
- [ ] Testar queries básicas no SQL Editor do Supabase

**Políticas RLS básicas:**
```sql
-- Usuários autenticados podem ler todas as propostas
CREATE POLICY "read_proposals" ON proposals FOR SELECT TO authenticated USING (true);

-- Apenas o solicitante pode editar rascunhos
CREATE POLICY "edit_own_draft" ON proposals FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() AND status = 'rascunho');

-- Aprovadores podem inserir votos
CREATE POLICY "insert_votes" ON votes FOR INSERT TO authenticated WITH CHECK (true);
```

**Critérios de aceite:**
- Todas as tabelas criadas sem erro
- RLS ativado em todas as tabelas
- Query de leitura de proposals retorna dados corretamente

**Story Points:** 5

---

### US-04 — Autenticação com Supabase Auth
**Como** usuário  
**Quero** fazer login com Google ou e-mail (Magic Link)  
**Para** acessar o sistema de forma segura

**Tarefas:**
- [ ] Configurar Google OAuth no painel do Supabase
- [ ] Configurar Magic Link (e-mail) como fallback
- [ ] Criar página `/login` com botão "Entrar com Google" e campo de e-mail
- [ ] Criar hook `useAuth` para gerenciar sessão
- [ ] Criar componente `ProtectedRoute` — redireciona para `/login` se não autenticado
- [ ] Persisitir sessão com `supabase.auth.onAuthStateChange`

**Critérios de aceite:**
- Login com Google funciona end-to-end
- Magic Link recebido no e-mail e login funciona
- Rotas protegidas redirecionam para `/login` sem sessão
- Logout funciona e limpa a sessão

**Story Points:** 5

---

### US-05 — Layout Base e Navegação
**Como** usuário  
**Quero** um layout com menu de navegação claro  
**Para** acessar todas as funcionalidades do sistema

**Componentes:**
- `Header` — logo, nome do usuário logado, botão de logout
- `Sidebar` — links: Dashboard, Nova Proposta, Pessoas, Processos, Configurações
- `Layout` — wrapper que aplica header + sidebar em todas as páginas internas
- `StatusBadge` — badge colorido por status (rascunho=cinza, em_revisao=azul, aprovado=verde, rejeitado=vermelho, ajuste=amarelo)

**Critérios de aceite:**
- Layout responsivo (mobile: sidebar colapsável)
- Menu destaca a rota ativa
- Nome e avatar do usuário visíveis no header

**Story Points:** 3

---

### US-06 — Deploy no Cloudflare Pages
**Como** time  
**Quero** o projeto publicado no Cloudflare Pages  
**Para** ter um ambiente de staging acessível durante o desenvolvimento

**Tarefas:**
- [ ] Conectar repositório Git ao Cloudflare Pages
- [ ] Configurar build command: `npm run build`
- [ ] Configurar output directory: `dist`
- [ ] Adicionar variáveis de ambiente no painel do Cloudflare Pages:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- [ ] Configurar domínio customizado (opcional)
- [ ] Testar login e navegação no ambiente publicado

**Critérios de aceite:**
- Build passa sem erros no Cloudflare Pages
- URL pública acessível
- Login funciona no ambiente publicado

**Story Points:** 2

---

## Definição de Pronto — Sprint 1

- [ ] Projeto React + TS rodando local sem erros
- [ ] Todas as rotas navegáveis
- [ ] Schema SQL criado no Supabase com RLS ativo
- [ ] Login com Google e Magic Link funcionando
- [ ] Deploy publicado e acessível no Cloudflare Pages
- [ ] Layout com header e sidebar renderizado

---

---

# Sprint 2 — Gestão de Pessoas & Propostas

**Período:** Semanas 3–4  
**Objetivo:** Usuário consegue cadastrar pessoas no sistema e criar uma proposta completa com seleção de aprovadores e observadores.

---

## Meta da Sprint

Ao final desta sprint, o sistema deve ter:
- CRUD completo de pessoas (nome, e-mail, papel, área)
- Formulário completo de nova proposta com todos os campos
- Seleção de aprovadores e observadores com busca por nome/e-mail
- Dashboard com lista de propostas por status
- Proposta salva como rascunho e enviável para revisão

---

## Backlog da Sprint 2

### US-07 — CRUD de Pessoas
**Como** administrador  
**Quero** cadastrar, editar e remover pessoas do sistema  
**Para** que elas possam ser selecionadas como solicitantes, aprovadores ou observadores

**Campos do cadastro:**
- Nome completo (obrigatório)
- E-mail (obrigatório, único)
- Papel: Solicitante / Aprovador / Observador / Admin
- Área / Setor (texto livre)

**Tarefas:**
- [ ] Página `/pessoas` com tabela listando todas as pessoas
- [ ] Modal "Adicionar Pessoa" com formulário validado
- [ ] Modal "Editar Pessoa"
- [ ] Botão "Remover" com confirmação (não remove se tiver proposta associada)
- [ ] Hook `usePeople` — queries e mutations via TanStack Query + Supabase
- [ ] Busca/filtro por nome ou e-mail na tabela

**Critérios de aceite:**
- Pessoa criada aparece imediatamente na lista (cache invalidado)
- E-mail duplicado exibe mensagem de erro clara
- Pessoa com proposta vinculada não pode ser removida (erro amigável)

**Story Points:** 5

---

### US-08 — Formulário de Nova Proposta
**Como** solicitante  
**Quero** preencher um formulário com todos os campos da proposta  
**Para** submeter uma mudança de processo formalmente

**Campos (conforme documento de requisitos):**
- Título da mudança (obrigatório)
- Área / Setor (select com áreas cadastradas + opção livre)
- Versão (ex: v1.0, v2.1 — texto livre)
- Solicitante (select de pessoas com papel "solicitante" ou "admin")
- Aprovadores (multi-select — mínimo 1 obrigatório)
- Observadores / Consentidores (multi-select — opcional)
- Como era — situação atual (textarea)
- Como ficará — proposta (textarea)
- Justificativa (textarea)
- Regra de quórum para esta proposta (todos / maioria / basta um)

**Tarefas:**
- [ ] Página `/proposta/nova` com formulário em steps (wizard de 3 etapas):
  - Step 1: Informações gerais (título, área, versão, solicitante)
  - Step 2: Conteúdo (como era, como ficará, justificativa)
  - Step 3: Pessoas e quórum (aprovadores, observadores, regra)
- [ ] Componente `PersonSelect` — busca pessoas pelo nome/e-mail, exibe nome + e-mail + papel
- [ ] Validação de campos obrigatórios antes de avançar cada step
- [ ] Botão "Salvar Rascunho" — salva sem enviar para revisão
- [ ] Botão "Enviar para Revisão" — muda status para `em_revisao` e dispara webhook Make
- [ ] Hook `useCreateProposal` com mutation no Supabase

**Critérios de aceite:**
- Todos os campos salvam corretamente no banco
- Não é possível enviar para revisão sem ao menos 1 aprovador
- Proposta salva como rascunho pode ser editada depois
- Após envio para revisão, redireciona para a página de detalhe da proposta

**Story Points:** 8

---

### US-09 — Dashboard de Propostas
**Como** usuário  
**Quero** ver todas as propostas organizadas por status  
**Para** acompanhar o andamento das mudanças

**Tarefas:**
- [ ] Página `/` com cards ou tabela de propostas
- [ ] Filtro por status (tabs: Todas / Rascunho / Em Revisão / Aprovado / Rejeitado)
- [ ] Filtro por área
- [ ] Card da proposta exibe: título, área, versão, solicitante, status, data de submissão
- [ ] Badge colorido de status em cada card
- [ ] Clique no card navega para `/proposta/:id`
- [ ] Hook `useProposals` com query paginada
- [ ] Estado vazio amigável ("Nenhuma proposta encontrada")

**Critérios de aceite:**
- Propostas carregam corretamente do Supabase
- Filtros funcionam sem recarregar a página
- Loading state com skeleton cards durante carregamento

**Story Points:** 5

---

### US-10 — Detalhe da Proposta (visualização)
**Como** usuário  
**Quero** ver todos os detalhes de uma proposta em uma página dedicada  
**Para** entender o que está sendo proposto e quem está envolvido

**Seções da página:**
- Cabeçalho: título, status badge, versão, área, data de submissão
- Bloco "Como era / Como ficará" (side by side ou accordion)
- Bloco "Justificativa"
- Bloco "Aprovadores" — lista com nome, e-mail e status do voto (pendente/aprovado/rejeitado)
- Bloco "Observadores" — lista com nome e e-mail
- Bloco "Regra de quórum aplicada"
- Bloco "Histórico / Linha do tempo" (placeholder para Sprint 5)

**Critérios de aceite:**
- Todos os dados carregam corretamente
- Status de voto de cada aprovador visível
- Página acessível por qualquer usuário autenticado

**Story Points:** 5

---

### US-11 — Edição de Rascunho
**Como** solicitante  
**Quero** editar uma proposta que ainda está em rascunho  
**Para** corrigir informações antes de enviar para revisão

**Tarefas:**
- [ ] Botão "Editar" visível na página de detalhe apenas quando status = `rascunho`
- [ ] Reutilizar o formulário da US-08 com dados pré-preenchidos
- [ ] Mutation `useUpdateProposal`
- [ ] Impedir edição se status diferente de `rascunho` (exceto após ajuste solicitado — ver Sprint 3)

**Critérios de aceite:**
- Todos os campos editáveis em rascunho
- Salvar rascunho não muda o status
- Enviar para revisão a partir da edição funciona igual ao formulário novo

**Story Points:** 3

---

## Definição de Pronto — Sprint 2

- [ ] CRUD de pessoas funcionando com validação
- [ ] Formulário de proposta em 3 steps com todos os campos
- [ ] Proposta salva como rascunho e enviada para revisão com sucesso
- [ ] Dashboard com filtros por status funcionando
- [ ] Página de detalhe exibindo todos os dados corretamente
- [ ] Edição de rascunho funcionando

---

---

# Sprint 3 — Motor de Aprovação

**Período:** Semanas 5–6  
**Objetivo:** Aprovadores conseguem votar, o sistema calcula o quórum automaticamente e as transições de status acontecem sem intervenção manual.

---

## Meta da Sprint

Ao final desta sprint, o sistema deve ter:
- Aprovadores conseguem votar (aprovar / rejeitar / solicitar ajuste) com comentário
- Sistema calcula quórum automaticamente após cada voto
- Status da proposta muda automaticamente quando quórum é atingido
- Solicitante pode resubmeter após ajuste solicitado
- Checklist de validação por aprovador

---

## Backlog da Sprint 3

### US-12 — Interface de Votação para Aprovadores
**Como** aprovador  
**Quero** ver as propostas pendentes do meu voto e registrar minha decisão  
**Para** participar do processo de aprovação

**Tarefas:**
- [ ] Seção "Aguardando meu voto" no Dashboard (propostas onde sou aprovador e ainda não votei)
- [ ] Painel de votação na página de detalhe (visível apenas para aprovadores da proposta)
- [ ] 3 ações disponíveis:
  - **Aprovar** — campo de comentário opcional
  - **Rejeitar** — campo de comentário obrigatório
  - **Solicitar Ajuste** — campo de comentário obrigatório (descrever o que precisa mudar)
- [ ] Após votar, exibir o voto registrado (não editável)
- [ ] Hook `useCreateVote` com mutation no Supabase

**Critérios de aceite:**
- Aprovador que já votou vê seu voto registrado e não pode alterar
- Aprovador não vinculado à proposta não vê o painel de votação
- Comentário obrigatório em rejeição e ajuste solicitado é validado no frontend

**Story Points:** 5

---

### US-13 — Motor de Quórum Automático
**Como** sistema  
**Quero** calcular automaticamente se o quórum foi atingido após cada voto  
**Para** atualizar o status da proposta sem intervenção manual

**Regras implementadas via Supabase Database Function (trigger):**

```sql
-- Trigger executado após INSERT em votes
-- Calcula se quórum foi atingido e atualiza proposals.status
```

| Regra | Lógica |
|---|---|
| `todos` | Se todos aprovaram → `aprovado`. Se qualquer um rejeitou → `rejeitado`. |
| `maioria` | Se mais da metade aprovou → `aprovado`. Se mais da metade rejeitou → `rejeitado`. |
| `basta_um` | Se qualquer um aprovou → `aprovado`. |
| Qualquer regra | Se qualquer um solicitou ajuste → `ajuste_solicitado`. |

**Tarefas:**
- [ ] Criar função SQL `calculate_quorum(proposal_id UUID)` no Supabase
- [ ] Criar trigger `after_vote_insert` que chama a função
- [ ] Registrar ação no `audit_log` quando status muda
- [ ] Frontend atualiza status em tempo real via Supabase Realtime (subscription na tabela `proposals`)

**Critérios de aceite:**
- Status muda automaticamente após voto sem necessidade de F5
- Realtime funciona: badge de status atualiza na tela de todos os usuários simultaneamente
- Auditoria registrada em `audit_log` com old_status e new_status

**Story Points:** 8

---

### US-14 — Resubmissão após Ajuste Solicitado
**Como** solicitante  
**Quero** corrigir minha proposta após um aprovador solicitar ajuste  
**Para** resubmeter com as correções e retomar o processo

**Tarefas:**
- [ ] Quando status = `ajuste_solicitado`, exibir o comentário do aprovador com destaque
- [ ] Botão "Editar e Resubmeter" — abre formulário pré-preenchido
- [ ] Após salvar as correções, status volta para `em_revisao`
- [ ] Votos anteriores são mantidos no histórico (não são apagados)
- [ ] Novos votos são necessários (quórum recalculado a partir de zero)
- [ ] Registrar resubmissão no `audit_log`

**Critérios de aceite:**
- Solicitante consegue editar e resubmeter
- Comentário do aprovador visível durante a edição
- Status volta para `em_revisao` após resubmissão
- Histórico de votos anteriores preservado e visível

**Story Points:** 5

---

### US-15 — Checklist de Validação
**Como** aprovador  
**Quero** marcar itens de um checklist de validação antes de votar  
**Para** garantir que todos os critérios mínimos foram verificados

**Itens padrão do checklist:**
1. O impacto operacional foi avaliado?
2. A documentação está clara e compreensível?
3. As áreas afetadas foram comunicadas?
4. A mudança está alinhada com as diretrizes da empresa?

**Tarefas:**
- [ ] Exibir checklist na página de detalhe para aprovadores
- [ ] Cada item pode ser marcado/desmarcado individualmente
- [ ] Registro de quem marcou e quando (campo `checked_by`, `checked_at`)
- [ ] Checklist não bloqueia o voto (é informativo)
- [ ] Exibir progresso do checklist (ex: "3/4 itens validados")

**Critérios de aceite:**
- Checklist persiste no banco após marcação
- Progresso visível para todos os usuários da proposta
- Itens exibem nome do aprovador que marcou e data/hora

**Story Points:** 3

---

### US-16 — Publicação do Processo Aprovado
**Como** sistema  
**Quero** publicar o processo na tabela `processes` quando aprovado  
**Para** que a operação tenha acesso ao processo atualizado

**Tarefas:**
- [ ] Trigger SQL após status mudar para `aprovado`: inserir registro em `processes` com o conteúdo final
- [ ] Página `/processos` lista todos os processos aprovados e publicados
- [ ] Card do processo exibe: título, área, versão, data de aprovação, quem aprovou
- [ ] Página de detalhe do processo exibe o conteúdo "como ficará" como versão final publicada
- [ ] Controle de versão: versões anteriores do mesmo processo acessíveis (histórico de versões)

**Critérios de aceite:**
- Processo publicado automaticamente após aprovação
- Operação acessa `/processos` e vê conteúdo atualizado
- Histórico de versões navegável (v1.0, v1.1, v2.0...)

**Story Points:** 5

---

## Definição de Pronto — Sprint 3

- [ ] Aprovadores votam via interface com comentário
- [ ] Quórum calculado automaticamente por trigger SQL
- [ ] Status atualiza em tempo real via Supabase Realtime
- [ ] Solicitante resubmete após ajuste com sucesso
- [ ] Checklist de validação funcionando
- [ ] Processo publicado automaticamente em `/processos` após aprovação

---

---

# Sprint 4 — Notificações via Make

**Período:** Semana 7  
**Objetivo:** Todas as notificações de e-mail e Slack funcionando via Make, disparadas pelos webhooks do Supabase.

---

## Meta da Sprint

Ao final desta sprint, o sistema deve ter:
- Supabase Database Webhooks configurados para todos os eventos
- 5 cenários Make criados e ativos
- E-mails chegando para aprovadores, solicitante e observadores em cada evento
- Mensagem Slack enviada ao canal quando processo é aprovado

---

## Backlog da Sprint 4

### US-17 — Configuração dos Webhooks no Supabase
**Como** desenvolvedor  
**Quero** configurar Database Webhooks no Supabase para cada evento do sistema  
**Para** acionar os cenários Make automaticamente

**Webhooks a configurar:**

| Webhook | Tabela | Evento | Filtro |
|---|---|---|---|
| `on_proposal_submitted` | proposals | UPDATE | status = 'em_revisao' |
| `on_vote_registered` | votes | INSERT | — |
| `on_proposal_approved` | proposals | UPDATE | status = 'aprovado' |
| `on_proposal_rejected` | proposals | UPDATE | status = 'rejeitado' |
| `on_adjustment_requested` | proposals | UPDATE | status = 'ajuste_solicitado' |

**Tarefas:**
- [ ] Criar os 5 webhooks no painel Supabase → Database → Webhooks
- [ ] Configurar URL de cada webhook apontando para o cenário correspondente no Make
- [ ] Testar payload recebido no Make para cada evento
- [ ] Documentar estrutura do payload JSON de cada webhook

**Critérios de aceite:**
- Cada webhook dispara corretamente quando o evento ocorre
- Make recebe o payload com todos os dados necessários (IDs, e-mails, nomes)

**Story Points:** 3

---

### US-18 — Cenário Make: Proposta Enviada para Revisão
**Como** aprovador  
**Quero** receber um e-mail quando uma proposta que devo revisar é enviada  
**Para** ser notificado imediatamente e tomar minha decisão

**Fluxo Make:**
```
Webhook (Supabase) → HTTP: buscar aprovadores da proposta →
Iterator (para cada aprovador) → Gmail/Outlook: enviar e-mail
```

**Template de e-mail:**
- Assunto: `[Aprovação Necessária] {título da proposta}`
- Corpo: nome do aprovador, título, área, link direto para a proposta, prazo sugerido

**Tarefas:**
- [ ] Criar cenário no Make com módulo Webhook
- [ ] Adicionar HTTP request para buscar lista de aprovadores (Supabase REST API)
- [ ] Configurar iterator para enviar e-mail para cada aprovador
- [ ] Criar template de e-mail no Gmail/Outlook connector do Make

**Critérios de aceite:**
- Todos os aprovadores recebem o e-mail em até 2 minutos após envio da proposta
- E-mail contém link direto para a proposta

**Story Points:** 3

---

### US-19 — Cenário Make: Voto Registrado
**Como** solicitante  
**Quero** receber um e-mail quando um aprovador registra seu voto  
**Para** acompanhar o progresso da aprovação em tempo real

**Template de e-mail:**
- Assunto: `[Atualização] Voto registrado em "{título}"`
- Corpo: quem votou, qual foi a decisão, comentário (se houver), status atual da proposta

**Tarefas:**
- [ ] Criar cenário no Make
- [ ] Buscar dados da proposta e do solicitante via Supabase REST API
- [ ] Enviar e-mail para o solicitante

**Critérios de aceite:**
- Solicitante recebe e-mail após cada voto
- E-mail exibe claramente a decisão e o comentário do aprovador

**Story Points:** 2

---

### US-20 — Cenário Make: Processo Aprovado
**Como** solicitante e observadores  
**Quero** receber um e-mail de confirmação quando o processo for aprovado  
**Para** saber que a mudança foi validada por todos

**Tarefas:**
- [ ] Criar cenário no Make
- [ ] Buscar solicitante e observadores via Supabase REST API
- [ ] Enviar e-mail para solicitante e cada observador
- [ ] Enviar mensagem formatada no Slack (módulo Slack do Make)

**Mensagem Slack:**
```
✅ *Processo Aprovado*
*Título:* {título}
*Área:* {área}
*Versão:* {versão}
*Aprovado por:* {lista de aprovadores}
*Como ficará:* {resumo da proposta}
```

**Critérios de aceite:**
- E-mails chegam para solicitante e todos os observadores
- Mensagem Slack aparece no canal configurado
- Mensagem Slack formatada e legível

**Story Points:** 3

---

### US-21 — Cenários Make: Rejeitado e Ajuste Solicitado
**Como** solicitante  
**Quero** receber e-mail quando minha proposta for rejeitada ou precisar de ajuste  
**Para** saber que ação tomar em seguida

**Cenário Rejeitado:**
- E-mail para solicitante e observadores
- Exibe: quem rejeitou, motivo (comentário), status final

**Cenário Ajuste Solicitado:**
- E-mail para o solicitante
- Exibe: quem solicitou ajuste, o que precisa ser corrigido (comentário), link para editar

**Tarefas:**
- [ ] Criar 2 cenários separados no Make (Rejeitado e Ajuste Solicitado)
- [ ] Templates de e-mail para cada caso

**Critérios de aceite:**
- Solicitante recebe e-mail em cada cenário
- Observadores recebem e-mail no cenário de rejeição
- Link de edição funciona no e-mail de ajuste solicitado

**Story Points:** 3

---

### US-22 — Página de Configurações (Integrações)
**Como** administrador  
**Quero** configurar as integrações (Slack, Make) diretamente no sistema  
**Para** não precisar alterar código para mudar configurações

**Campos:**
- URL do Webhook Slack (para fallback direto, se necessário)
- URL base do sistema (usada para gerar links nos e-mails)
- Regra de quórum padrão global

**Tarefas:**
- [ ] Página `/configuracoes` com formulário de configurações
- [ ] Salvar configurações no Supabase (tabela `quorum_config` + campos extras)
- [ ] Carregar configurações no sistema via hook `useSettings`

**Critérios de aceite:**
- Administrador salva configurações sem tocar no código
- Regra de quórum padrão é aplicada em novas propostas

**Story Points:** 3

---

## Definição de Pronto — Sprint 4

- [ ] 5 webhooks Supabase configurados e disparando
- [ ] 5 cenários Make criados e ativos
- [ ] E-mail de aprovação chega para aprovadores ao enviar proposta
- [ ] E-mail de voto chega para solicitante após cada voto
- [ ] E-mail de aprovação chega para solicitante + observadores
- [ ] Mensagem Slack enviada ao canal após aprovação
- [ ] E-mails de rejeição e ajuste funcionando

---

---

# Sprint 5 — Histórico, Versões & Polimento Final

**Período:** Semana 8  
**Objetivo:** Auditoria completa, controle de versões de processos, polimento da UX e QA final antes de entrar em produção.

---

## Meta da Sprint

Ao final desta sprint, o sistema está pronto para produção:
- Histórico/linha do tempo completo em cada proposta
- Controle de versões navegável em `/processos`
- UX polida: loading states, empty states, mensagens de erro amigáveis
- QA end-to-end do fluxo completo

---

## Backlog da Sprint 5

### US-23 — Linha do Tempo de Auditoria
**Como** usuário  
**Quero** ver um histórico cronológico de todas as ações em uma proposta  
**Para** ter rastreabilidade completa de quem fez o quê e quando

**Eventos na linha do tempo:**
- Proposta criada (por quem, quando)
- Enviada para revisão
- Voto registrado (por quem, decisão, comentário)
- Status alterado (de qual para qual)
- Resubmissão após ajuste

**Tarefas:**
- [ ] Componente `AuditTimeline` na página de detalhe da proposta
- [ ] Query na tabela `audit_log` ordenada por `created_at ASC`
- [ ] Ícone e cor por tipo de evento
- [ ] Exibir nome da pessoa, ação e timestamp formatado (ex: "há 2 horas")

**Critérios de aceite:**
- Todos os eventos registrados aparecem na timeline
- Timeline atualiza em tempo real via Supabase Realtime
- Formatação de data legível (relativa + absoluta no hover)

**Story Points:** 5

---

### US-24 — Histórico de Versões dos Processos
**Como** usuário  
**Quero** ver todas as versões anteriores de um processo publicado  
**Para** comparar o que mudou entre versões

**Tarefas:**
- [ ] Na página de detalhe de um processo em `/processos`, exibir lista de versões (v1.0, v1.1, v2.0...)
- [ ] Clique em uma versão anterior exibe o conteúdo "como ficava" naquela versão
- [ ] Exibir data de aprovação e aprovadores de cada versão

**Critérios de aceite:**
- Histórico de versões navegável
- Conteúdo de cada versão preservado e acessível

**Story Points:** 3

---

### US-25 — Polimento de UX
**Como** usuário  
**Quero** uma interface refinada com feedback visual em todas as ações  
**Para** ter uma experiência fluida e profissional

**Tarefas:**
- [ ] Skeleton loading em todos os carregamentos de dados
- [ ] Toast notifications para todas as ações (sucesso, erro)
- [ ] Empty states com ilustração e CTA em todas as listas vazias
- [ ] Confirmação antes de ações destrutivas (rejeitar, remover pessoa)
- [ ] Formulários com mensagens de erro inline e claras
- [ ] Responsividade mobile revisada em todas as páginas

**Critérios de aceite:**
- Nenhuma tela fica em branco durante carregamento
- Todas as ações de sucesso exibem toast verde
- Todos os erros exibem toast vermelho com mensagem legível
- Sistema usável em celular (layout não quebra)

**Story Points:** 5

---

### US-26 — QA End-to-End
**Como** time  
**Quero** testar o fluxo completo do sistema  
**Para** garantir que tudo funciona antes de entrar em produção

**Fluxos a testar:**

1. **Fluxo completo de aprovação:**
   - Criar pessoa (solicitante + 3 aprovadores + 2 observadores)
   - Criar proposta → salvar rascunho → editar → enviar para revisão
   - Verificar e-mails chegaram para aprovadores
   - 3 aprovadores votam "Aprovar"
   - Verificar: quórum atingido, status = aprovado, processo publicado em /processos
   - Verificar e-mails para solicitante e observadores
   - Verificar mensagem Slack

2. **Fluxo de rejeição:**
   - Proposta enviada → 1 aprovador rejeita (regra: todos devem aprovar)
   - Verificar: status = rejeitado, e-mail para solicitante

3. **Fluxo de ajuste:**
   - Proposta enviada → 1 aprovador solicita ajuste
   - Solicitante corrige e resubmete
   - Aprovadores votam novamente → aprovado

4. **Fluxo de maioria simples:**
   - 3 aprovadores: 2 aprovam, 1 rejeita (regra: maioria)
   - Verificar: status = aprovado

**Critérios de aceite:**
- Todos os fluxos passam sem erro
- E-mails chegam em todos os cenários
- Auditoria registra todos os eventos corretamente
- Deploy no Cloudflare Pages funciona corretamente

**Story Points:** 5

---

### US-27 — Documentação do Sistema para a Equipe
**Como** equipe  
**Quero** um guia rápido de como usar o sistema  
**Para** onboarding de novos usuários sem necessidade de treinamento presencial

**Conteúdo:**
- Como cadastrar pessoas
- Como criar e enviar uma proposta
- Como aprovar, rejeitar ou solicitar ajuste
- Como configurar o quórum
- Como configurar Make e Slack

**Tarefas:**
- [ ] Página `/ajuda` no sistema com guia em formato accordion
- [ ] (Opcional) PDF exportável com o guia

**Critérios de aceite:**
- Guia cobre todos os papéis (solicitante, aprovador, admin)
- Acessível pelo menu de navegação

**Story Points:** 2

---

## Definição de Pronto — Sprint 5

- [ ] Linha do tempo de auditoria visível em todas as propostas
- [ ] Histórico de versões navegável em /processos
- [ ] UX polida: loading, empty states, toasts, responsividade
- [ ] QA end-to-end dos 4 fluxos concluído sem erros
- [ ] Sistema em produção no Cloudflare Pages

---

---

## Resumo Geral das Sprints

| Sprint | User Stories | Story Points | Resultado |
|---|---|---|---|
| Sprint 1 | US-01 a US-06 | 20 pts | Base técnica, auth, deploy |
| Sprint 2 | US-07 a US-11 | 26 pts | Pessoas, propostas, dashboard |
| Sprint 3 | US-12 a US-16 | 26 pts | Votação, quórum, publicação |
| Sprint 4 | US-17 a US-22 | 17 pts | Notificações Make, configurações |
| Sprint 5 | US-23 a US-27 | 20 pts | Histórico, versões, QA, polish |
| **Total** | **27 User Stories** | **109 pts** | **Sistema em produção** |

---

## Dependências entre Sprints

```
Sprint 1 (infra)
    │
    ▼
Sprint 2 (CRUD)
    │
    ▼
Sprint 3 (aprovação) ──► Sprint 4 (notificações)
    │
    ▼
Sprint 5 (polish + QA)
```

Sprint 4 pode começar em paralelo com Sprint 3 a partir da US-12 (quando os webhooks já têm eventos para disparar).

---

## Configurações Necessárias (pré-desenvolvimento)

### Supabase
1. Criar projeto em [supabase.com](https://supabase.com)
2. Anotar: `Project URL` e `anon public key`
3. Em Authentication → Providers: ativar Google (OAuth credentials necessárias)
4. Em Database → Webhooks: configurar após Sprint 3

### Cloudflare Pages
1. Criar projeto em [pages.cloudflare.com](https://pages.cloudflare.com)
2. Conectar ao repositório Git
3. Build command: `npm run build` | Output: `dist`
4. Adicionar env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

### Make
1. Criar conta em [make.com](https://make.com)
2. Criar os 5 cenários conforme Sprint 4
3. Conectar Gmail ou Outlook para envio de e-mails
4. Conectar Slack workspace

---

*Documentação elaborada em junho de 2026.*
*Metodologia: Agile Scrum · 5 Sprints · 8 semanas · 109 Story Points*
