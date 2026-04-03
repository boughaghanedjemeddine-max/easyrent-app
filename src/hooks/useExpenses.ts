import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { expensesAPI } from '@/services/api'
import type { ExpenseRow } from '@/electron.d'
import { toast } from 'sonner'

export const EXPENSES_KEY = ['expenses'] as const

export function useExpenses() {
  return useQuery({
    queryKey: EXPENSES_KEY,
    queryFn: () => expensesAPI().getAll(),
    staleTime: 30_000,
  })
}

export function useMonthlyPL() {
  return useQuery({
    queryKey: [...EXPENSES_KEY, 'monthlyPL'],
    queryFn: () => expensesAPI().monthlyPL(),
    staleTime: 60_000,
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<ExpenseRow, 'id' | 'vehicle_name' | 'created_at'>) => expensesAPI().create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPENSES_KEY })
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم إضافة المصروف')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل إضافة المصروف'),
  })
}

export function useUpdateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<ExpenseRow> & { id: string }) => expensesAPI().update(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPENSES_KEY })
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم تحديث المصروف')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل تحديث المصروف'),
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => expensesAPI().delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPENSES_KEY })
      qc.invalidateQueries({ queryKey: ['opcosts'] })
      toast.success('تم حذف المصروف')
    },
    onError: (err: Error) => toast.error(err.message || 'فشل حذف المصروف'),
  })
}
