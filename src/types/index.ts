export type ProposalStatus =
  | 'rascunho'
  | 'em_revisao'
  | 'ajuste_solicitado'
  | 'aprovado'
  | 'rejeitado'

export type PersonRole = 'solicitante' | 'aprovador' | 'observador' | 'admin'

export type QuorumRule = 'todos' | 'maioria' | 'basta_um'

export type VoteDecision = 'aprovado' | 'rejeitado' | 'ajuste_solicitado'

export interface Person {
  id: string
  name: string
  email: string
  role: PersonRole
  area?: string
  created_at: string
}

export interface Proposal {
  id: string
  title: string
  area: string
  version?: string
  requester_id: string
  status: ProposalStatus
  current_process?: string
  proposed_process?: string
  justification?: string
  quorum_rule: QuorumRule
  submitted_at?: string
  resolved_at?: string
  created_at: string
  updated_at: string
  requester?: Person
  approvers?: Person[]
  observers?: Person[]
  votes?: Vote[]
}

export interface ProposalApprover {
  id: string
  proposal_id: string
  person_id: string
  person?: Person
}

export interface ProposalObserver {
  id: string
  proposal_id: string
  person_id: string
  person?: Person
}

export interface Vote {
  id: string
  proposal_id: string
  person_id: string
  decision: VoteDecision
  comment?: string
  voted_at: string
  person?: Person
}

export interface ChecklistItem {
  id: string
  proposal_id: string
  label: string
  checked: boolean
  checked_by?: string
  checked_at?: string
  checker?: Person
}

export interface AuditLog {
  id: string
  proposal_id?: string
  person_id?: string
  action: string
  old_status?: string
  new_status?: string
  metadata?: Record<string, unknown>
  created_at: string
  person?: Person
}

export interface Process {
  id: string
  proposal_id?: string
  title: string
  area: string
  version: string
  content: string
  approved_by?: unknown
  published_at: string
}

export interface QuorumConfig {
  id: string
  rule: QuorumRule
  updated_at: string
  updated_by?: string
}
