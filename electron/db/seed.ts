import type { DBInstance } from './database'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const bcrypt = require('bcryptjs')

// ─── Generates next contract number e.g. LOC-2026-0001 ──────────────────────
export function nextContractNo(db: DBInstance): string {
  const year = new Date().getFullYear()
  const row = db.prepare('SELECT seq FROM contract_sequence WHERE year = ?').get(year) as {seq:number} | undefined
  if (!row) {
    db.prepare('INSERT INTO contract_sequence (year, seq) VALUES (?, 1)').run(year)
    return `LOC-${year}-0001`
  }
  const next = row.seq + 1
  db.prepare('UPDATE contract_sequence SET seq = ? WHERE year = ?').run(next, year)
  return `LOC-${year}-${String(next).padStart(4, '0')}`
}

// ─── UUID ────────────────────────────────────────────────────────────────────
function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

// ─── Ensure auth credentials exist on FIRST RUN ONLY ───────────────────────
// IMPORTANT: credentials are only written if they do NOT already exist.
// This preserves any password/username the user has set via Settings.
export function ensureAuthCredentials(db: DBInstance) {
  const existingUser = db.prepare(`SELECT value FROM settings WHERE key = 'auth_username'`).get() as {value:string} | undefined
  const existingHash = db.prepare(`SELECT value FROM settings WHERE key = 'auth_password_hash'`).get() as {value:string} | undefined

  // Both username AND valid hash must exist — otherwise reset to defaults
  if (existingUser?.value && existingHash?.value && existingHash.value.startsWith('$2')) {
    // Credentials already set with a valid bcrypt hash — never overwrite user-changed values
    return
  }

  // First-ever launch OR corrupted credentials: write safe defaults
  const adminHash = bcrypt.hashSync('admin123', 10)
  const upsert = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`)
  upsert.run('auth_username', 'admin')
  upsert.run('auth_password_hash', adminHash)
  upsert.run('auth_role', 'admin')
  console.log('[ensureAuthCredentials] credentials initialised (admin / admin123)')
}

// ─── Seed demo data ──────────────────────────────────────────────────────────
export function seedDemoData(db: DBInstance) {
  const existing = (db.prepare('SELECT COUNT(*) as n FROM vehicles').get() as {n:number}).n
  if (existing > 0) return // already seeded

  // --- Vehicles ---
  const vehicles = [
    { id: uuid(), brand: 'Toyota', model: 'Corolla', year: 2023, plate: 'A-1234-B', category: 'Compact', status: 'available', daily_rate: 4500, mileage: 12400, fuel_type: 'Gasoline', insurance_expiry: '2026-06-15', color: 'Blanc', transmission: 'auto' },
    { id: uuid(), brand: 'Hyundai', model: 'Tucson', year: 2024, plate: 'C-5678-D', category: 'SUV', status: 'rented', daily_rate: 7500, mileage: 5200, fuel_type: 'Diesel', insurance_expiry: '2026-09-20', color: 'Gris', transmission: 'auto' },
    { id: uuid(), brand: 'Mercedes', model: 'C-Class', year: 2023, plate: 'E-9012-F', category: 'Luxury', status: 'available', daily_rate: 12000, mileage: 8900, fuel_type: 'Gasoline', insurance_expiry: '2026-03-10', color: 'Noir', transmission: 'auto' },
    { id: uuid(), brand: 'Renault', model: 'Clio', year: 2022, plate: 'G-3456-H', category: 'Economy', status: 'maintenance', daily_rate: 3000, mileage: 34500, fuel_type: 'Gasoline', insurance_expiry: '2026-05-01', color: 'Rouge', transmission: 'manual' },
    { id: uuid(), brand: 'Peugeot', model: '3008', year: 2024, plate: 'I-7890-J', category: 'SUV', status: 'rented', daily_rate: 7000, mileage: 3100, fuel_type: 'Diesel', insurance_expiry: '2027-01-15', color: 'Bleu', transmission: 'auto' },
    { id: uuid(), brand: 'Volkswagen', model: 'Golf', year: 2023, plate: 'K-1122-L', category: 'Compact', status: 'available', daily_rate: 5000, mileage: 15600, fuel_type: 'Gasoline', insurance_expiry: '2026-08-22', color: 'Blanc', transmission: 'manual' },
    { id: uuid(), brand: 'BMW', model: 'X3', year: 2024, plate: 'M-3344-N', category: 'Luxury', status: 'available', daily_rate: 11000, mileage: 2800, fuel_type: 'Diesel', insurance_expiry: '2027-02-28', color: 'Noir', transmission: 'auto' },
    { id: uuid(), brand: 'Dacia', model: 'Logan', year: 2022, plate: 'O-5566-P', category: 'Economy', status: 'rented', daily_rate: 2500, mileage: 45200, fuel_type: 'Gasoline', insurance_expiry: '2026-04-18', color: 'Gris', transmission: 'manual' },
    { id: uuid(), brand: 'Citroën', model: 'Berlingo', year: 2023, plate: 'Q-7788-R', category: 'Van', status: 'available', daily_rate: 5500, mileage: 18300, fuel_type: 'Diesel', insurance_expiry: '2026-11-05', color: 'Blanc', transmission: 'manual' },
    { id: uuid(), brand: 'Kia', model: 'Sportage', year: 2024, plate: 'S-9900-T', category: 'SUV', status: 'available', daily_rate: 6500, mileage: 4700, fuel_type: 'Hybrid', insurance_expiry: '2027-03-12', color: 'Blanc', transmission: 'auto' },
  ]

  const insVehicle = db.prepare(`INSERT INTO vehicles (id,brand,model,year,plate,category,status,daily_rate,mileage,fuel_type,insurance_expiry,color,transmission) VALUES (@id,@brand,@model,@year,@plate,@category,@status,@daily_rate,@mileage,@fuel_type,@insurance_expiry,@color,@transmission)`)
  const vIds: string[] = []
  for (const v of vehicles) { insVehicle.run(v); vIds.push(v.id) }

  // --- Clients ---
  const clients = [
    { id: uuid(), name: 'أحمد بن علي', phone: '+213 555 0101', email: 'ahmed.b@email.com', license_no: 'DL-20180234', license_expiry: '2027-05-15', national_id: '19850101123456789', address: 'وهران', total_rentals: 12, blacklisted: 0, blacklist_reason: null, join_date: '2023-03-15' },
    { id: uuid(), name: 'فاطمة زرهوني', phone: '+213 555 0202', email: 'fatima.z@email.com', license_no: 'DL-20190567', license_expiry: '2026-08-20', national_id: '19900202234567890', address: 'الجزائر', total_rentals: 8, blacklisted: 0, blacklist_reason: null, join_date: '2023-06-22' },
    { id: uuid(), name: 'كريم حاج', phone: '+213 555 0303', email: 'karim.h@email.com', license_no: 'DL-20170891', license_expiry: '2026-04-10', national_id: '19880303345678901', address: 'قسنطينة', total_rentals: 3, blacklisted: 1, blacklist_reason: 'تلف مركبة بدون إبلاغ', join_date: '2024-01-10' },
    { id: uuid(), name: 'سارة مقراني', phone: '+213 555 0404', email: 'sara.m@email.com', license_no: 'DL-20201234', license_expiry: '2028-11-05', national_id: '19950404456789012', address: 'عنابة', total_rentals: 15, blacklisted: 0, blacklist_reason: null, join_date: '2022-11-05' },
    { id: uuid(), name: 'يوسف عمراني', phone: '+213 555 0505', email: 'youcef.a@email.com', license_no: 'DL-20160456', license_expiry: '2027-09-18', national_id: '19920505567890123', address: 'سطيف', total_rentals: 6, blacklisted: 0, blacklist_reason: null, join_date: '2024-04-18' },
    { id: uuid(), name: 'نادية بوزيد', phone: '+213 555 0606', email: 'nadia.b@email.com', license_no: 'DL-20210789', license_expiry: '2026-03-01', national_id: '19980606678901234', address: 'تلمسان', total_rentals: 2, blacklisted: 0, blacklist_reason: null, join_date: '2025-01-07' },
  ]
  const insClient = db.prepare(`INSERT INTO clients (id,name,phone,email,license_no,license_expiry,national_id,address,total_rentals,blacklisted,blacklist_reason,join_date) VALUES (@id,@name,@phone,@email,@license_no,@license_expiry,@national_id,@address,@total_rentals,@blacklisted,@blacklist_reason,@join_date)`)
  for (const c of clients) insClient.run(c)

  const cIds = clients.map(c => c.id)

  // --- Rentals ---
  const today = '2026-02-22'
  const rentals = [
    { id: uuid(), client_id: cIds[0], vehicle_id: vIds[1], start_date: '2026-02-10', end_date: '2026-02-17', actual_return: null, status: 'active',    daily_rate: 7500,  total_amount: 52500, paid_amount: 52500, deposit: 10000, late_fee: 0,    payment_method: 'card',     mileage_out: 5200,  mileage_in: null,  fuel_out: 'full', fuel_in: null,   notes: null, contract_no: 'LOC-2026-0001' },
    { id: uuid(), client_id: cIds[1], vehicle_id: vIds[4], start_date: '2026-02-08', end_date: '2026-02-15', actual_return: null, status: 'overdue',   daily_rate: 7000,  total_amount: 49000, paid_amount: 30000, deposit: 10000, late_fee: 7000, payment_method: 'cash',     mileage_out: 3100,  mileage_in: null,  fuel_out: 'full', fuel_in: null,   notes: null, contract_no: 'LOC-2026-0002' },
    { id: uuid(), client_id: cIds[3], vehicle_id: vIds[7], start_date: '2026-02-01', end_date: '2026-02-10', actual_return: '2026-02-10', status: 'completed', daily_rate: 2500,  total_amount: 22500, paid_amount: 22500, deposit: 5000,  late_fee: 0,    payment_method: 'transfer', mileage_out: 45200, mileage_in: 45720, fuel_out: 'full', fuel_in: 'full', notes: null, contract_no: 'LOC-2026-0003' },
    { id: uuid(), client_id: cIds[4], vehicle_id: vIds[0], start_date: '2026-01-20', end_date: '2026-01-30', actual_return: '2026-01-30', status: 'completed', daily_rate: 4500,  total_amount: 45000, paid_amount: 45000, deposit: 10000, late_fee: 0,    payment_method: 'card',     mileage_out: 12400, mileage_in: 13100, fuel_out: 'full', fuel_in: 'full', notes: null, contract_no: 'LOC-2026-0004' },
    { id: uuid(), client_id: cIds[0], vehicle_id: vIds[2], start_date: '2026-01-15', end_date: '2026-01-22', actual_return: '2026-01-22', status: 'completed', daily_rate: 12000, total_amount: 84000, paid_amount: 84000, deposit: 20000, late_fee: 0,    payment_method: 'card',     mileage_out: 8900,  mileage_in: 9300,  fuel_out: 'full', fuel_in: 'full', notes: null, contract_no: 'LOC-2026-0005' },
    { id: uuid(), client_id: cIds[5], vehicle_id: vIds[5], start_date: '2026-01-05', end_date: '2026-01-12', actual_return: '2026-01-12', status: 'completed', daily_rate: 5000,  total_amount: 35000, paid_amount: 35000, deposit: 8000,  late_fee: 0,    payment_method: 'cash',     mileage_out: 15600, mileage_in: 16050, fuel_out: 'full', fuel_in: 'full', notes: null, contract_no: 'LOC-2026-0006' },
  ]
  const insRental = db.prepare(`INSERT INTO rentals (id,client_id,vehicle_id,start_date,end_date,actual_return,status,daily_rate,total_amount,paid_amount,deposit,late_fee,payment_method,mileage_out,mileage_in,fuel_out,fuel_in,notes,contract_no) VALUES (@id,@client_id,@vehicle_id,@start_date,@end_date,@actual_return,@status,@daily_rate,@total_amount,@paid_amount,@deposit,@late_fee,@payment_method,@mileage_out,@mileage_in,@fuel_out,@fuel_in,@notes,@contract_no)`)
  for (const r of rentals) insRental.run(r)

  // --- Maintenance ---
  const maintenances = [
    { id: uuid(), vehicle_id: vIds[3], type: 'Vidange huile', description: 'Vidange + filtres', date: '2026-02-12', cost: 8500, status: 'in_progress', provider: 'Garage Central' },
    { id: uuid(), vehicle_id: vIds[7], type: 'Plaquettes frein', description: 'Remplacement plaquettes arrière', date: '2026-02-10', cost: 22000, status: 'completed', provider: 'Auto Plus' },
    { id: uuid(), vehicle_id: vIds[0], type: 'Rotation pneus', description: 'Rotation + équilibrage', date: '2026-02-05', cost: 6000, status: 'completed', provider: 'Pneu Service' },
    { id: uuid(), vehicle_id: vIds[1], type: 'Climatisation', description: 'Recharge gaz + nettoyage', date: '2026-02-25', cost: 15000, status: 'scheduled', provider: 'Froid Auto' },
    { id: uuid(), vehicle_id: vIds[4], type: 'Révision complète', description: '60 000 km service', date: '2026-03-01', cost: 34000, status: 'scheduled', provider: 'Peugeot Service' },
  ]
  const insMaintenance = db.prepare(`INSERT INTO maintenance (id,vehicle_id,type,description,date,cost,status,provider) VALUES (@id,@vehicle_id,@type,@description,@date,@cost,@status,@provider)`)
  for (const m of maintenances) insMaintenance.run(m)

  // --- Expenses ---
  const expenses = [
    { id: uuid(), category: 'maintenance', description: 'Renault Clio – Vidange + filtres', amount: 12000, date: '2026-02-05', vehicle_id: vIds[3] },
    { id: uuid(), category: 'fuel', description: 'Carburant flotte – Semaine 1', amount: 25000, date: '2026-02-07', vehicle_id: null },
    { id: uuid(), category: 'insurance', description: 'Toyota Corolla – Assurance annuelle', amount: 45000, date: '2026-02-01', vehicle_id: vIds[0] },
    { id: uuid(), category: 'rent', description: 'Loyer bureau + parking', amount: 80000, date: '2026-02-01', vehicle_id: null },
    { id: uuid(), category: 'salaries', description: 'Salaires personnel – Février', amount: 180000, date: '2026-02-25', vehicle_id: null },
    { id: uuid(), category: 'taxes', description: 'Paiement taxe mensuelle', amount: 35000, date: '2026-02-15', vehicle_id: null },
    { id: uuid(), category: 'misc', description: 'Fournitures bureau + nettoyage', amount: 8000, date: '2026-02-10', vehicle_id: null },
    { id: uuid(), category: 'maintenance', description: 'Dacia Logan – Plaquettes', amount: 15000, date: '2026-02-12', vehicle_id: vIds[7] },
    { id: uuid(), category: 'fuel', description: 'Carburant flotte – Semaine 2', amount: 22000, date: '2026-02-14', vehicle_id: null },
    { id: uuid(), category: 'insurance', description: 'Hyundai Tucson – Renouvellement assurance', amount: 52000, date: '2026-02-18', vehicle_id: vIds[1] },
  ]
  const insExpense = db.prepare(`INSERT INTO expenses (id,category,description,amount,date,vehicle_id) VALUES (@id,@category,@description,@amount,@date,@vehicle_id)`)
  for (const e of expenses) insExpense.run(e)

  // --- Reservations ---
  const reservations = [
    { id: uuid(), client_id: cIds[0], vehicle_id: vIds[2], start_date: '2026-02-24', end_date: '2026-02-28', status: 'confirmed', deposit: 20000 },
    { id: uuid(), client_id: cIds[5], vehicle_id: vIds[9], start_date: '2026-02-20', end_date: '2026-02-24', status: 'pending', deposit: 10000 },
    { id: uuid(), client_id: cIds[3], vehicle_id: vIds[0], start_date: '2026-02-24', end_date: '2026-03-02', status: 'confirmed', deposit: 10000 },
    { id: uuid(), client_id: cIds[4], vehicle_id: vIds[6], start_date: '2026-03-01', end_date: '2026-03-07', status: 'pending', deposit: 15000 },
  ]
  const insRes = db.prepare(`INSERT INTO reservations (id,client_id,vehicle_id,start_date,end_date,status,deposit) VALUES (@id,@client_id,@vehicle_id,@start_date,@end_date,@status,@deposit)`)
  for (const r of reservations) insRes.run(r)

  // --- Default settings ---
  const defaultSettings: Record<string, string> = {
    company_name: 'Auto Location Pro',
    company_address: 'Rue Didouche Mourad, Alger 16000',
    company_phone: '+213 21 XX XX XX',
    currency: 'DZD',
    currency_symbol: 'د.ج',
    language: 'ar',
    late_fee_per_day: '1500',
    backup_folder: '',
    backup_auto: 'false',
    backup_interval_days: '7',
  }
  const insSetting = db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`)
  for (const [k, v] of Object.entries(defaultSettings)) insSetting.run(k, v)

  // --- Seed admin credentials ---
  const adminHash = bcrypt.hashSync('admin123', 10)
  insSetting.run('auth_username', 'admin')
  insSetting.run('auth_password_hash', adminHash)
  insSetting.run('auth_role', 'admin')

  // Update contract sequence
  db.prepare(`INSERT OR REPLACE INTO contract_sequence (year, seq) VALUES (2026, 6)`).run()
}
