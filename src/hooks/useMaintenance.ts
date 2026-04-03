import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { maintenanceAPI } from '@/services/api'
import type { MaintenanceRow } from '@/electron.d'
import { toast } from 'sonner'

export const MAINTENANCE_KEY = ['maintenance'] as const

export function useMaintenance() {
  return useQuery({
    queryKey: MAINTENANCE_KEY,
    queryFn: () => maintenanceAPI().getAll(),
    staleTime: 30_000,
  })
}

export function useCreateMaintenance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<MaintenanceRow, 'id' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>) =>
      maintenanceAPI().create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MAINTENANCE_KEY })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      qc.invalidateQueries({ queryKey: ['expenses'] })  // refreshes P&L (includes maintenance)
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم إضافة سجل الصيانة')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل إضافة سجل الصيانة'),
  })
}

export function useUpdateMaintenance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<MaintenanceRow> & { id: string }) => maintenanceAPI().update(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MAINTENANCE_KEY })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      qc.invalidateQueries({ queryKey: ['expenses'] })
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم تحديث سجل الصيانة')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث سجل الصيانة'),
  })
}

export function useDeleteMaintenance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => maintenanceAPI().delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MAINTENANCE_KEY })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      qc.invalidateQueries({ queryKey: ['expenses'] })
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم حذف سجل الصيانة')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل حذف سجل الصيانة'),
  })
}
