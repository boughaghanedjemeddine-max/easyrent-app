import type { DBInstance } from './database'

export interface DashboardKPIs {
  totalVehicles: number
  availableVehicles: number
  activeRentals: number
  overdueRentals: number
  totalClients: number
  newClientsThisMonth: number
  revenueThisMonth: number
  revenueLastMonth: number
  fleetUtilizationPct: number
  pendingPayments: number
  maintenanceScheduled: number
  expiringLicenses: number
  expiringInsurance: number
}

export interface MonthlyRevenue { month: string; revenue: number; expenses: number; profit: number }
export interface CategoryRevenue { category: string; revenue: number; count: number }
export interface PaymentMethodSplit { method: string; amount: number; count: number }
export interface VehicleUtilization {
  vehicle_id: string
  vehicle: string
  rental_count: number
  total_days: number
  revenue: number
  utilization_pct: number
}

export function getDashboardKPIs(db: DBInstance): DashboardKPIs {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10)
  const today = now.toISOString().slice(0, 10)
  const in30 = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)

  const n = (q: string, ...params: unknown[]) =>
    (db.prepare(q).get(...params as []) as {n: number}).n

  const totalVehicles = n(`SELECT COUNT(*) AS n FROM vehicles WHERE status != 'retired'`)
  const availableVehicles = n(`SELECT COUNT(*) AS n FROM vehicles WHERE status = 'available'`)
  const activeRentals = n(`SELECT COUNT(*) AS n FROM rentals WHERE status = 'active'`)
  const overdueRentals = n(`SELECT COUNT(*) AS n FROM rentals WHERE status = 'overdue'`)
  const totalClients = n(`SELECT COUNT(*) AS n FROM clients WHERE blacklisted = 0`)
  const newClientsThisMonth = n(`SELECT COUNT(*) AS n FROM clients WHERE join_date >= ?`, monthStart)

  // Cash-basis accounting: count payments when they were received (created_at), not rental start_date
  const revenueThisMonth = ((db.prepare(`SELECT COALESCE(SUM(paid_amount),0) AS n FROM rentals WHERE created_at >= ?`).get(monthStart) as {n:number}).n)
  const revenueLastMonth = ((db.prepare(`SELECT COALESCE(SUM(paid_amount),0) AS n FROM rentals WHERE created_at >= ? AND created_at < ?`).get(lastMonthStart, monthStart) as {n:number}).n)

  const fleetUtilizationPct = totalVehicles > 0
    ? Math.round(((activeRentals + overdueRentals) / totalVehicles) * 100)
    : 0

  const pendingPayments = ((db.prepare(`SELECT COALESCE(SUM(total_amount - paid_amount + late_fee),0) AS n FROM rentals WHERE status IN ('active','overdue')`).get() as {n:number}).n)
  const maintenanceScheduled = n(`SELECT COUNT(*) AS n FROM maintenance WHERE status IN ('scheduled','in_progress')`)
  const expiringLicenses = n(`SELECT COUNT(*) AS n FROM clients WHERE license_expiry BETWEEN ? AND ? AND blacklisted = 0`, today, in30)
  const expiringInsurance = n(`SELECT COUNT(*) AS n FROM vehicles WHERE insurance_expiry BETWEEN ? AND ? AND status != 'retired'`, today, in30)

  return {
    totalVehicles, availableVehicles, activeRentals, overdueRentals,
    totalClients, newClientsThisMonth,
    revenueThisMonth, revenueLastMonth,
    fleetUtilizationPct,
    pendingPayments,
    maintenanceScheduled,
    expiringLicenses,
    expiringInsurance,
  }
}

export function getRevenueByMonth(db: DBInstance, months = 12): MonthlyRevenue[] {
  const rows = db.prepare(`
    SELECT strftime('%Y-%m', start_date) AS month, SUM(paid_amount) AS revenue
    FROM rentals
    WHERE start_date >= date('now', '-${months} months')
    GROUP BY month ORDER BY month
  `).all() as {month: string; revenue: number}[]

  // Accounting model:
  // - Revenue   = SUM(paid_amount) from rentals (cash-basis: grouped by created_at date of payment)
  // - Expenses  = SUM(amount) from expenses table (all non-maintenance categories)
  // - Maintenance costs = SUM(cost) from maintenance table ONLY
  // IMPORTANT: expenses table may also have category='maintenance' rows (from OperationalCosts UI).
  // To avoid double-counting, we exclude category='maintenance' from the expenses query
  // and rely solely on the maintenance table for those costs.
  const expRows = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month, SUM(amount) AS expenses
    FROM expenses
    WHERE date >= date('now', '-${months} months')
      AND category != 'maintenance'
    GROUP BY month ORDER BY month
  `).all() as {month: string; expenses: number}[]

  // Maintenance costs sourced exclusively from the maintenance table
  const maintRows = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month, SUM(cost) AS expenses
    FROM maintenance
    WHERE date >= date('now', '-${months} months')
    GROUP BY month ORDER BY month
  `).all() as {month: string; expenses: number}[]

  const byMonth: Record<string, {revenue: number; expenses: number}> = {}
  for (const r of rows) byMonth[r.month] = { revenue: r.revenue, expenses: 0 }
  for (const e of expRows) {
    if (!byMonth[e.month]) byMonth[e.month] = { revenue: 0, expenses: 0 }
    byMonth[e.month].expenses += e.expenses
  }
  for (const m of maintRows) {
    if (!byMonth[m.month]) byMonth[m.month] = { revenue: 0, expenses: 0 }
    byMonth[m.month].expenses += m.expenses
  }

  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, ...v, profit: v.revenue - v.expenses }))
}

