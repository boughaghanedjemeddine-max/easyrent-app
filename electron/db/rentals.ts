import type { DBInstance } from './database'
import { nextContractNo } from './seed'

export interface RentalRow {
  id: string
  client_id: string
  vehicle_id: string
  // Joined fields (present when queried with JOIN)
  client_name?: string
  vehicle_name?: string
  vehicle_plate?: string
  start_date: string
  end_date: string
  actual_return?: string
  status: 'active' | 'overdue' | 'completed' | 'cancelled'
  daily_rate: number
  total_amount: number
  paid_amount: number
  deposit: number
  late_fee: number
  payment_method: string
  mileage_out?: number
  mileage_in?: number
  fuel_out?: string
  fuel_in?: string
  contract_no?: string
  notes?: string
  created_at?: string
}

export type CreateRentalInput = Omit<RentalRow, 'id' | 'status' | 'paid_amount' | 'late_fee' | 'contract_no' | 'client_name' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>
export type UpdateRentalInput = Partial<Omit<RentalRow, 'client_name' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>> & { id: string }

const RENTAL_SELECT = `
  SELECT r.*,
    c.name  AS client_name,
    (v.brand || ' ' || v.model) AS vehicle_name,
    v.plate AS vehicle_plate
  FROM rentals r
  JOIN clients c  ON r.client_id  = c.id
  JOIN vehicles v ON r.vehicle_id = v.id
`

export function getAllRentals(db: DBInstance): RentalRow[] {
  return db.prepare(`${RENTAL_SELECT} ORDER BY r.start_date DESC`).all() as RentalRow[]
}

export function getRentalById(db: DBInstance, id: string): RentalRow | null {
  return (db.prepare(`${RENTAL_SELECT} WHERE r.id = ?`).get(id) as RentalRow) ?? null
}

export function getRentalsByClient(db: DBInstance, clientId: string): RentalRow[] {
  return db.prepare(`${RENTAL_SELECT} WHERE r.client_id = ? ORDER BY r.start_date DESC`).all(clientId) as RentalRow[]
}

export function checkDoubleBooking(
  db: DBInstance,
  vehicleId: string,
  startDate: string,
  endDate: string,
  excludeId?: string
): boolean {
  const row = db.prepare(`
    SELECT id FROM rentals
    WHERE vehicle_id = ?
      AND status IN ('active','overdue')
      AND start_date < ?
      AND end_date   > ?
      AND id != COALESCE(?, '')
  `).get(vehicleId, endDate, startDate, excludeId ?? null)
  return !!row
}

export function createRental(db: DBInstance, input: CreateRentalInput): RentalRow | { error: string } {
  // Validate client not blacklisted
  const client = db.prepare('SELECT blacklisted FROM clients WHERE id = ?').get(input.client_id) as {blacklisted:number} | undefined
  if (!client) return { error: 'CLIENT_NOT_FOUND' }
  if (client.blacklisted) return { error: 'CLIENT_BLACKLISTED' }

  // Validate vehicle available
  const vehicle = db.prepare('SELECT status FROM vehicles WHERE id = ?').get(input.vehicle_id) as {status:string} | undefined
  if (!vehicle) return { error: 'VEHICLE_NOT_FOUND' }
  if (vehicle.status !== 'available') return { error: 'VEHICLE_NOT_AVAILABLE' }

  // Check double booking
  if (checkDoubleBooking(db, input.vehicle_id, input.start_date, input.end_date)) {
    return { error: 'DOUBLE_BOOKING' }
  }

  const id = crypto.randomUUID()
  const contract_no = nextContractNo(db)
  const days = Math.max(1, Math.ceil(
    (new Date(input.end_date).getTime() - new Date(input.start_date).getTime()) / 86400_000
  ))
  const total_amount = input.daily_rate * days

  db.prepare(`
    INSERT INTO rentals (id,client_id,vehicle_id,start_date,end_date,status,daily_rate,total_amount,paid_amount,deposit,late_fee,payment_method,mileage_out,fuel_out,contract_no,notes)
    VALUES (@id,@client_id,@vehicle_id,@start_date,@end_date,'active',@daily_rate,@total_amount,0,@deposit,0,@payment_method,@mileage_out,@fuel_out,@contract_no,@notes)
  `).run({
    id,
    client_id: input.client_id,
    vehicle_id: input.vehicle_id,
    start_date: input.start_date,
    end_date: input.end_date,
    daily_rate: input.daily_rate,
    total_amount,
    deposit: input.deposit ?? 0,
    payment_method: input.payment_method ?? 'cash',
    mileage_out: input.mileage_out ?? null,
    fuel_out: input.fuel_out ?? 'full',
    contract_no,
    notes: input.notes ?? null,
  })

  // Set vehicle status to rented
  db.prepare(`UPDATE vehicles SET status = 'rented' WHERE id = ?`).run(input.vehicle_id)

  // Increment client rental count
  db.prepare(`UPDATE clients SET total_rentals = total_rentals + 1 WHERE id = ?`).run(input.client_id)

  return getRentalById(db, id)!
}

