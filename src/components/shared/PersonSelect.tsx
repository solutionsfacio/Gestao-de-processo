import { useState, useRef, useEffect } from 'react'
import { X, Search, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Person, PersonRole } from '@/types'

const roleLabels: Record<PersonRole, string> = {
  solicitante: 'Solicitante',
  aprovador: 'Aprovador',
  observador: 'Observador',
  admin: 'Admin',
}

const roleColors: Record<PersonRole, string> = {
  solicitante: 'bg-purple-100 text-purple-700',
  aprovador: 'bg-blue-100 text-blue-700',
  observador: 'bg-gray-100 text-gray-700',
  admin: 'bg-orange-100 text-orange-700',
}

interface PersonSelectProps {
  people: Person[]
  selected: string[]
  onChange: (ids: string[]) => void
  label: string
  placeholder?: string
  filterRoles?: PersonRole[]
  required?: boolean
}

export function PersonSelect({
  people,
  selected,
  onChange,
  label,
  placeholder = 'Buscar por nome ou e-mail...',
  filterRoles,
  required,
}: PersonSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const availablePeople = filterRoles
    ? people.filter((p) => filterRoles.includes(p.role))
    : people

  const selectedPeople = availablePeople.filter((p) => selected.includes(p.id))

  const filteredPeople = availablePeople.filter(
    (p) =>
      !selected.includes(p.id) &&
      (p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.email.toLowerCase().includes(search.toLowerCase())),
  )

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
    setSearch('')
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="space-y-2" ref={containerRef}>
      <Label>
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>

      {selectedPeople.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedPeople.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-full border bg-secondary px-2.5 py-1 text-xs font-medium"
            >
              <User className="h-3 w-3" />
              {p.name}
              <span className={cn('rounded px-1 text-[10px]', roleColors[p.role])}>
                {roleLabels[p.role]}
              </span>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-8"
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => setOpen(true)}
        />

        {open && (search.length > 0 || filteredPeople.length > 0) && (
          <div className="absolute z-50 mt-1 w-full rounded-md border bg-white shadow-lg">
            {filteredPeople.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                {search ? 'Nenhuma pessoa encontrada' : 'Todas as pessoas já foram selecionadas'}
              </p>
            ) : (
              <ul className="max-h-48 overflow-y-auto py-1">
                {filteredPeople.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        toggle(p.id)
                        setOpen(false)
                      }}
                    >
                      <div className="font-medium">{p.name}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{p.email}</span>
                        <span className={cn('rounded px-1.5 py-0.5', roleColors[p.role])}>
                          {roleLabels[p.role]}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
