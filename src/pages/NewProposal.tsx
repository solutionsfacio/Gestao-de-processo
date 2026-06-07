import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronRight, ChevronLeft, Save, Send } from 'lucide-react'
import { usePeople } from '@/hooks/usePeople'
import {
  useCreateProposal,
  useUpdateProposal,
  useSubmitProposal,
  useProposal,
} from '@/hooks/useProposals'
import type { QuorumRule } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PersonSelect } from '@/components/shared/PersonSelect'

interface FormData {
  title: string
  area: string
  version: string
  requester_id: string
  current_process: string
  proposed_process: string
  justification: string
  quorum_rule: QuorumRule
  approver_ids: string[]
  observer_ids: string[]
}

const emptyForm: FormData = {
  title: '',
  area: '',
  version: '',
  requester_id: '',
  current_process: '',
  proposed_process: '',
  justification: '',
  quorum_rule: 'todos',
  approver_ids: [],
  observer_ids: [],
}

const steps = ['Informações Gerais', 'Conteúdo da Mudança', 'Pessoas & Quórum']

export function NewProposal() {
  const { id } = useParams<{ id?: string }>()
  const isEditing = !!id
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormData>(emptyForm)

  const { data: people = [] } = usePeople()
  const { data: existing } = useProposal(id ?? '')
  const createProposal = useCreateProposal()
  const updateProposal = useUpdateProposal()
  const submitProposal = useSubmitProposal()

  useEffect(() => {
    if (existing && isEditing) {
      setForm({
        title: existing.title ?? '',
        area: existing.area ?? '',
        version: existing.version ?? '',
        requester_id: existing.requester_id ?? '',
        current_process: existing.current_process ?? '',
        proposed_process: existing.proposed_process ?? '',
        justification: existing.justification ?? '',
        quorum_rule: (existing.quorum_rule as QuorumRule) ?? 'todos',
        approver_ids:
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (existing.proposal_approvers as any[])?.map((a: any) => a.person_id) ?? [],
        observer_ids:
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (existing.proposal_observers as any[])?.map((o: any) => o.person_id) ?? [],
      })
    }
  }, [existing, isEditing])

  const set = (key: keyof FormData, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const validateStep = () => {
    if (step === 1) {
      if (!form.title.trim()) return 'Informe o título da mudança.'
      if (!form.area.trim()) return 'Informe a área / setor.'
      if (!form.requester_id) return 'Selecione o solicitante.'
    }
    if (step === 3) {
      if (form.approver_ids.length === 0) return 'Selecione ao menos um aprovador.'
    }
    return null
  }

  const next = () => {
    const err = validateStep()
    if (err) { toast.error(err); return }
    setStep((s) => Math.min(s + 1, 3))
  }

  const back = () => setStep((s) => Math.max(s - 1, 1))

  const saveOrSubmit = async (submit: boolean) => {
    const err = validateStep()
    if (err) { toast.error(err); return }

    try {
      let proposalId = id

      if (isEditing) {
        await updateProposal.mutateAsync({ id: id!, ...form })
      } else {
        const created = await createProposal.mutateAsync(form)
        proposalId = created.id
      }

      if (submit && proposalId) {
        await submitProposal.mutateAsync(proposalId)
        toast.success('Proposta enviada para revisão!')
      } else {
        toast.success(isEditing ? 'Rascunho atualizado!' : 'Rascunho salvo!')
      }

      navigate(`/proposta/${proposalId}`)
    } catch {
      toast.error('Erro ao salvar a proposta. Tente novamente.')
    }
  }

  const isBusy =
    createProposal.isPending || updateProposal.isPending || submitProposal.isPending

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {isEditing ? 'Editar Proposta' : 'Nova Proposta de Mudança'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preencha as informações da mudança de processo em 3 etapas.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {steps.map((label, i) => {
          const n = i + 1
          const active = step === n
          const done = step > n
          return (
            <div key={n} className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : done
                        ? 'bg-green-500 text-white'
                        : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {done ? '✓' : n}
                </div>
                <span
                  className={`hidden text-sm sm:inline ${active ? 'font-semibold' : 'text-muted-foreground'}`}
                >
                  {label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className="h-px w-8 bg-border" />
              )}
            </div>
          )
        })}
      </div>

      {/* Step content */}
      <div className="rounded-xl border bg-white p-6 shadow-sm space-y-5">
        {step === 1 && (
          <>
            <div className="space-y-2">
              <Label htmlFor="title">Título da mudança *</Label>
              <Input
                id="title"
                placeholder="Ex: Atualização do processo de onboarding"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="area">Área / Setor *</Label>
                <Input
                  id="area"
                  placeholder="Ex: Operações"
                  value={form.area}
                  onChange={(e) => set('area', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="version">Versão</Label>
                <Input
                  id="version"
                  placeholder="Ex: v1.0"
                  value={form.version}
                  onChange={(e) => set('version', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Solicitante *</Label>
              <Select value={form.requester_id} onValueChange={(v) => set('requester_id', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o solicitante..." />
                </SelectTrigger>
                <SelectContent>
                  {people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} — {p.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="space-y-2">
              <Label htmlFor="current">Como era — situação atual</Label>
              <Textarea
                id="current"
                rows={4}
                placeholder="Descreva como o processo funciona atualmente..."
                value={form.current_process}
                onChange={(e) => set('current_process', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proposed">Como ficará — proposta</Label>
              <Textarea
                id="proposed"
                rows={4}
                placeholder="Descreva como o processo ficará após a mudança..."
                value={form.proposed_process}
                onChange={(e) => set('proposed_process', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="justification">Justificativa</Label>
              <Textarea
                id="justification"
                rows={3}
                placeholder="Por que esta mudança é necessária?"
                value={form.justification}
                onChange={(e) => set('justification', e.target.value)}
              />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <PersonSelect
              people={people}
              selected={form.approver_ids}
              onChange={(ids) => set('approver_ids', ids)}
              label="Aprovadores"
              placeholder="Buscar aprovadores..."
              filterRoles={['aprovador', 'admin']}
              required
            />
            <PersonSelect
              people={people}
              selected={form.observer_ids}
              onChange={(ids) => set('observer_ids', ids)}
              label="Observadores / Consentidores"
              placeholder="Buscar observadores..."
              filterRoles={['observador', 'aprovador', 'admin']}
            />
            <div className="space-y-2">
              <Label>Regra de quórum *</Label>
              <Select
                value={form.quorum_rule}
                onValueChange={(v) => set('quorum_rule', v as QuorumRule)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos devem aprovar</SelectItem>
                  <SelectItem value="maioria">Maioria simples</SelectItem>
                  <SelectItem value="basta_um">Basta um aprovar</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {form.quorum_rule === 'todos' &&
                  'Todos os aprovadores precisam votar Aprovado. Qualquer rejeição encerra como Rejeitado.'}
                {form.quorum_rule === 'maioria' &&
                  'Mais da metade dos aprovadores precisam votar Aprovado.'}
                {form.quorum_rule === 'basta_um' &&
                  'O primeiro voto de aprovação encerra o processo como Aprovado.'}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Footer navigation */}
      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" onClick={back} disabled={step === 1}>
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Button>

        <div className="flex gap-2">
          {step === 3 ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => saveOrSubmit(false)}
                disabled={isBusy}
              >
                <Save className="h-4 w-4" />
                {isBusy ? 'Salvando...' : 'Salvar Rascunho'}
              </Button>
              <Button type="button" onClick={() => saveOrSubmit(true)} disabled={isBusy}>
                <Send className="h-4 w-4" />
                {isBusy ? 'Enviando...' : 'Enviar para Revisão'}
              </Button>
            </>
          ) : (
            <Button type="button" onClick={next}>
              Próximo
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
