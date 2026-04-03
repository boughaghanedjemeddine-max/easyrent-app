import type { DBInstance } from './database'

export interface VehicleRow {
  id: string
  brand: string
  model: string
  year: number
  plate: string
  category: string
  status: 'available' | 'rented' | 'maintenance' | 'retired'
  daily_rate: number
  mileage: number
  fuel_type: string
  insurance_expiry: string
  color?: string
  transmission?: string
  image?: string
  notes?: string
  created_at?: string
}

export type CreateVehicleInput = Omit<VehicleRow, 'id' | 'created_at'>
export type UpdateVehicleInput = Partial<CreateVehicleInput> & { id: string }

export function getAllVehicles(db: DBInstance): VehicleRow[] {
  return db.prepare('SELECT * FROM vehicles ORDER BY brand, model').all() as VehicleRow[]
}

export function getVehicleById(db: DBInstance, id: string): VehicleRow | null {
  return (db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id) as VehicleRow) ?? null
}

export function createVehicle(db: DBInstance, input: CreateVehicleInput): VehicleRow {
  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO vehicles (id,brand,model,year,plate,category,status,daily_rate,mileage,fuel_type,insurance_expiry,color,transmission,image,notes)
    VALUES (@id,@brand,@model,@year,@plate,@category,@status,@daily_rate,@mileage,@fuel_type,@insurance_expiry,@color,@transmission,@image,@notes)
  `).run({
    id,
    brand: input.brand,
    model: input.model,
    year: input.year,
    plate: input.plate,
    category: input.category,
    status: input.status,
    daily_rate: input.daily_rate,
    mileage: input.mileage ?? 0,
    fuel_type: input.fuel_type,
    insurance_expiry: input.insurance_expiry ?? null,
    color: input.color ?? null,
    transmission: input.transmission ?? 'manual',
    image: input.image ?? null,
    notes: input.notes ?? null,
  })
  return getVehicleById(db, id)!
}

export function updateVehicle(db: DBInstance, input: UpdateVehicleInput): VehicleRow {
  const { id, ...fields } = input
  const setClauses = Object.keys(fields).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE vehicles SET ${setClauses} WHERE id = @id`).run({ ...fields, id })
  return getVehicleById(db, id)!
}

export function deleteVehicle(db: DBInstance, id: string): boolean {
  // Block if there is an active/overdue rental on this vehicle
  const active = db.prepare(`SELECT id FROM rentals WHERE vehicle_id = ? AND status IN ('active','overdue')`).get(id)
  if (active) return false

  // Cascade-delete all historical records in a single atomic transaction
  const cascade = db.transaction(() => {
    db.prepare(`DELETE FROM payments     WHERE rental_id IN (SELECT id FROM rentals WHERE vehicle_id = ?)`).run(id)
    db.prepare(`DELETE FROM rentals      WHERE vehicle_id = ?`).run(id)
    db.prepare(`DELETE FROM reservations WHERE vehicle_id = ?`).run(id)
    db.prepare(`DELETE FROM maintenance  WHERE vehicle_id = ?`).run(id)
    db.prepare(`DELETE FROM expenses     WHERE vehicle_id = ?`).run(id)
    db.prepare(`DELETE FROM vehicles     WHERE id = ?`).run(id)
  })
  cascade()
  return true
}

export function getVehicleUtilizationStats(db: DBInstance): {
  total: number; available: number; rented: number; maintenance: number
} {
  const rows = db.prepare(`
    SELECT status, COUNT(*) as count FROM vehicles GROUP BY status
  `).all() as {status: string; count: number}[]
  const byStatus: Record<string, number> = {}
  for (const r of rows) byStatus[r.status] = r.count
  const total = rows.reduce((s, r) => s + r.count, 0)
  return {
    total,
    available: byStatus['available'] ?? 0,
    rented: byStatus['rented'] ?? 0,
    maintenance: byStatus['maintenance'] ?? 0,
  }
}

export function getExpiringInsuranceVehicles(db: DBInstance, daysAhead = 30): VehicleRow[] {
  const cutoff = new Date(Date.now() + daysAhead * 86400_000).toISOString().slice(0, 10)
  return db.prepare(`
    SELECT * FROM vehicles WHERE insurance_expiry <= ? AND status != 'retired' ORDER BY insurance_expiry
  `).all(cutoff) as VehicleRow[]
}