export function getRevenueByCategory(db: DBInstance): CategoryRevenue[] {
  return db.prepare(`
    SELECT v.category, SUM(r.paid_amount) AS revenue, COUNT(r.id) AS count
    FROM rentals r
    JOIN vehicles v ON r.vehicle_id = v.id
    WHERE r.status IN ('completed','active','overdue')
    GROUP BY v.category ORDER BY revenue DESC
  `).all() as CategoryRevenue[]
}

export function getPaymentMethodSplit(db: DBInstance): PaymentMethodSplit[] {
  return db.prepare(`
    SELECT payment_method AS method, SUM(paid_amount) AS amount, COUNT(*) AS count
    FROM rentals
    WHERE paid_amount > 0
    GROUP BY payment_method ORDER BY amount DESC
  `).all() as PaymentMethodSplit[]
}

export function getVehicleUtilization(db: DBInstance): VehicleUtilization[] {
  return db.prepare(`
    SELECT
      v.id   AS vehicle_id,
      (v.brand || ' ' || v.model || ' (' || v.plate || ')') AS vehicle,
      COUNT(r.id) AS rental_count,
      COALESCE(SUM(CAST(julianday(r.end_date) - julianday(r.start_date) AS INTEGER)), 0) AS total_days,
      COALESCE(SUM(r.paid_amount), 0) AS revenue,
      ROUND(
        COALESCE(SUM(julianday(r.end_date) - julianday(r.start_date)), 0) /
        MAX(julianday('now') - julianday(v.created_at), 30) * 100
      , 1) AS utilization_pct
    FROM vehicles v
    LEFT JOIN rentals r ON v.id = r.vehicle_id AND r.status IN ('completed','active','overdue')
    GROUP BY v.id
    ORDER BY utilization_pct DESC
  `).all() as VehicleUtilization[]
}

export function getTopClients(db: DBInstance, limit = 10): { client_id: string; client_name: string; total_spent: number; rental_count: number }[] {
  return db.prepare(`
    SELECT c.id AS client_id, c.name AS client_name, COALESCE(SUM(r.paid_amount),0) AS total_spent, COUNT(r.id) AS rental_count
    FROM rentals r
    JOIN clients c ON r.client_id = c.id
    GROUP BY r.client_id
    ORDER BY total_spent DESC
    LIMIT ?
  `).all(limit) as { client_id: string; client_name: string; total_spent: number; rental_count: number }[]
}

export function getAlerts(db: DBInstance): {
  type: 'overdue' | 'expiry_license' | 'expiry_insurance' | 'maintenance'
  message: string
  severity: 'critical' | 'warning' | 'info'
  ref_id?: string
}[] {
  const alerts: ReturnType<typeof getAlerts> = []
  const today = new Date().toISOString().slice(0, 10)
  const in15 = new Date(Date.now() + 15 * 86400_000).toISOString().slice(0, 10)
  const in30 = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)

  // Overdue rentals
  const overdueRentals = db.prepare(`
    SELECT r.id, c.name, (v.brand||' '||v.model) AS veh, r.end_date
    FROM rentals r JOIN clients c ON r.client_id=c.id JOIN vehicles v ON r.vehicle_id=v.id
    WHERE r.status='overdue'
    ORDER BY r.end_date LIMIT 10
  `).all() as {id:string;name:string;veh:string;end_date:string}[]
  for (const r of overdueRentals) {
    alerts.push({ type: 'overdue', message: `${r.name} – ${r.veh} (منتهية منذ ${r.end_date})`, severity: 'critical', ref_id: r.id })
  }

  // Expiring licenses ≤ 15 days
  const expLic15 = db.prepare(`SELECT id, name, license_expiry FROM clients WHERE license_expiry BETWEEN ? AND ? AND blacklisted=0`).all(today, in15) as {id:string;name:string;license_expiry:string}[]
  for (const c of expLic15) {
    alerts.push({ type: 'expiry_license', message: `رخصة ${c.name} تنتهي ${c.license_expiry}`, severity: 'critical', ref_id: c.id })
  }

  // Expiring licenses ≤ 30 days
  const expLic30 = db.prepare(`SELECT id, name, license_expiry FROM clients WHERE license_expiry BETWEEN ? AND ? AND blacklisted=0`).all(in15, in30) as {id:string;name:string;license_expiry:string}[]
  for (const c of expLic30) {
    alerts.push({ type: 'expiry_license', message: `رخصة ${c.name} تنتهي ${c.license_expiry}`, severity: 'warning', ref_id: c.id })
  }

  // Expiring insurance ≤ 30 days
  const expIns = db.prepare(`SELECT id, brand, model, insurance_expiry FROM vehicles WHERE insurance_expiry BETWEEN ? AND ? AND status!='retired'`).all(today, in30) as {id:string;brand:string;model:string;insurance_expiry:string}[]
  for (const v of expIns) {
    alerts.push({ type: 'expiry_insurance', message: `تأمين ${v.brand} ${v.model} ينتهي ${v.insurance_expiry}`, severity: v.insurance_expiry <= in15 ? 'critical' : 'warning', ref_id: v.id })
  }

  // Scheduled maintenance
  const maint = db.prepare(`SELECT m.id, (v.brand||' '||v.model) AS veh, m.type, m.date FROM maintenance m JOIN vehicles v ON m.vehicle_id=v.id WHERE m.status='scheduled' ORDER BY m.date LIMIT 5`).all() as {id:string;veh:string;type:string;date:string}[]
  for (const m of maint) {
    alerts.push({ type: 'maintenance', message: `${m.type} – ${m.veh} مجدولة ${m.date}`, severity: 'info', ref_id: m.id })
  }

  return alerts
}
