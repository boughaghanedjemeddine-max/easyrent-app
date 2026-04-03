import { useQuery } from '@tanstack/react-query'
import { analyticsAPI } from '@/services/api'

export const ANALYTICS_KEY = ['analytics'] as const

export function useDashboardKPIs() {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'dashboard'],
    queryFn: () => analyticsAPI().dashboard(),
    staleTime: 15_000,
    refetchInterval: 60_000,
  })
}

export function useRevenueByMonth(months = 12) {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'revenueByMonth', months],
    queryFn: () => analyticsAPI().revenueByMonth(months),
    staleTime: 60_000,
  })
}

export function useRevenueByCategory() {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'revenueByCategory'],
    queryFn: () => analyticsAPI().revenueByCategory(),
    staleTime: 60_000,
  })
}

export function usePaymentSplit() {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'paymentSplit'],
    queryFn: () => analyticsAPI().paymentSplit(),
    staleTime: 60_000,
  })
}

export function useVehicleUtilizationAnalytics() {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'vehicleUtil'],
    queryFn: () => analyticsAPI().vehicleUtil(),
    staleTime: 60_000,
  })
}

export function useTopClients(limit = 10) {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'topClients', limit],
    queryFn: () => analyticsAPI().topClients(limit),
    staleTime: 60_000,
  })
}

export function useAlerts() {
  return useQuery({
    queryKey: [...ANALYTICS_KEY, 'alerts'],
    queryFn: () => analyticsAPI().alerts(),
    staleTime: 10_000,
    refetchInterval: 30_000,
  })
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => window.electronAPI!.settings.get(),
    staleTime: Infinity,
  })
}
