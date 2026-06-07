import { Settings as SettingsIcon } from 'lucide-react'

export function Settings() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <SettingsIcon className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Configurações</h1>
      </div>
      <div className="rounded-xl border bg-white p-8 shadow-sm text-center text-muted-foreground">
        Configurações de quórum e integrações (Make, Slack) serão implementadas na Sprint 4.
      </div>
    </div>
  )
}
