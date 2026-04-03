import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { rentalsAPI } from '@/services/api'
import { toast } from 'sonner'

export const RENTALS_KEY = ['rentals'] as const

export function useRentals() {
  return useQuery({
    queryKey: RENTALS_KEY,
    queryFn: () => rentalsAPI().getAll(),
    staleTime: 15_000,
  })
}

export function useRental(id: string) {
  return useQuery({
    queryKey: [...RENTALS_KEY, id],
    queryFn: () => rentalsAPI().getById(id),
    enabled: !!id,
  })
}

export function useRentalKPIs() {
  return useQuery({
    queryKey: [...RENTALS_KEY, 'kpis'],
    queryFn: () => rentalsAPI().kpis(),
    staleTime: 15_000,
  })
}

const ERROR_MAP: Record<string, string> = {
  CLIENT_NOT_FOUND:      'العميل غير موجود',
  CLIENT_BLACKLISTED:    'العميل في القائمة السوداء',
  VEHICLE_NOT_FOUND:     'المركبة غير موجودة',
  VEHICLE_NOT_AVAILABLE: 'المركبة غير متاحة حالياً',
  DOUBLE_BOOKING:        'المركبة محجوزة في هذه الفترة',
  RENTAL_NOT_FOUND:      'عقد الإيجار غير موجود',
  DB_NOT_READY:          'قاعدة البيانات غير جاهزة',
}
const humanize = (msg: string) => ERROR_MAP[msg] ?? msg

export function useCreateRental() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: object) => rentalsAPI().create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: RENTALS_KEY })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('تم إنشاء عقد الإيجار')
    },
    onError: (err: Error) => toast.error(humanize(err.message) || 'فشل إنشاء عقد الإيجار'),
  })
}

export function useReturnVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, actual_return, mileage_in, fuel_in, paid_amount, late_fee, notes }: {
      id: string
      actual_return: string
      mileage_in: number
      fuel_in: string
      paid_amount: number
      late_fee?: number
      notes?: string
    }) => rentalsAPI().returnVehicle(id, { actual_return, mileage_in, fuel_in, paid_amount, late_fee, notes }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: RENTALS_KEY })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('تم إعادة المركبة بنجاح')
    },
    onError: (err: Error) => toast.error(humanize(err.message) || 'فشل إعادة المركبة'),
  })
}

export function useAddPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number; method?: string }) =>
      rentalsAPI().addPayment(id, amount),
    onSuccess: () => { qc.invalidateQueries({ queryKey: RENTALS_KEY }); toast.success('تم تسجيل الدفعة') },
    onError: (err: Error) => toast.error(humanize(err.message) || 'فشل تسجيل الدفعة'),
  })
}
