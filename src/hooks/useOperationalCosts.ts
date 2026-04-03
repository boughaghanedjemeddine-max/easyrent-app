import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { OperationalCostRow } from '@/electron.d'

const api = () => window.electronAPI!.opcosts

export const OPCOSTS_KEY = ['opcosts'] as const

// ─── Queries ─────────────────────────────────────────────────────────────────
export function useOperationalCosts() {
  return useQuery({
    queryKey: OPCOSTS_KEY,
    queryFn: () => api().getAll(),
    staleTime: 30_000,
  })
}

export function useMonthlyOperationalCosts(months = 12) {
  return useQuery({
    queryKey: [...OPCOSTS_KEY, 'monthly', months],
    queryFn: () => api().getMonthly(months),
    staleTime: 60_000,
  })
}

export function useCostBreakdown() {
  return useQuery({
    queryKey: [...OPCOSTS_KEY, 'breakdown'],
    queryFn: () => api().getCategoryBreakdown(),
    staleTime: 60_000,
  })
}

// ─── Invalidation helper ─────────────────────────────────────────────────────
function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: OPCOSTS_KEY })
  qc.invalidateQueries({ queryKey: ['maintenance'] })
  qc.invalidateQueries({ queryKey: ['expenses'] })
  qc.invalidateQueries({ queryKey: ['vehicles'] })
}

// ─── Mutations ────────────────────────────────────────────────────────────────
export function useCreateOperationalCost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: object) => api().create(input),
    onSuccess: (_data, vars: any) => {
      invalidateAll(qc)
      const label = vars.cost_type === 'maintenance' ? 'سجل الصيانة' : 'المصروف'
      toast.success(`تم إضافة ${label}`)
    },
    onError: (err: Error) => toast.error(err.message || 'فشل إضافة التكلفة'),
  })
}

export function useUpdateOperationalCost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: object) => api().update(input),
    onSuccess: () => { invalidateAll(qc); toast.success('تم تحديث التكلفة') },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث التكلفة'),
  })
}

export function useDeleteOperationalCost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, costType }: { id: string; costType: string }) =>
      api().delete(id, costType),
    onSuccess: () => { invalidateAll(qc); toast.success('تم حذف التكلفة') },
    onError: (err: Error) => toast.error(err.message || 'فشل حذف التكلفة'),
  })
}

export type { OperationalCostRow }
