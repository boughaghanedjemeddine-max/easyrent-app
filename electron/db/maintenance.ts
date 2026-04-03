import type { DBInstance } from './database'

export interface MaintenanceRow {
  id: string
  vehicle_id: string
  vehicle_name?: string
  vehicle_plate?: string
  type: string
  description?: string
  date: string
  cost: number
  status: 'scheduled' | 'in_progress' | 'completed'
  provider?: string
  notes?: string
  created_at?: string
}

export type CreateMaintenanceInput = Omit<MaintenanceRow, 'id' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>
export type UpdateMaintenanceInput = Partial<Omit<MaintenanceRow, 'vehicle_name' | 'vehicle_plate' | 'created_at'>> & { id: string }

const MAINT_SELECT = `
  SELECT m.*,
    (v.brand || ' ' || v.model) AS vehicle_name,
    v.plate AS vehicle_plate
  FROM maintenance m
  JOIN vehicles v ON m.vehicle_id = v.id
`

export function getAllMaintenance(db: DBInstance): MaintenanceRow[] {
  return db.prepare(`${MAINT_SELECT} ORDER BY m.date DESC`).all() as MaintenanceRow[]
}

export function getMaintenanceById(db: DBInstance, id: string): MaintenanceRow | null {
  return (db.prepare(`${MAINT_SELECT} WHERE m.id = ?`).get(id) as MaintenanceRow) ?? null
}

export function createMaintenance(db: DBInstance, input: CreateMaintenanceInput): MaintenanceRow {
  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO maintenance (id,vehicle_id,type,description,date,cost,status,provider,notes)
    VALUES (@id,@vehicle_id,@type,@description,@date,@cost,@status,@provider,@notes)
  `).run({
    id,
    vehicle_id: input.vehicle_id,
    type: input.type,
    description: input.description ?? null,
    date: input.date,
    cost: input.cost ?? 0,
    status: input.status,
    provider: input.provider ?? null,
    notes: (input as any).notes ?? null,
  })

  // Mark vehicle as in maintenance if status is in_progress
  if (input.status === 'in_progress') {
    db.prepare(`UPDATE vehicles SET status = 'maintenance' WHERE id = ?`).run(input.vehicle_id)
  }

  return getMaintenanceById(db, id)!
}

export function updateMaintenance(db: DBInstance, input: UpdateMaintenanceInput): MaintenanceRow {
  const { id, ...fields } = input
  const setClauses = Object.keys(fields).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE maintenance SET ${setClauses} WHERE id = @id`).run({ ...fields, id })

  // Auto-restore vehicle if maintenance completed
  if (fields.status === 'completed') {
    const row = db.prepare('SELECT vehicle_id FROM maintenance WHERE id = ?').get(id) as {vehicle_id:string}
    db.prepare(`UPDATE vehicles SET status = 'available' WHERE id = ? AND status = 'maintenance'`).run(row.vehicle_id)
  }
  if (fields.status === 'in_progress') {
    const row = db.prepare('SELECT vehicle_id FROM maintenance WHERE id = ?').get(id) as {vehicle_id:string}
    db.prepare(`UPDATE vehicles SET status = 'maintenance' WHERE id = ?`).run(row.vehicle_id)
  }

  return getMaintenanceById(db, id)!
}

export function deleteMaintenance(db: DBInstance, id: string): boolean {
  const row = db.prepare('SELECT vehicle_id, status FROM maintenance WHERE id = ?').get(id) as MaintenanceRow | undefined
  if (!row) return false
  db.prepare('DELETE FROM maintenance WHERE id = ?').run(id)
  if (row.status === 'in_progress') {
    db.prepare(`UPDATE vehicles SET status = 'available' WHERE id = ? AND status = 'maintenance'`).run(row.vehicle_id)
  }
  return true
}

export function getMaintenanceCostByVehicle(db: DBInstance): { vehicle_name: string; total_cost: number }[] {
  return db.prepare(`
    SELECT (v.brand || ' ' || v.model) AS vehicle_name, SUM(m.cost) AS total_cost
    FROM maintenance m
    JOIN vehicles v ON m.vehicle_id = v.id
    WHERE m.status = 'completed'
    GROUP BY m.vehicle_id
    ORDER BY total_cost DESC
  `).all() as { vehicle_name: string; total_cost: number }[]
}
