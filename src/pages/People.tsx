import { useState } from 'react'
import { Users, Plus, Pencil, Trash2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { usePeople, useCreatePerson, useUpdatePerson, useDeletePerson } from '@/hooks/usePeople'
import type { Person, PersonRole } from '@/types'
import type { PersonFormData } from '@/hooks/usePeople'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

const roleLabels: Record<PersonRole, string> = {
  solicitante: 'Solicitante',
  aprovador: 'Aprovador',
  observador: 'Observador',
  admin: 'Administrador',
}

const roleColors: Record<PersonRole, string> = {
  solicitante: 'bg-purple-100 text-purple-700 border-purple-200',
  aprovador: 'bg-blue-100 text-blue-700 border-blue-200',
  observador: 'bg-gray-100 text-gray-700 border-gray-200',
  admin: 'bg-orange-100 text-orange-700 border-orange-200',
}

const emptyForm: PersonFormData = { name: '', email: '', role: 'solicitante', area: '' }

export function People() {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [deleting, setDeleting] = useState<Person | null>(null)
  const [form, setForm] = useState<PersonFormData>(emptyForm)

  const { data: people = [], isLoading } = usePeople(search || undefined)
  const createPerson = useCreatePerson()
  const updatePerson = useUpdatePerson()
  const deletePerson = useDeletePerson()

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (person: Person) => {
    setEditing(person)
    setForm({ name: person.name, email: person.email, role: person.role, area: person.area ?? '' })
    setModalOpen(true)
  }

  const openDelete = (person: Person) => {
    setDeleting(person)
    setDeleteDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) {
        await updatePerson.mutateAsync({ id: editing.id, ...form })
        toast.success('Pessoa atualizada com sucesso!')
      } else {
        await createPerson.mutateAsync(form)
        toast.success('Pessoa cadastrada com sucesso!')
      }
      setModalOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido'
      if (msg.includes('unique') || msg.includes('duplicate')) {
        toast.error('Já existe uma pessoa com este e-mail.')
      } else {
        toast.error('Erro ao salvar. Tente novamente.')
      }
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    try {
      await deletePerson.mutateAsync(deleting.id)
      toast.success('Pessoa removida.')
      setDeleteDialogOpen(false)
    } catch {
      toast.error('Não foi possível remover. A pessoa pode estar vinculada a uma proposta.')
    }
  }

  const isPending = createPerson.isPending || updatePerson.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Pessoas</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Adicionar Pessoa
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder="Buscar por nome ou e-mail..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : people.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <Users className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">{search ? 'Nenhuma pessoa encontrada' : 'Nenhuma pessoa cadastrada'}</p>
            {!search && (
              <Button variant="outline" onClick={openCreate}>
                Cadastrar primeira pessoa
              </Button>
            )}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs font-medium uppercase text-muted-foreground">
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">E-mail</th>
                <th className="px-4 py-3">Papel</th>
                <th className="px-4 py-3">Área</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {people.map((person) => (
                <tr key={person.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{person.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{person.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={cn('text-xs', roleColors[person.role])}>
                      {roleLabels[person.role]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{person.area ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(person)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => openDelete(person)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Adicionar / Editar */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Pessoa' : 'Adicionar Pessoa'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome completo *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                disabled={!!editing}
              />
              {editing && (
                <p className="text-xs text-muted-foreground">O e-mail não pode ser alterado.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Papel *</Label>
              <Select
                value={form.role}
                onValueChange={(v) => setForm({ ...form, role: v as PersonRole })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="solicitante">Solicitante</SelectItem>
                  <SelectItem value="aprovador">Aprovador</SelectItem>
                  <SelectItem value="observador">Observador / Consentidor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="area">Área / Setor</Label>
              <Input
                id="area"
                placeholder="Ex: Operações, TI, RH..."
                value={form.area ?? ''}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação de exclusão */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Remover pessoa</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Tem certeza que deseja remover <strong>{deleting?.name}</strong>? Esta ação não poderá
            ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deletePerson.isPending}>
              {deletePerson.isPending ? 'Removendo...' : 'Remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
