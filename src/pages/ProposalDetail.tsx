import { useParams, useNavigate, Link } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ArrowLeft, Pencil, Send, User, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { useProposal, useSubmitProposal } from '@/hooks/useProposals'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { VoteDecision } from '@/types'

const quorumLabels = {
  todos: 'Todos devem aprovar',
  maioria: 'Maioria simples',
  basta_um: 'Basta um aprovar',
}

const voteConfig: Record<VoteDecision, { label: string; icon: typeof CheckCircle2; color: string }> = {
  aprovado: { label: 'Aprovado', icon: CheckCircle2, color: 'text-green-600' },
  rejeitado: { label: 'Rejeitado', icon: XCircle, color: 'text-red-600' },
  ajuste_solicitado: { label: 'Ajuste Solicitado', icon: Clock, color: 'text-amber-600' },
}

function formatDate(date?: string | null) {
  if (!date) return '—'
  return format(new Date(date), "dd 'de' MMM 'de' yyyy 'às' HH:mm", { locale: ptBR })
}

export function ProposalDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: proposal, isLoading } = useProposal(id ?? '')
  const submitProposal = useSubmitProposal()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!proposal) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-muted-foreground">Proposta não encontrada.</p>
        <Button variant="outline" asChild>
          <Link to="/">Voltar ao Dashboard</Link>
        </Button>
      </div>
    )
  }

  const isDraft = proposal.status === 'rascunho'
  const isAdjustment = proposal.status === 'ajuste_solicitado'

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const approvers: any[] = (proposal.proposal_approvers as any[]) ?? []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const observers: any[] = (proposal.proposal_observers as any[]) ?? []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const votes: any[] = (proposal.votes as any[]) ?? []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const requester: any = proposal.requester

  const getVote = (personId: string) => votes.find((v) => v.person_id === personId)

  const handleSubmit = async () => {
    try {
      await submitProposal.mutateAsync(proposal.id)
      toast.success('Proposta enviada para revisão!')
    } catch {
      toast.error('Erro ao enviar. Tente novamente.')
    }
  }

  const adjustmentComment = votes.find((v) => v.decision === 'ajuste_solicitado')?.comment

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="-ml-2 mb-1">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">{proposal.title}</h1>
            <StatusBadge status={proposal.status} />
            {proposal.version && (
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                {proposal.version}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {proposal.area}
            {proposal.submitted_at && ` · Enviada em ${formatDate(proposal.submitted_at)}`}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {(isDraft || isAdjustment) && (
            <Button variant="outline" asChild>
              <Link to={`/proposta/${proposal.id}/editar`}>
                <Pencil className="h-4 w-4" />
                Editar
              </Link>
            </Button>
          )}
          {isDraft && (
            <Button onClick={handleSubmit} disabled={submitProposal.isPending}>
              <Send className="h-4 w-4" />
              {submitProposal.isPending ? 'Enviando...' : 'Enviar para Revisão'}
            </Button>
          )}
        </div>
      </div>

      {/* Aviso de ajuste solicitado */}
      {isAdjustment && adjustmentComment && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-800">Ajuste solicitado pelo aprovador:</p>
          <p className="mt-1 text-sm text-amber-700">{adjustmentComment}</p>
          <Button asChild size="sm" className="mt-3">
            <Link to={`/proposta/${proposal.id}/editar`}>
              <Pencil className="h-3 w-3" />
              Corrigir e Resubmeter
            </Link>
          </Button>
        </div>
      )}

      {/* Conteúdo como era / como ficará */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Como era
          </h2>
          <p className="whitespace-pre-wrap text-sm">
            {proposal.current_process || <span className="italic text-muted-foreground">Não informado</span>}
          </p>
        </div>
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
            Como ficará
          </h2>
          <p className="whitespace-pre-wrap text-sm">
            {proposal.proposed_process || <span className="italic text-muted-foreground">Não informado</span>}
          </p>
        </div>
      </div>

      {/* Justificativa */}
      {proposal.justification && (
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Justificativa
          </h2>
          <p className="whitespace-pre-wrap text-sm">{proposal.justification}</p>
        </div>
      )}

      {/* Aprovadores e quórum */}
      <div className="rounded-xl border bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Aprovadores
          </h2>
          <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {quorumLabels[proposal.quorum_rule as keyof typeof quorumLabels]}
          </span>
        </div>

        {approvers.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum aprovador vinculado.</p>
        ) : (
          <ul className="divide-y">
            {approvers.map((a) => {
              const person = a.people ?? a.person
              const vote = getVote(a.person_id)
              const cfg = vote ? voteConfig[vote.decision as VoteDecision] : null

              return (
                <li key={a.person_id} className="flex items-start justify-between gap-3 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{person?.name ?? 'Desconhecido'}</p>
                      <p className="text-xs text-muted-foreground">{person?.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {cfg ? (
                      <div className={cn('flex items-center gap-1 text-sm font-medium', cfg.color)}>
                        <cfg.icon className="h-4 w-4" />
                        {cfg.label}
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        Pendente
                      </span>
                    )}
                    {vote?.comment && (
                      <p className="mt-1 max-w-[200px] text-right text-xs text-muted-foreground">
                        {vote.comment}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Observadores */}
      {observers.length > 0 && (
        <div className="rounded-xl border bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Observadores / Consentidores
          </h2>
          <ul className="flex flex-wrap gap-2">
            {observers.map((o) => {
              const person = o.people ?? o.person
              return (
                <li
                  key={o.person_id}
                  className="flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1.5 text-sm"
                >
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{person?.name}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Solicitante */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Solicitante
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">{requester?.name ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{requester?.email}</p>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Criada em {formatDate(proposal.created_at)}
        </p>
      </div>
    </div>
  )
}
