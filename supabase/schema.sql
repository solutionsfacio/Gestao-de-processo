-- ============================================================
-- Gestão de Mudanças de Processo — Schema Supabase
-- Execute este arquivo no SQL Editor do Supabase
-- ============================================================

-- Pessoas cadastradas no sistema
CREATE TABLE IF NOT EXISTS people (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  role        TEXT NOT NULL CHECK (role IN ('solicitante', 'aprovador', 'observador', 'admin')),
  area        TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Configuração global de quórum
CREATE TABLE IF NOT EXISTS quorum_config (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule        TEXT NOT NULL CHECK (rule IN ('todos', 'maioria', 'basta_um')),
  updated_at  TIMESTAMPTZ DEFAULT now(),
  updated_by  UUID REFERENCES people(id)
);

-- Proposta de mudança de processo
CREATE TABLE IF NOT EXISTS proposals (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  area              TEXT NOT NULL,
  version           TEXT,
  requester_id      UUID NOT NULL REFERENCES people(id),
  status            TEXT NOT NULL DEFAULT 'rascunho'
                      CHECK (status IN ('rascunho','em_revisao','ajuste_solicitado','aprovado','rejeitado')),
  current_process   TEXT,
  proposed_process  TEXT,
  justification     TEXT,
  quorum_rule       TEXT NOT NULL CHECK (quorum_rule IN ('todos','maioria','basta_um')),
  submitted_at      TIMESTAMPTZ,
  resolved_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Aprovadores vinculados a uma proposta
CREATE TABLE IF NOT EXISTS proposal_approvers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  UNIQUE(proposal_id, person_id)
);

-- Observadores/consentidores vinculados a uma proposta
CREATE TABLE IF NOT EXISTS proposal_observers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  UNIQUE(proposal_id, person_id)
);

-- Votos dos aprovadores
CREATE TABLE IF NOT EXISTS votes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  person_id    UUID NOT NULL REFERENCES people(id),
  decision     TEXT NOT NULL CHECK (decision IN ('aprovado','rejeitado','ajuste_solicitado')),
  comment      TEXT,
  voted_at     TIMESTAMPTZ DEFAULT now(),
  UNIQUE(proposal_id, person_id)
);

-- Checklist de validação por proposta
CREATE TABLE IF NOT EXISTS checklist_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  UUID NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  checked      BOOLEAN DEFAULT false,
  checked_by   UUID REFERENCES people(id),
  checked_at   TIMESTAMPTZ
);

-- Log de auditoria — histórico completo de ações
CREATE TABLE IF NOT EXISTS audit_log (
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
CREATE TABLE IF NOT EXISTS processes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id   UUID REFERENCES proposals(id),
  title         TEXT NOT NULL,
  area          TEXT NOT NULL,
  version       TEXT NOT NULL,
  content       TEXT NOT NULL,
  approved_by   JSONB,
  published_at  TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Índices para performance
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_proposals_status ON proposals(status);
CREATE INDEX IF NOT EXISTS idx_proposals_requester ON proposals(requester_id);
CREATE INDEX IF NOT EXISTS idx_proposal_approvers_proposal ON proposal_approvers(proposal_id);
CREATE INDEX IF NOT EXISTS idx_proposal_approvers_person ON proposal_approvers(person_id);
CREATE INDEX IF NOT EXISTS idx_proposal_observers_proposal ON proposal_observers(proposal_id);
CREATE INDEX IF NOT EXISTS idx_votes_proposal ON votes(proposal_id);
CREATE INDEX IF NOT EXISTS idx_votes_person ON votes(person_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_proposal ON audit_log(proposal_id);
CREATE INDEX IF NOT EXISTS idx_checklist_proposal ON checklist_items(proposal_id);

-- ============================================================
-- Trigger: atualizar updated_at em proposals automaticamente
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER proposals_updated_at
  BEFORE UPDATE ON proposals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- Dados iniciais
-- ============================================================

-- Regra de quórum padrão (todos devem aprovar)
INSERT INTO quorum_config (rule)
VALUES ('todos')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_approvers ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_observers ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quorum_config ENABLE ROW LEVEL SECURITY;

-- Pessoas: usuários autenticados podem ler e inserir
CREATE POLICY "people_select" ON people FOR SELECT TO authenticated USING (true);
CREATE POLICY "people_insert" ON people FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "people_update" ON people FOR UPDATE TO authenticated USING (true);
CREATE POLICY "people_delete" ON people FOR DELETE TO authenticated USING (true);

-- Propostas: usuários autenticados podem ler todas
CREATE POLICY "proposals_select" ON proposals FOR SELECT TO authenticated USING (true);
CREATE POLICY "proposals_insert" ON proposals FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "proposals_update" ON proposals FOR UPDATE TO authenticated USING (true);

-- Aprovadores e observadores: leitura livre para autenticados
CREATE POLICY "approvers_select" ON proposal_approvers FOR SELECT TO authenticated USING (true);
CREATE POLICY "approvers_insert" ON proposal_approvers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "approvers_delete" ON proposal_approvers FOR DELETE TO authenticated USING (true);

CREATE POLICY "observers_select" ON proposal_observers FOR SELECT TO authenticated USING (true);
CREATE POLICY "observers_insert" ON proposal_observers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "observers_delete" ON proposal_observers FOR DELETE TO authenticated USING (true);

-- Votos: leitura livre, inserção por autenticados
CREATE POLICY "votes_select" ON votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "votes_insert" ON votes FOR INSERT TO authenticated WITH CHECK (true);

-- Checklist: leitura e atualização por autenticados
CREATE POLICY "checklist_select" ON checklist_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "checklist_insert" ON checklist_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "checklist_update" ON checklist_items FOR UPDATE TO authenticated USING (true);

-- Auditoria: apenas leitura para autenticados (inserção via funções do servidor)
CREATE POLICY "audit_select" ON audit_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "audit_insert" ON audit_log FOR INSERT TO authenticated WITH CHECK (true);

-- Processos publicados: leitura livre
CREATE POLICY "processes_select" ON processes FOR SELECT TO authenticated USING (true);
CREATE POLICY "processes_insert" ON processes FOR INSERT TO authenticated WITH CHECK (true);

-- Quórum config: leitura e atualização por autenticados
CREATE POLICY "quorum_select" ON quorum_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "quorum_update" ON quorum_config FOR UPDATE TO authenticated USING (true);
