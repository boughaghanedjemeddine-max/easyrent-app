import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { vehiclesAPI } from '@/services/api'
import type { VehicleRow } from '@/electron.d'
import { toast } from 'sonner'

export const VEHICLES_KEY = ['vehicles'] as const

export function useVehicles() {
  return useQuery({
    queryKey: VEHICLES_KEY,
    queryFn: () => vehiclesAPI().getAll(),
    staleTime: 30_000,
  })
}

export function useVehicle(id: string) {
  return useQuery({
    queryKey: [...VEHICLES_KEY, id],
    queryFn: () => vehiclesAPI().getById(id),
    enabled: !!id,
  })
}

export function useCreateVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<VehicleRow, 'id' | 'created_at'>) => vehiclesAPI().create(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: VEHICLES_KEY }); toast.success('تم إضافة المركبة') },
    onError: (err: Error) => toast.error(err.message || 'فشل إضافة المركبة'),
  })
}

export function useUpdateVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<VehicleRow> & { id: string }) => vehiclesAPI().update(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: VEHICLES_KEY }); toast.success('تم تحديث المركبة') },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث المركبة'),
  })
}

export function useDeleteVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => vehiclesAPI().delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: VEHICLES_KEY }); toast.success('تم حذف المركبة') },
    onError: (err: Error) => toast.error(err.message || 'فشل حذف المركبة'),
  })
}

export function useVehicleUtilization() {
  return useQuery({
    queryKey: [...VEHICLES_KEY, 'utilization'],
    queryFn: () => vehiclesAPI().utilization(),
    staleTime: 60_000,
  })
}
