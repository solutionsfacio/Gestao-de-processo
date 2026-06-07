import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Person, PersonRole } from '@/types'

export function usePeople(search?: string) {
  return useQuery({
    queryKey: ['people', search],
    queryFn: async () => {
      let query = supabase.from('people').select('*').order('name')
      if (search) {
        query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`)
      }
      const { data, error } = await query
      if (error) throw error
      return data as Person[]
    },
  })
}

export interface PersonFormData {
  name: string
  email: string
  role: PersonRole
  area?: string
}

export function useCreatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: PersonFormData) => {
      const { data: person, error } = await supabase
        .from('people')
        .insert(data)
        .select()
        .single()
      if (error) throw error
      return person as Person
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}

export function useUpdatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: PersonFormData & { id: string }) => {
      const { data: person, error } = await supabase
        .from('people')
        .update(data)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return person as Person
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}

export function useDeletePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('people').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}
