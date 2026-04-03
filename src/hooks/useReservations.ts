import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reservationsAPI } from '@/services/api'
import { toast } from 'sonner'

export const RESERVATIONS_KEY = ['reservations'] as const

export function useReservations() {
  return useQuery({
    queryKey: RESERVATIONS_KEY,
    queryFn: () => reservationsAPI().getAll(),
    staleTime: 30_000,
  })
}

const RES_ERROR_MAP: Record<string, string> = {
  DOUBLE_BOOKING: 'المركبة محجوزة في هذه الفترة',
  DB_NOT_READY:   'قاعدة البيانات غير جاهزة',
}
const hrErr = (msg: string) => RES_ERROR_MAP[msg] ?? msg

export function useCreateReservation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: object) => reservationsAPI().create(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: RESERVATIONS_KEY }); toast.success('تم إنشاء الحجز') },
    onError: (err: Error) => toast.error(hrErr(err.message) || 'فشل إنشاء الحجز'),
  })
}

export function useUpdateReservation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: object) => reservationsAPI().update(input as Parameters<ReturnType<typeof reservationsAPI>['update']>[0]),
    onSuccess: () => { qc.invalidateQueries({ queryKey: RESERVATIONS_KEY }); toast.success('تم تحديث الحجز') },
    onError: (err: Error) => toast.error(hrErr(err.message) || 'فشل تحديث الحجز'),
  })
}

export function useCancelReservation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => reservationsAPI().cancel(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: RESERVATIONS_KEY }); toast.success('تم إلغاء الحجز') },
    onError: (err: Error) => toast.error(hrErr(err.message) || 'فشل إلغاء الحجز'),
  })
}

export function useCheckAvailability() {
  return async (vehicleId: string, startDate: string, endDate: string, excludeId?: string) => {
    return reservationsAPI().checkAvailability(vehicleId, startDate, endDate, excludeId)
  }
}
