/**
 * Unified Operational Costs Service
 * Merges maintenance + expenses into one domain object.
 * Use for UI, reports, and financial analytics.
 * Actual writes still route to the original maintenance/expenses tables.
 */
import type { DBInstance } from './database'
import * as MaintenanceService from './maintenance'
import * as ExpenseService from './expenses'
import type { ExpenseCategory } from './expenses'

// ─── Domain type ──────────────────────────────────────────────────────────────
export interface OperationalCostRow {
  id: string
  cost_type: 'maintenance' | 'expense'
  category: string
  description?: string
  amount: number
  date: string
  vehicle_id?: string
  vehicle_name?: string
  vendor?: string       // maintenance.provider
  notes?: string
  status?: string       // maintenance status only
  created_at?: string
}

export interface CostBreakdown {
  category: string
  cost_type: string
  total: number
  count: number
}

export interface MonthlyCostSummary {
  month: string
  maintenance_total: number
  expense_total: number
  total: number
}

// ─── SQL helper ───────────────────────────────────────────────────────────────
// UNION ALL over both tables — does NOT modify the schema
const UNION_CTE = `
  SELECT
    m.id,
    'maintenance' AS cost_type,
    m.type        AS category,
    m.description,
    m.cost        AS amount,
    m.date,
    m.vehicle_id,
    (v.brand || ' ' || v.model) AS vehicle_name,
    m.provider    AS vendor,
    m.notes,
    m.status,
    m.created_at
  FROM maintenance m
  LEFT JOIN vehicles v ON m.vehicle_id = v.id
  UNION ALL
  SELECT
    e.id,
    'expense'     AS cost_type,
    e.category,
    e.description,
    e.amount,
    e.date,
    e.vehicle_id,
    (v2.brand || ' ' || v2.model) AS vehicle_name,
    NULL          AS vendor,
    e.notes,
    NULL          AS status,
    e.created_at
  FROM expenses e
  LEFT JOIN vehicles v2 ON e.vehicle_id = v2.id
`

// ─── Queries ──────────────────────────────────────────────────────────────────
export function getAllOperationalCosts(db: DBInstance): OperationalCostRow[] {
  return db.prepare(`SELECT * FROM (${UNION_CTE}) ORDER BY date DESC`).all() as OperationalCostRow[]
}

export function getOperationalCostsByDateRange(db: DBInstance, from: string, to: string): OperationalCostRow[] {
  return db.prepare(
    `SELECT * FROM (${UNION_CTE}) WHERE date BETWEEN ? AND ? ORDER BY date DESC`
  ).all(from, to) as OperationalCostRow[]
}

export function getCostBreakdown(db: DBInstance): CostBreakdown[] {
  return db.prepare(`
    SELECT category, cost_type, SUM(amount) AS total, COUNT(*) AS count
    FROM (${UNION_CTE})
    GROUP BY cost_type, category
    ORDER BY total DESC
  `).all() as CostBreakdown[]
}

export function getMonthlyOperationalCosts(db: DBInstance, months = 12): MonthlyCostSummary[] {
  const rows = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month, cost_type, SUM(amount) AS total
    FROM (${UNION_CTE})
    WHERE date >= date('now', '-${months} months')
    GROUP BY month, cost_type
    ORDER BY month
  `).all() as { month: string; cost_type: string; total: number }[]

  const byMonth: Record<string, { maintenance_total: number; expense_total: number }> = {}
  for (const row of rows) {
    if (!byMonth[row.month]) byMonth[row.month] = { maintenance_total: 0, expense_total: 0 }
    if (row.cost_type === 'maintenance') byMonth[row.month].maintenance_total += row.total
    else byMonth[row.month].expense_total += row.total
  }

  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      maintenance_total: v.maintenance_total,
      expense_total: v.expense_total,
      total: v.maintenance_total + v.expense_total,
    }))
}

// ─── Mutations ────────────────────────────────────────────────────────────────
export type CreateOperationalCostInput = {
  cost_type: 'maintenance' | 'expense'
  category: string
  description?: string
  amount: number
  date: string
  vehicle_id?: string
  vendor?: string
  notes?: string
  /** maintenance only */
  status?: 'scheduled' | 'in_progress' | 'completed'
}

export function createOperationalCost(db: DBInstance, input: CreateOperationalCostInput): OperationalCostRow {
  if (input.cost_type === 'maintenance') {
    const row = MaintenanceService.createMaintenance(db, {
      vehicle_id: input.vehicle_id!,
      type: input.category,
      description: input.description,
      date: input.date,
      cost: input.amount,
      status: input.status ?? 'completed',
      provider: input.vendor,
      notes: input.notes,
    })
    return {
      id: row.id, cost_type: 'maintenance', category: row.type,
      description: row.description, amount: row.cost, date: row.date,
      vehicle_id: row.vehicle_id, vehicle_name: row.vehicle_name,
      vendor: row.provider, notes: row.notes, status: row.status, created_at: row.created_at,
    }
  } else {
    const row = ExpenseService.createExpense(db, {
      category: input.category as ExpenseCategory,
      description: input.description ?? input.category,
      amount: input.amount,
      date: input.date,
      vehicle_id: input.vehicle_id,
      notes: input.notes,
    })
    return {
      id: row.id, cost_type: 'expense', category: row.category,
      description: row.description, amount: row.amount, date: row.date,
      vehicle_id: row.vehicle_id ?? undefined, vehicle_name: row.vehicle_name,
      notes: row.notes, created_at: row.created_at,
    }
  }
}

export type UpdateOperationalCostInput = Partial<CreateOperationalCostInput> & {
  id: string
  cost_type: 'maintenance' | 'expense'
}

export function updateOperationalCost(db: DBInstance, input: UpdateOperationalCostInput): OperationalCostRow {
  if (input.cost_type === 'maintenance') {
    const row = MaintenanceService.updateMaintenance(db, {
      id: input.id,
      ...(input.vehicle_id  !== undefined && { vehicle_id: input.vehicle_id }),
      ...(input.category    !== undefined && { type: input.category }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.date        !== undefined && { date: input.date }),
      ...(input.amount      !== undefined && { cost: input.amount }),
      ...(input.status      !== undefined && { status: input.status }),
      ...(input.vendor      !== undefined && { provider: input.vendor }),
      ...(input.notes       !== undefined && { notes: input.notes }),
    })
    return {
      id: row.id, cost_type: 'maintenance', category: row.type,
      description: row.description, amount: row.cost, date: row.date,
      vehicle_id: row.vehicle_id, vehicle_name: row.vehicle_name,
      vendor: row.provider, notes: row.notes, status: row.status, created_at: row.created_at,
    }
  } else {
    const row = ExpenseService.updateExpense(db, {
      id: input.id,
      ...(input.category    !== undefined && { category: input.category as ExpenseCategory }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.amount      !== undefined && { amount: input.amount }),
      ...(input.date        !== undefined && { date: input.date }),
      ...(input.vehicle_id  !== undefined && { vehicle_id: input.vehicle_id }),
      ...(input.notes       !== undefined && { notes: input.notes }),
    })
    return {
      id: row.id, cost_type: 'expense', category: row.category,
      description: row.description, amount: row.amount, date: row.date,
      vehicle_id: row.vehicle_id ?? undefined, vehicle_name: row.vehicle_name,
      notes: row.notes, created_at: row.created_at,
    }
  }
}

export function deleteOperationalCost(db: DBInstance, id: string, costType: 'maintenance' | 'expense'): boolean {
  return costType === 'maintenance'
    ? MaintenanceService.deleteMaintenance(db, id)
    : ExpenseService.deleteExpense(db, id)
}
