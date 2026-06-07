import { BookOpen } from 'lucide-react'

export function Processes() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Processos Aprovados</h1>
      </div>
      <div className="rounded-xl border bg-white p-8 shadow-sm text-center text-muted-foreground">
        Biblioteca de processos aprovados será implementada na Sprint 3.
      </div>
    </div>
  )
}
