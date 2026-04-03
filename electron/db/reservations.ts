import type { DBInstance } from './database'
import { checkDoubleBooking } from './rentals'

export interface ReservationRow {
  id: string
  client_id: string
  vehicle_id: string
  client_name?: string
  vehicle_name?: string
  vehicle_plate?: string
  start_date: string
  end_date: string
  status: 'pending' | 'confirmed' | 'cancelled' | 'converted'
  deposit: number
  notes?: string
  created_at?: string
}

export type CreateReservationInput = Omit<ReservationRow, 'id' | 'status' | 'client_name' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>
export type UpdateReservationInput = Partial<Omit<ReservationRow, 'client_name' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>> & { id: string }

const RES_SELECT = `
  SELECT r.*,
    c.name AS client_name,
    (v.brand || ' ' || v.model) AS vehicle_name,
    v.plate AS vehicle_plate
  FROM reservations r
  JOIN clients c  ON r.client_id  = c.id
  JOIN vehicles v ON r.vehicle_id = v.id
`

export function getAllReservations(db: DBInstance): ReservationRow[] {
  return db.prepare(`${RES_SELECT} ORDER BY r.start_date`).all() as ReservationRow[]
}

export function getReservationById(db: DBInstance, id: string): ReservationRow | null {
  return (db.prepare(`${RES_SELECT} WHERE r.id = ?`).get(id) as ReservationRow) ?? null
}

export function createReservation(db: DBInstance, input: CreateReservationInput): ReservationRow | { error: string } {
  // Check against active/overdue RENTALS
  if (checkDoubleBooking(db, input.vehicle_id, input.start_date, input.end_date)) {
    return { error: 'DOUBLE_BOOKING' }
  }
  // Check against existing pending/confirmed RESERVATIONS
  const conflictRes = db.prepare(`
    SELECT id FROM reservations
    WHERE vehicle_id = ?
      AND status IN ('pending','confirmed')
      AND start_date < ?
      AND end_date   > ?
  `).get(input.vehicle_id, input.end_date, input.start_date)
  if (conflictRes) return { error: 'DOUBLE_BOOKING' }

  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO reservations (id,client_id,vehicle_id,start_date,end_date,status,deposit,notes)
    VALUES (@id,@client_id,@vehicle_id,@start_date,@end_date,'pending',@deposit,@notes)
  `).run({
    id,
    client_id: input.client_id,
    vehicle_id: input.vehicle_id,
    start_date: input.start_date,
    end_date: input.end_date,
    deposit: input.deposit ?? 0,
    notes: input.notes ?? null,
  })
  return getReservationById(db, id)!
}

export function updateReservation(db: DBInstance, input: UpdateReservationInput): ReservationRow {
  const { id, ...fields } = input
  const setClauses = Object.keys(fields).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE reservations SET ${setClauses} WHERE id = @id`).run({ ...fields, id })
  return getReservationById(db, id)!
}

export function cancelReservation(db: DBInstance, id: string): boolean {
  const info = db.prepare(`UPDATE reservations SET status = 'cancelled' WHERE id = ? AND status IN ('pending','confirmed')`).run(id)
  return info.changes > 0
}

/** Returns true if the vehicle is free for the given date range */
export function checkVehicleAvailability(
  db: DBInstance,
  vehicleId: string,
  startDate: string,
  endDate: string,
  excludeReservationId?: string
): { available: boolean; conflict?: 'rental' | 'reservation' } {
  // Check active/overdue rentals
  const rentalConflict = db.prepare(`
    SELECT id FROM rentals
    WHERE vehicle_id = ?
      AND status IN ('active','overdue')
      AND start_date < ?
      AND end_date   > ?
  `).get(vehicleId, endDate, startDate)
  if (rentalConflict) return { available: false, conflict: 'rental' }

  // Check pending/confirmed reservations
  const resConflict = db.prepare(`
    SELECT id FROM reservations
    WHERE vehicle_id = ?
      AND status IN ('pending','confirmed')
      AND start_date < ?
      AND end_date   > ?
      AND id != COALESCE(?, '')
  `).get(vehicleId, endDate, startDate, excludeReservationId ?? null)
  if (resConflict) return { available: false, conflict: 'reservation' }

  return { available: true }
}
