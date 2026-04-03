import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { clientsAPI } from '@/services/api'
import type { ClientRow } from '@/electron.d'
import { toast } from 'sonner'

export const CLIENTS_KEY = ['clients'] as const

export function useClients() {
  return useQuery({
    queryKey: CLIENTS_KEY,
    queryFn: () => clientsAPI().getAll(),
    staleTime: 30_000,
  })
}

export function useClient(id: string) {
  return useQuery({
    queryKey: [...CLIENTS_KEY, id],
    queryFn: () => clientsAPI().getById(id),
    enabled: !!id,
  })
}

export function useCreateClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<ClientRow, 'id' | 'total_rentals' | 'created_at'>) => clientsAPI().create(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: CLIENTS_KEY }); toast.success('تم إضافة العميل') },
    onError: (err: Error) => toast.error(err.message || 'فشل إضافة العميل'),
  })
}

export function useUpdateClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<ClientRow> & { id: string }) => clientsAPI().update(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: CLIENTS_KEY }); toast.success('تم تحديث بيانات العميل') },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث بيانات العميل'),
  })
}

export function useDeleteClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => clientsAPI().delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: CLIENTS_KEY }); toast.success('تم حذف العميل') },
    onError: (err: Error) => toast.error(err.message || 'فشل حذف العميل'),
  })
}

export function useToggleBlacklist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, blacklisted, reason }: { id: string; blacklisted: boolean; reason?: string }) =>
      clientsAPI().toggleBlacklist(id, blacklisted, reason),
    onSuccess: (_data: unknown, vars: { blacklisted: boolean }) => { qc.invalidateQueries({ queryKey: CLIENTS_KEY }); toast.success(vars.blacklisted ? 'تم إدراج العميل في القائمة السوداء' : 'تم إزالة العميل من القائمة السوداء') },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث حالة القائمة السوداء'),
  })
}
