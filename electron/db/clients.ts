import type { DBInstance } from './database'

export interface ClientRow {
  id: string
  name: string
  phone: string
  email?: string
  license_no: string
  license_expiry: string
  national_id?: string
  address?: string
  total_rentals: number
  blacklisted: number  // 0 | 1 (SQLite boolean)
  blacklist_reason?: string
  join_date: string
  created_at?: string
}

export type CreateClientInput = Omit<ClientRow, 'id' | 'total_rentals' | 'created_at'>
export type UpdateClientInput = Partial<Omit<ClientRow, 'created_at'>> & { id: string }

export function getAllClients(db: DBInstance): ClientRow[] {
  return db.prepare('SELECT * FROM clients ORDER BY name').all() as ClientRow[]
}

export function getClientById(db: DBInstance, id: string): ClientRow | null {
  return (db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as ClientRow) ?? null
}

export function searchClients(db: DBInstance, query: string): ClientRow[] {
  const like = `%${query}%`
  return db.prepare(`
    SELECT * FROM clients WHERE name LIKE ? OR phone LIKE ? OR license_no LIKE ? ORDER BY name
  `).all(like, like, like) as ClientRow[]
}

export function createClient(db: DBInstance, input: CreateClientInput): ClientRow {
  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO clients (id,name,phone,email,license_no,license_expiry,national_id,address,total_rentals,blacklisted,blacklist_reason,join_date)
    VALUES (@id,@name,@phone,@email,@license_no,@license_expiry,@national_id,@address,0,@blacklisted,@blacklist_reason,@join_date)
  `).run({
    id,
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    license_no: input.license_no,
    license_expiry: input.license_expiry ?? null,
    national_id: input.national_id ?? null,
    address: input.address ?? null,
    blacklisted: input.blacklisted ?? 0,
    blacklist_reason: input.blacklist_reason ?? null,
    join_date: input.join_date ?? new Date().toISOString().slice(0, 10),
  })
  return getClientById(db, id)!
}

export function updateClient(db: DBInstance, input: UpdateClientInput): ClientRow {
  const { id, ...fields } = input
  const setClauses = Object.keys(fields).map(k => `${k} = @${k}`).join(', ')
  db.prepare(`UPDATE clients SET ${setClauses} WHERE id = @id`).run({ ...fields, id })
  return getClientById(db, id)!
}

export function deleteClient(db: DBInstance, id: string): boolean {
  // Block if the client has an active/overdue rental
  const activeRental = db.prepare(`SELECT id FROM rentals WHERE client_id = ? AND status IN ('active','overdue')`).get(id)
  if (activeRental) return false

  // Cascade-delete all records linked to this client in a single transaction
  const cascade = db.transaction(() => {
    db.prepare(`DELETE FROM payments     WHERE rental_id IN (SELECT id FROM rentals WHERE client_id = ?)`).run(id)
    db.prepare(`DELETE FROM rentals      WHERE client_id = ?`).run(id)
    db.prepare(`DELETE FROM reservations WHERE client_id = ?`).run(id)
    db.prepare(`DELETE FROM clients      WHERE id = ?`).run(id)
  })
  cascade()
  return true
}

export function toggleBlacklist(db: DBInstance, id: string, blacklisted: boolean, reason?: string): ClientRow {
  db.prepare('UPDATE clients SET blacklisted = ?, blacklist_reason = ? WHERE id = ?').run(blacklisted ? 1 : 0, reason ?? null, id)
  return getClientById(db, id)!
}

export function getExpiringLicenseClients(db: DBInstance, daysAhead = 30): ClientRow[] {
  const cutoff = new Date(Date.now() + daysAhead * 86400_000).toISOString().slice(0, 10)
  return db.prepare(`
    SELECT * FROM clients WHERE license_expiry <= ? AND blacklisted = 0 ORDER BY license_expiry
  `).all(cutoff) as ClientRow[]
}
