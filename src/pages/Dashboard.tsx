import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { LayoutDashboard, FilePlus, User, ChevronRight } from 'lucide-react'
import { useProposals } from '@/hooks/useProposals'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import type { ProposalStatus } from '@/types'

const statusTabs: { value: 'all' | ProposalStatus; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'rascunho', label: 'Rascunho' },
  { value: 'em_revisao', label: 'Em Revisão' },
  { value: 'ajuste_solicitado', label: 'Ajuste' },
  { value: 'aprovado', label: 'Aprovadas' },
  { value: 'rejeitado', label: 'Rejeitadas' },
]

const statCards = [
  { label: 'Em Revisão', status: 'em_revisao' as ProposalStatus, color: 'border-blue-200 bg-blue-50 text-blue-700' },
  { label: 'Aprovadas', status: 'aprovado' as ProposalStatus, color: 'border-green-200 bg-green-50 text-green-700' },
  { label: 'Rascunhos', status: 'rascunho' as ProposalStatus, color: 'border-gray-200 bg-gray-50 text-gray-700' },
  { label: 'Rejeitadas', status: 'rejeitado' as ProposalStatus, color: 'border-red-200 bg-red-50 text-red-700' },
]

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<'all' | ProposalStatus>('all')
  const { data: proposals = [], isLoading } = useProposals(
    activeTab === 'all' ? undefined : activeTab,
  )
  const { data: allProposals = [] } = useProposals()

  const countByStatus = (status: ProposalStatus) =>
    allProposals.filter((p) => p.status === status).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Dashboard</h1>
        </div>
        <Button asChild>
          <Link to="/proposta/nova">
            <FilePlus className="h-4 w-4" />
            Nova Proposta
          </Link>
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card) => (
          <button
            key={card.status}
            onClick={() => setActiveTab(card.status)}
            className={`rounded-xl border p-5 text-left transition-all hover:shadow-md ${card.color} ${activeTab === card.status ? 'ring-2 ring-offset-1 ring-current' : ''}`}
          >
            <p className="text-sm font-medium opacity-80">{card.label}</p>
            <p className="mt-1 text-3xl font-bold">{countByStatus(card.status)}</p>
          </button>
        ))}
      </div>

      {/* Proposals list */}
      <div className="rounded-xl border bg-white shadow-sm">
        <div className="border-b px-4 pt-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
            <TabsList className="w-full justify-start overflow-x-auto">
              {statusTabs.map((t) => (
                <TabsTrigger key={t.value} value={t.value} className="shrink-0">
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {statusTabs.map((t) => (
              <TabsContent key={t.value} value={t.value} className="mt-0">
                {isLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : proposals.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <FilePlus className="h-10 w-10 text-muted-foreground" />
                    <p className="font-medium text-muted-foreground">
                      Nenhuma proposta encontrada
                    </p>
                    {t.value === 'all' && (
                      <Button variant="outline" asChild>
                        <Link to="/proposta/nova">Criar primeira proposta</Link>
                      </Button>
                    )}
                  </div>
                ) : (
                  <ul className="divide-y">
                    {proposals.map((proposal) => {
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      const requester = (proposal as any).requester
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      const approversCount = ((proposal as any).proposal_approvers ?? []).length
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      const votesCount = ((proposal as any).votes ?? []).length

                      return (
                        <li key={proposal.id}>
                          <Link
                            to={`/proposta/${proposal.id}`}
                            className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-muted/30 transition-colors"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-medium">{proposal.title}</p>
                                <StatusBadge status={proposal.status as ProposalStatus} />
                                {proposal.version && (
                                  <span className="hidden rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-muted-foreground sm:inline">
                                    {proposal.version}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span>{proposal.area}</span>
                                {requester && (
                                  <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {requester.name}
                                  </span>
                                )}
                                {approversCount > 0 && (
                                  <span>
                                    {votesCount}/{approversCount} votos
                                  </span>
                                )}
                                <span>
                                  {formatDistanceToNow(new Date(proposal.created_at), {
                                    addSuffix: true,
                                    locale: ptBR,
                                  })}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </div>
  )
}
