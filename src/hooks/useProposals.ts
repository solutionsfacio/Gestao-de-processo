import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { ProposalStatus, QuorumRule } from '@/types'

const CHECKLIST_LABELS = [
  'O impacto operacional foi avaliado?',
  'A documentação está clara e compreensível?',
  'As áreas afetadas foram comunicadas?',
  'A mudança está alinhada com as diretrizes da empresa?',
]

export function useProposals(status?: ProposalStatus) {
  return useQuery({
    queryKey: ['proposals', status],
    queryFn: async () => {
      let query = supabase
        .from('proposals')
        .select(`
          *,
          requester:people!proposals_requester_id_fkey(id, name, email, role),
          proposal_approvers(person_id),
          votes(id, person_id, decision)
        `)
        .order('created_at', { ascending: false })

      if (status) query = query.eq('status', status)

      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export function useProposal(id: string) {
  return useQuery({
    queryKey: ['proposal', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('proposals')
        .select(`
          *,
          requester:people!proposals_requester_id_fkey(id, name, email, role, area),
          proposal_approvers(person_id, people(id, name, email, role)),
          proposal_observers(person_id, people(id, name, email, role)),
          votes(id, person_id, decision, comment, voted_at, people(id, name, email)),
          checklist_items(*)
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },
  })
}

export interface ProposalFormData {
  title: string
  area: string
  version?: string
  requester_id: string
  current_process?: string
  proposed_process?: string
  justification?: string
  quorum_rule: QuorumRule
  approver_ids: string[]
  observer_ids: string[]
}

export function useCreateProposal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ approver_ids, observer_ids, ...proposalData }: ProposalFormData) => {
      const { data: proposal, error } = await supabase
        .from('proposals')
        .insert(proposalData)
        .select()
        .single()
      if (error) throw error

      if (approver_ids.length > 0) {
        const { error: e } = await supabase.from('proposal_approvers').insert(
          approver_ids.map((person_id) => ({ proposal_id: proposal.id, person_id })),
        )
        if (e) throw e
      }

      if (observer_ids.length > 0) {
        const { error: e } = await supabase.from('proposal_observers').insert(
          observer_ids.map((person_id) => ({ proposal_id: proposal.id, person_id })),
        )
        if (e) throw e
      }

      const { error: ce } = await supabase.from('checklist_items').insert(
        CHECKLIST_LABELS.map((label) => ({ proposal_id: proposal.id, label })),
      )
      if (ce) throw ce

      return proposal
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['proposals'] }),
  })
}

export function useUpdateProposal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      approver_ids,
      observer_ids,
      ...proposalData
    }: Partial<ProposalFormData> & { id: string }) => {
      const { data: proposal, error } = await supabase
        .from('proposals')
        .update(proposalData)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error

      if (approver_ids !== undefined) {
        await supabase.from('proposal_approvers').delete().eq('proposal_id', id)
        if (approver_ids.length > 0) {
          await supabase.from('proposal_approvers').insert(
            approver_ids.map((person_id) => ({ proposal_id: id, person_id })),
          )
        }
      }

      if (observer_ids !== undefined) {
        await supabase.from('proposal_observers').delete().eq('proposal_id', id)
        if (observer_ids.length > 0) {
          await supabase.from('proposal_observers').insert(
            observer_ids.map((person_id) => ({ proposal_id: id, person_id })),
          )
        }
      }

      return proposal
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['proposals'] })
      qc.invalidateQueries({ queryKey: ['proposal', id] })
    },
  })
}

export function useSubmitProposal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('proposals')
        .update({ status: 'em_revisao', submitted_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['proposals'] })
      qc.invalidateQueries({ queryKey: ['proposal', id] })
    },
  })
}
