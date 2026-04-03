/// <reference types="vite/client" />

// ─── Shared Domain Types ─────────────────────────────────────────────────────

interface UpdateInfo       { version: string; releaseDate: string; releaseNotes?: string }
interface DownloadProgress { bytesPerSecond: number; percent: number; transferred: number; total: number }

export interface VehicleRow {
  id: string; brand: string; model: string; year: number; plate: string
  category: string; status: 'available'|'rented'|'maintenance'|'retired'
  daily_rate: number; mileage: number; fuel_type: string; insurance_expiry: string
  color?: string; transmission?: string; image?: string; notes?: string; created_at?: string
}

export interface ClientRow {
  id: string; name: string; phone: string; email?: string
  license_no: string; license_expiry: string; national_id?: string; address?: string
  total_rentals: number; blacklisted: number; blacklist_reason?: string
  join_date: string; created_at?: string
}

export interface RentalRow {
  id: string; client_id: string; vehicle_id: string
  client_name?: string; vehicle_name?: string; vehicle_plate?: string
  start_date: string; end_date: string; actual_return?: string
  status: 'active'|'overdue'|'completed'|'cancelled'
  daily_rate: number; total_amount: number; paid_amount: number
  deposit: number; late_fee: number; payment_method: string
  mileage_out?: number; mileage_in?: number; fuel_out?: string; fuel_in?: string
  contract_no?: string; notes?: string; created_at?: string
}

export interface ReservationRow {
  id: string; client_id: string; vehicle_id: string
  client_name?: string; vehicle_name?: string; vehicle_plate?: string
  start_date: string; end_date: string
  status: 'pending'|'confirmed'|'cancelled'|'converted'
  deposit: number; notes?: string; created_at?: string
}

export interface MaintenanceRow {
  id: string; vehicle_id: string; vehicle_name?: string; vehicle_plate?: string
  type: string; description?: string; date: string; cost: number
  status: 'scheduled'|'in_progress'|'completed'; provider?: string; notes?: string
  next_due_date?: string; next_due_mileage?: number; created_at?: string
}

export interface ExpenseRow {
  id: string; category: string; description: string; amount: number
  date: string; vehicle_id?: string; vehicle_name?: string; notes?: string; created_at?: string
}

/** Unified domain object merging maintenance + expenses */
export interface OperationalCostRow {
  id: string
  cost_type: 'maintenance' | 'expense'
  category: string
  description?: string
  amount: number
  date: string
  vehicle_id?: string
  vehicle_name?: string
  vendor?: string    // provider/mechanic for maintenance
  notes?: string
  status?: 'scheduled' | 'in_progress' | 'completed'  // maintenance only
  created_at?: string
}

export interface CostBreakdown {
  category: string; cost_type: string; total: number; count: number
}

export interface MonthlyCostSummary {
  month: string; maintenance_total: number; expense_total: number; total: number
}

export interface AppSettings {
  company_name?: string; company_address?: string; company_phone?: string
  currency?: string; currency_symbol?: string; language?: string
  late_fee_per_day?: string; backup_folder?: string
  backup_auto?: string; backup_interval_days?: string
  auth_username?: string; auth_role?: string
}

export interface DashboardKPIs {
  totalVehicles: number; availableVehicles: number
  activeRentals: number; overdueRentals: number
  totalClients: number; newClientsThisMonth: number
  revenueThisMonth: number; revenueLastMonth: number
  fleetUtilizationPct: number; pendingPayments: number
  maintenanceScheduled: number; expiringLicenses: number; expiringInsurance: number
}

export interface LoginResult   { success: boolean; role?: 'admin'|'staff'; error?: string; remainingSeconds?: number }
export interface BackupResult  { success: boolean; path?: string; error?: string }

// ─── Full Electron API ───────────────────────────────────────────────────────
interface ElectronAPI {
  getAppVersion: () => Promise<string>
  getPlatform:   () => Promise<string>

  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow:    () => void

  downloadUpdate: () => void
  installUpdate:  () => void

  onUpdateChecking:         (cb: () => void) => void
  onUpdateAvailable:        (cb: (info: UpdateInfo) => void) => void
  onUpdateNotAvailable:     (cb: () => void) => void
  onUpdateError:            (cb: (msg: string) => void) => void
  onUpdateDownloadProgress: (cb: (p: DownloadProgress) => void) => void
  onUpdateDownloaded:       (cb: () => void) => void
  onMainProcessMessage:     (cb: (msg: string) => void) => void
  removeAllListeners:       (channel: string) => void

  auth: {
    login:          (username: string, password: string) => Promise<LoginResult>
    changePassword: (current: string, next: string) => Promise<{ success: boolean; error?: string }>
  }

  settings: {
    get:    () => Promise<AppSettings>
    update: (s: Partial<AppSettings>) => Promise<{ success: boolean }>
  }

  vehicles: {
    getAll:            () => Promise<VehicleRow[]>
    getById:           (id: string) => Promise<VehicleRow | null>
    create:            (input: Omit<VehicleRow, 'id'|'created_at'>) => Promise<VehicleRow>
    update:            (input: Partial<VehicleRow> & { id: string }) => Promise<VehicleRow>
    delete:            (id: string) => Promise<boolean>
    utilization:       () => Promise<{ total: number; available: number; rented: number; maintenance: number }>
    expiringInsurance: (days?: number) => Promise<VehicleRow[]>
  }

