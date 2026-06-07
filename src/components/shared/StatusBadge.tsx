import { Badge } from '@/components/ui/badge'
import type { ProposalStatus } from '@/types'
import { cn } from '@/lib/utils'

const statusConfig: Record<ProposalStatus, { label: string; className: string }> = {
  rascunho: {
    label: 'Rascunho',
    className: 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-100',
  },
  em_revisao: {
    label: 'Em Revisão',
    className: 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100',
  },
  ajuste_solicitado: {
    label: 'Ajuste Solicitado',
    className: 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100',
  },
  aprovado: {
    label: 'Aprovado',
    className: 'bg-green-100 text-green-700 border-green-200 hover:bg-green-100',
  },
  rejeitado: {
    label: 'Rejeitado',
    className: 'bg-red-100 text-red-700 border-red-200 hover:bg-red-100',
  },
}

interface StatusBadgeProps {
  status: ProposalStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  )
}
