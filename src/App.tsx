import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { queryClient } from '@/lib/queryClient'
import { AuthProvider } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/components/shared/ProtectedRoute'
import { Layout } from '@/components/layout/Layout'
import { Login } from '@/pages/Login'
import { Dashboard } from '@/pages/Dashboard'
import { NewProposal } from '@/pages/NewProposal'
import { ProposalDetail } from '@/pages/ProposalDetail'
import { People } from '@/pages/People'
import { Processes } from '@/pages/Processes'
import { Settings } from '@/pages/Settings'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/proposta/nova" element={<NewProposal />} />
                <Route path="/proposta/:id/editar" element={<NewProposal />} />
                <Route path="/proposta/:id" element={<ProposalDetail />} />
                <Route path="/pessoas" element={<People />} />
                <Route path="/processos" element={<Processes />} />
                <Route path="/configuracoes" element={<Settings />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  )
}