export function returnVehicle(
  db: DBInstance,
  id: string,
  opts: {
    actual_return: string
    mileage_in: number
    fuel_in: string
    paid_amount: number
    late_fee?: number
    notes?: string
  }
): RentalRow | { error: string } {
  const rental = db.prepare('SELECT * FROM rentals WHERE id = ?').get(id) as RentalRow | undefined
  if (!rental) return { error: 'RENTAL_NOT_FOUND' }

  // Auto-compute late fee if not provided
  const today = new Date(opts.actual_return)
  const expectedEnd = new Date(rental.end_date)
  let lateFee = opts.late_fee ?? 0
  if (!opts.late_fee && today > expectedEnd) {
    const daysLate = Math.ceil((today.getTime() - expectedEnd.getTime()) / 86400_000)
    const settings = db.prepare(`SELECT value FROM settings WHERE key = 'late_fee_per_day'`).get() as {value:string} | undefined
    const feePerDay = parseInt(settings?.value ?? '1500', 10)
    lateFee = daysLate * feePerDay
  }

  db.prepare(`
    UPDATE rentals SET
      status = 'completed',
      actual_return = @actual_return,
      mileage_in = @mileage_in,
      fuel_in = @fuel_in,
      paid_amount = @paid_amount,
      late_fee = @late_fee,
      notes = COALESCE(@notes, notes)
    WHERE id = @id
  `).run({ id, ...opts, late_fee: lateFee })

  // Free the vehicle
  db.prepare(`UPDATE vehicles SET status = 'available', mileage = @mileage_in WHERE id = @vehicle_id`).run({
    mileage_in: opts.mileage_in,
    vehicle_id: rental.vehicle_id,
  })

  return getRentalById(db, id)!
}

export function addPayment(db: DBInstance, rentalId: string, amount: number): RentalRow | { error: string } {
  const rental = db.prepare('SELECT id, total_amount, paid_amount, late_fee FROM rentals WHERE id = ?').get(rentalId) as Pick<RentalRow,'id'|'total_amount'|'paid_amount'|'late_fee'> | undefined
  if (!rental) return { error: 'RENTAL_NOT_FOUND' }
  const newPaid = rental.paid_amount + amount
  db.prepare(`UPDATE rentals SET paid_amount = ? WHERE id = ?`).run(newPaid, rentalId)
  return getRentalById(db, rentalId)!
}

export function updateOverdueStatuses(db: DBInstance): number {
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare(`
    UPDATE rentals SET status = 'overdue'
    WHERE status = 'active' AND end_date < ?
  `).run(today)
  return info.changes
}

export function getRentalKPIs(db: DBInstance): {
  active: number; overdue: number; completedThisMonth: number; revenueThisMonth: number
} {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const active = (db.prepare(`SELECT COUNT(*) as n FROM rentals WHERE status = 'active'`).get() as {n:number}).n
  const overdue = (db.prepare(`SELECT COUNT(*) as n FROM rentals WHERE status = 'overdue'`).get() as {n:number}).n
  const completedThisMonth = (db.prepare(`SELECT COUNT(*) as n FROM rentals WHERE status = 'completed' AND actual_return >= ?`).get(monthStart) as {n:number}).n
  const revenueThisMonth = (db.prepare(`SELECT COALESCE(SUM(paid_amount),0) as total FROM rentals WHERE start_date >= ?`).get(monthStart) as {total:number}).total

  return { active, overdue, completedThisMonth, revenueThisMonth }
}
