import type { DBInstance } from './database'

export const EXPENSE_CATEGORIES = ['maintenance', 'fuel', 'insurance', 'rent', 'salaries', 'taxes', 'misc'] as const
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]

export interface ExpenseRow {
  id: string
  category: ExpenseCategory
  description: string
  amount: number
  date: string
  vehicle_id?: string
  vehicle_name?: string
  notes?: string
  created_at?: string
}

export type CreateExpenseInput = Omit<ExpenseRow, 'id' | 'vehicle_name' | 'created_at'>
export type UpdateExpenseInput = Partial<Omit<ExpenseRow, 'vehicle_name' | 'created_at'>> & { id: string }

const EXP_SELECT = `
  SELECT e.*, (v.brand || ' ' || v.model) AS vehicle_name
  FROM expenses e
  LEFT JOIN vehicles v ON e.vehicle_id = v.id
`

export function getAllExpenses(db: DBInstance): ExpenseRow[] {
  return db.prepare(`${EXP_SELECT} ORDER BY e.date DESC`).all() as ExpenseRow[]
}

export function getExpenseById(db: DBInstance, id: string): ExpenseRow | null {
  return (db.prepare(`${EXP_SELECT} WHERE e.id = ?`).get(id) as ExpenseRow) ?? null
}

export function getExpensesByDateRange(db: DBInstance, from: string, to: string): ExpenseRow[] {
  return db.prepare(`${EXP_SELECT} WHERE e.date BETWEEN ? AND ? ORDER BY e.date DESC`).all(from, to) as ExpenseRow[]
}

export function createExpense(db: DBInstance, input: CreateExpenseInput): ExpenseRow {
  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO expenses (id,category,description,amount,date,vehicle_id,notes)
    VALUES (@id,@category,@description,@amount,@date,@vehicle_id,@notes)
  `).run({
    id,
    category: input.category,
    description: input.description,
    amount: input.amount,
    date: input.date,
    vehicle_id: input.vehicle_id ?? null,
    notes: input.notes ?? null,
  })
  return getExpenseById(db, id)!
}

export function updateExpense(db: DBInstance, input: UpdateExpenseInput): ExpenseRow {
  const { id, ...fields } = input
  const setClauses = Object.keys(fields).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE expenses SET ${setClauses} WHERE id = @id`).run({ ...fields, id })
  return getExpenseById(db, id)!
}

export function deleteExpense(db: DBInstance, id: string): boolean {
  const info = db.prepare('DELETE FROM expenses WHERE id = ?').run(id)
  return info.changes > 0
}

export function getMonthlyPL(db: DBInstance): {
  month: string; revenue: number; expenses: number; maintenance: number; profit: number
}[] {
  const revenue = db.prepare(`
    SELECT strftime('%Y-%m', start_date) AS month, SUM(paid_amount) AS revenue
    FROM rentals
    GROUP BY month ORDER BY month
  `).all() as {month: string; revenue: number}[]

  const expenses = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month, SUM(amount) AS expenses
    FROM expenses
    GROUP BY month ORDER BY month
  `).all() as {month: string; expenses: number}[]

  const maintCosts = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month, SUM(cost) AS expenses
    FROM maintenance
    GROUP BY month ORDER BY month
  `).all() as {month: string; expenses: number}[]

  const byMonth: Record<string, {revenue: number; expenses: number; maintenance: number}> = {}
  for (const r of revenue) byMonth[r.month] = { revenue: r.revenue, expenses: 0, maintenance: 0 }
  for (const e of expenses) {
    if (!byMonth[e.month]) byMonth[e.month] = { revenue: 0, expenses: 0, maintenance: 0 }
    byMonth[e.month].expenses += e.expenses
  }
  for (const m of maintCosts) {
    if (!byMonth[m.month]) byMonth[m.month] = { revenue: 0, expenses: 0, maintenance: 0 }
    byMonth[m.month].maintenance += m.expenses
  }

  return Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      revenue: v.revenue,
      expenses: v.expenses + v.maintenance,
      maintenance: v.maintenance,
      profit: v.revenue - v.expenses - v.maintenance,
    }))
}