  clients: {
    getAll:           () => Promise<ClientRow[]>
    getById:          (id: string) => Promise<ClientRow | null>
    search:           (q: string) => Promise<ClientRow[]>
    create:           (input: Omit<ClientRow, 'id'|'total_rentals'|'created_at'>) => Promise<ClientRow>
    update:           (input: Partial<ClientRow> & { id: string }) => Promise<ClientRow>
    delete:           (id: string) => Promise<boolean>
    toggleBlacklist:  (id: string, blacklisted: boolean, reason?: string) => Promise<ClientRow>
    expiringLicenses: (days?: number) => Promise<ClientRow[]>
  }

  rentals: {
    getAll:        () => Promise<RentalRow[]>
    getById:       (id: string) => Promise<RentalRow | null>
    getByClient:   (clientId: string) => Promise<RentalRow[]>
    create:        (input: object) => Promise<RentalRow | { error: string }>
    returnVehicle: (id: string, opts: { actual_return: string; mileage_in: number; fuel_in: string; paid_amount: number; late_fee?: number; notes?: string }) => Promise<RentalRow | { error: string }>
    addPayment:    (rentalId: string, amount: number) => Promise<RentalRow | { error: string }>
    updateOverdue: () => Promise<number>
    kpis:          () => Promise<{ active: number; overdue: number; completedThisMonth: number; revenueThisMonth: number }>
  }

  reservations: {
    getAll:            () => Promise<ReservationRow[]>
    getById:           (id: string) => Promise<ReservationRow | null>
    create:            (input: object) => Promise<ReservationRow | { error: string }>
    update:            (input: Partial<ReservationRow> & { id: string }) => Promise<ReservationRow>
    cancel:            (id: string) => Promise<boolean>
    checkAvailability: (vehicleId: string, startDate: string, endDate: string, excludeId?: string) => Promise<{ available: boolean; conflict?: 'rental' | 'reservation' }>
  }

  maintenance: {
    getAll:        () => Promise<MaintenanceRow[]>
    getById:       (id: string) => Promise<MaintenanceRow | null>
    create:        (input: Omit<MaintenanceRow, 'id'|'vehicle_name'|'vehicle_plate'|'created_at'>) => Promise<MaintenanceRow>
    update:        (input: Partial<MaintenanceRow> & { id: string }) => Promise<MaintenanceRow>
    delete:        (id: string) => Promise<boolean>
    costByVehicle: () => Promise<{ vehicle_name: string; total_cost: number }[]>
  }

  expenses: {
    getAll:     () => Promise<ExpenseRow[]>
    getById:    (id: string) => Promise<ExpenseRow | null>
    getByRange: (from: string, to: string) => Promise<ExpenseRow[]>
    create:     (input: Omit<ExpenseRow, 'id'|'vehicle_name'|'created_at'>) => Promise<ExpenseRow>
    update:     (input: Partial<ExpenseRow> & { id: string }) => Promise<ExpenseRow>
    delete:     (id: string) => Promise<boolean>
    monthlyPL:  () => Promise<{ month: string; revenue: number; expenses: number; maintenance: number; profit: number }[]>
  }

  opcosts: {
    getAll:               () => Promise<OperationalCostRow[]>
    getByRange:           (from: string, to: string) => Promise<OperationalCostRow[]>
    getCategoryBreakdown: () => Promise<CostBreakdown[]>
    getMonthly:           (months?: number) => Promise<MonthlyCostSummary[]>
    create:               (input: object) => Promise<OperationalCostRow>
    update:               (input: object) => Promise<OperationalCostRow>
    delete:               (id: string, costType: string) => Promise<boolean>
  }

  analytics: {
    dashboard:         () => Promise<DashboardKPIs>
    revenueByMonth:    (months?: number) => Promise<{ month: string; revenue: number; expenses: number; profit: number }[]>
    revenueByCategory: () => Promise<{ category: string; revenue: number; count: number }[]>
    paymentSplit:      () => Promise<{ method: string; amount: number; count: number }[]>
    vehicleUtil:       () => Promise<{ vehicle: string; days_rented: number; days_available: number; utilization_pct: number }[]>
    topClients:        (limit?: number) => Promise<{ client_name: string; total_spent: number; rental_count: number }[]>
    alerts:            () => Promise<{ type: string; message: string; severity: 'critical'|'warning'|'info'; ref_id?: string }[]>
  }

  backup: {
    create:       (targetDir?: string) => Promise<BackupResult>
    chooseFolder: () => Promise<string | null>
    restore:      (filePath?: string) => Promise<BackupResult>
  }

  pdf: {
    /** Render HTML to PDF using Electron's native Chromium renderer (full Arabic/RTL support) */
    generateFromHtml: (htmlContent: string, filename: string) => Promise<{ success: boolean; path?: string; error?: string }>
  }

  license: {
    check:     () => Promise<boolean>
    status:    () => Promise<'ok' | 'not_activated' | 'wrong_machine'>
    machineId: () => Promise<string>
    activate:  (key: string) => Promise<{ success: boolean; error?: string }>
    info:      () => Promise<{ key: string; activatedAt: string; machineId: string } | null>
    revoke:    () => Promise<{ success: boolean }>
  }
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

export {}
