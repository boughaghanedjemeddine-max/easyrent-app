/**
 * EasyRent — Live Demo API
 * ==============================
 * Architecture (same pattern used by Salesforce, HubSpot, etc.):
 *
 *  BASE DATA  (hardcoded constants — NEVER modified)
 *  • Always present, always visible
 *  • Demonstrates all app features with realistic Algerian data
 *
 *  SESSION DELTA  (sessionStorage — wiped on page reload / tab close)
 *  • added:    items created by the demo visitor
 *  • overrides: edits applied to base items (keyed by id)
 *  • deleted:  base item IDs hidden this session
 *
 * Result: every page refresh returns to the original pristine state.
 */

import type {
  VehicleRow, ClientRow, RentalRow, ReservationRow,
  MaintenanceRow, ExpenseRow, OperationalCostRow,
  CostBreakdown, MonthlyCostSummary, DashboardKPIs, AppSettings,
} from '@/electron.d'

// ─── Tiny util helpers ────────────────────────────────────────────────────────

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

function delay<T>(v: T): Promise<T> { return new Promise(r => setTimeout(() => r(v), 35)) }

// ─── Immutable base IDs (stable cross-references) ────────────────────────────

const VID = ['vb-01','vb-02','vb-03','vb-04','vb-05','vb-06','vb-07','vb-08','vb-09','vb-10'] as const
const CID = ['cb-01','cb-02','cb-03','cb-04','cb-05','cb-06'] as const

// ─── BASE DATA (Object.freeze → truly immutable) ──────────────────────────────

const BASE_VEHICLES: readonly VehicleRow[] = Object.freeze([
  { id: VID[0],  brand: 'Toyota',     model: 'Corolla',   year: 2023, plate: 'A-1234-B', category: 'Compact', status: 'available',   daily_rate: 4500,  mileage: 12400, fuel_type: 'Gasoline', insurance_expiry: '2026-06-15', color: 'Blanc',  transmission: 'auto',   created_at: '2023-01-10' },
  { id: VID[1],  brand: 'Hyundai',    model: 'Tucson',    year: 2024, plate: 'C-5678-D', category: 'SUV',     status: 'rented',      daily_rate: 7500,  mileage: 5200,  fuel_type: 'Diesel',   insurance_expiry: '2026-09-20', color: 'Gris',   transmission: 'auto',   created_at: '2024-01-05' },
  { id: VID[2],  brand: 'Mercedes',   model: 'C-Class',   year: 2023, plate: 'E-9012-F', category: 'Luxury',  status: 'available',   daily_rate: 12000, mileage: 8900,  fuel_type: 'Gasoline', insurance_expiry: '2026-03-10', color: 'Noir',   transmission: 'auto',   created_at: '2023-03-20' },
  { id: VID[3],  brand: 'Renault',    model: 'Clio',      year: 2022, plate: 'G-3456-H', category: 'Economy', status: 'maintenance', daily_rate: 3000,  mileage: 34500, fuel_type: 'Gasoline', insurance_expiry: '2026-05-01', color: 'Rouge',  transmission: 'manual', created_at: '2022-06-15' },
  { id: VID[4],  brand: 'Peugeot',    model: '3008',      year: 2024, plate: 'I-7890-J', category: 'SUV',     status: 'rented',      daily_rate: 7000,  mileage: 3100,  fuel_type: 'Diesel',   insurance_expiry: '2027-01-15', color: 'Bleu',   transmission: 'auto',   created_at: '2024-02-10' },
  { id: VID[5],  brand: 'Volkswagen', model: 'Golf',      year: 2023, plate: 'K-1122-L', category: 'Compact', status: 'available',   daily_rate: 5000,  mileage: 15600, fuel_type: 'Gasoline', insurance_expiry: '2026-08-22', color: 'Blanc',  transmission: 'manual', created_at: '2023-04-01' },
  { id: VID[6],  brand: 'BMW',        model: 'X3',        year: 2024, plate: 'M-3344-N', category: 'Luxury',  status: 'available',   daily_rate: 11000, mileage: 2800,  fuel_type: 'Diesel',   insurance_expiry: '2027-02-28', color: 'Noir',   transmission: 'auto',   created_at: '2024-01-20' },
  { id: VID[7],  brand: 'Dacia',      model: 'Logan',     year: 2022, plate: 'O-5566-P', category: 'Economy', status: 'rented',      daily_rate: 2500,  mileage: 45200, fuel_type: 'Gasoline', insurance_expiry: '2026-04-18', color: 'Gris',   transmission: 'manual', created_at: '2022-03-12' },
  { id: VID[8],  brand: 'Citroën',    model: 'Berlingo',  year: 2023, plate: 'Q-7788-R', category: 'Van',     status: 'available',   daily_rate: 5500,  mileage: 18300, fuel_type: 'Diesel',   insurance_expiry: '2026-11-05', color: 'Blanc',  transmission: 'manual', created_at: '2023-07-08' },
  { id: VID[9],  brand: 'Kia',        model: 'Sportage',  year: 2024, plate: 'S-9900-T', category: 'SUV',     status: 'available',   daily_rate: 6500,  mileage: 4700,  fuel_type: 'Hybrid',   insurance_expiry: '2027-03-12', color: 'Blanc',  transmission: 'auto',   created_at: '2024-03-01' },
])

const BASE_CLIENTS: readonly ClientRow[] = Object.freeze([
  { id: CID[0], name: 'أحمد بن علي',   phone: '+213 555 0101', email: 'ahmed.b@email.com',  license_no: 'DL-20180234', license_expiry: '2027-05-15', national_id: '19850101123456789', address: 'وهران',   total_rentals: 12, blacklisted: 0, join_date: '2023-03-15', created_at: '2023-03-15' },
  { id: CID[1], name: 'فاطمة زرهوني',  phone: '+213 555 0202', email: 'fatima.z@email.com', license_no: 'DL-20190567', license_expiry: '2026-08-20', national_id: '19900202234567890', address: 'الجزائر', total_rentals: 8,  blacklisted: 0, join_date: '2023-06-22', created_at: '2023-06-22' },
  { id: CID[2], name: 'كريم حاج',      phone: '+213 555 0303', email: 'karim.h@email.com',  license_no: 'DL-20170891', license_expiry: '2026-04-10', national_id: '19880303345678901', address: 'قسنطينة', total_rentals: 3,  blacklisted: 1, blacklist_reason: 'تلف مركبة بدون إبلاغ', join_date: '2024-01-10', created_at: '2024-01-10' },
  { id: CID[3], name: 'سارة مقراني',   phone: '+213 555 0404', email: 'sara.m@email.com',   license_no: 'DL-20201234', license_expiry: '2028-11-05', national_id: '19950404456789012', address: 'عنابة',   total_rentals: 15, blacklisted: 0, join_date: '2022-11-05', created_at: '2022-11-05' },
  { id: CID[4], name: 'يوسف عمراني',   phone: '+213 555 0505', email: 'youcef.a@email.com', license_no: 'DL-20160456', license_expiry: '2027-09-18', national_id: '19920505567890123', address: 'سطيف',    total_rentals: 6,  blacklisted: 0, join_date: '2024-04-18', created_at: '2024-04-18' },
  { id: CID[5], name: 'نادية بوزيد',   phone: '+213 555 0606', email: 'nadia.b@email.com',  license_no: 'DL-20210789', license_expiry: '2026-03-01', national_id: '19980606678901234', address: 'تلمسان',  total_rentals: 2,  blacklisted: 0, join_date: '2025-01-07', created_at: '2025-01-07' },
])

const BASE_RENTALS: readonly RentalRow[] = Object.freeze([
  { id: 'rb-01', client_id: CID[0], vehicle_id: VID[1], client_name: 'أحمد بن علي',  vehicle_name: 'Hyundai Tucson',   vehicle_plate: 'C-5678-D', start_date: '2026-02-10', end_date: '2026-02-17', status: 'active',    daily_rate: 7500,  total_amount: 52500, paid_amount: 52500, deposit: 10000, late_fee: 0,    payment_method: 'card',     mileage_out: 5200,  contract_no: 'LOC-2026-0001', created_at: '2026-02-10' },
  { id: 'rb-02', client_id: CID[1], vehicle_id: VID[4], client_name: 'فاطمة زرهوني', vehicle_name: 'Peugeot 3008',     vehicle_plate: 'I-7890-J', start_date: '2026-02-08', end_date: '2026-02-15', status: 'overdue',   daily_rate: 7000,  total_amount: 49000, paid_amount: 30000, deposit: 10000, late_fee: 7000, payment_method: 'cash',     mileage_out: 3100,  contract_no: 'LOC-2026-0002', created_at: '2026-02-08' },
  { id: 'rb-03', client_id: CID[3], vehicle_id: VID[7], client_name: 'سارة مقراني',  vehicle_name: 'Dacia Logan',      vehicle_plate: 'O-5566-P', start_date: '2026-02-01', end_date: '2026-02-10', actual_return: '2026-02-10', status: 'completed', daily_rate: 2500,  total_amount: 22500, paid_amount: 22500, deposit: 5000,  late_fee: 0, payment_method: 'transfer', mileage_out: 45200, mileage_in: 45720, fuel_out: 'full', fuel_in: 'full', contract_no: 'LOC-2026-0003', created_at: '2026-02-01' },
  { id: 'rb-04', client_id: CID[4], vehicle_id: VID[0], client_name: 'يوسف عمراني',  vehicle_name: 'Toyota Corolla',   vehicle_plate: 'A-1234-B', start_date: '2026-01-20', end_date: '2026-01-30', actual_return: '2026-01-30', status: 'completed', daily_rate: 4500,  total_amount: 45000, paid_amount: 45000, deposit: 10000, late_fee: 0, payment_method: 'card',     mileage_out: 12400, mileage_in: 13100, fuel_out: 'full', fuel_in: 'full', contract_no: 'LOC-2026-0004', created_at: '2026-01-20' },
  { id: 'rb-05', client_id: CID[0], vehicle_id: VID[2], client_name: 'أحمد بن علي',  vehicle_name: 'Mercedes C-Class', vehicle_plate: 'E-9012-F', start_date: '2026-01-15', end_date: '2026-01-22', actual_return: '2026-01-22', status: 'completed', daily_rate: 12000, total_amount: 84000, paid_amount: 84000, deposit: 20000, late_fee: 0, payment_method: 'card',     mileage_out: 8900,  mileage_in: 9300,  fuel_out: 'full', fuel_in: 'full', contract_no: 'LOC-2026-0005', created_at: '2026-01-15' },
  { id: 'rb-06', client_id: CID[5], vehicle_id: VID[5], client_name: 'نادية بوزيد',  vehicle_name: 'Volkswagen Golf',  vehicle_plate: 'K-1122-L', start_date: '2026-01-05', end_date: '2026-01-12', actual_return: '2026-01-12', status: 'completed', daily_rate: 5000,  total_amount: 35000, paid_amount: 35000, deposit: 8000,  late_fee: 0, payment_method: 'cash',     mileage_out: 15600, mileage_in: 16050, fuel_out: 'full', fuel_in: 'full', contract_no: 'LOC-2026-0006', created_at: '2026-01-05' },
])

const BASE_RESERVATIONS: readonly ReservationRow[] = Object.freeze([
  { id: 'resb-01', client_id: CID[0], vehicle_id: VID[2], client_name: 'أحمد بن علي',  vehicle_name: 'Mercedes C-Class', vehicle_plate: 'E-9012-F', start_date: '2026-02-24', end_date: '2026-02-28', status: 'confirmed', deposit: 20000, created_at: '2026-02-20' },
  { id: 'resb-02', client_id: CID[5], vehicle_id: VID[9], client_name: 'نادية بوزيد',  vehicle_name: 'Kia Sportage',     vehicle_plate: 'S-9900-T', start_date: '2026-02-20', end_date: '2026-02-24', status: 'pending',   deposit: 10000, created_at: '2026-02-18' },
  { id: 'resb-03', client_id: CID[3], vehicle_id: VID[0], client_name: 'سارة مقراني',  vehicle_name: 'Toyota Corolla',   vehicle_plate: 'A-1234-B', start_date: '2026-02-24', end_date: '2026-03-02', status: 'confirmed', deposit: 10000, created_at: '2026-02-22' },
  { id: 'resb-04', client_id: CID[4], vehicle_id: VID[6], client_name: 'يوسف عمراني',  vehicle_name: 'BMW X3',           vehicle_plate: 'M-3344-N', start_date: '2026-03-01', end_date: '2026-03-07', status: 'pending',   deposit: 15000, created_at: '2026-02-25' },
])

const BASE_MAINTENANCE: readonly MaintenanceRow[] = Object.freeze([
  { id: 'mb-01', vehicle_id: VID[3], vehicle_name: 'Renault Clio',   vehicle_plate: 'G-3456-H', type: 'Vidange huile',    description: 'Vidange + filtres',              date: '2026-02-12', cost: 8500,  status: 'in_progress', provider: 'Garage Central',  created_at: '2026-02-12' },
  { id: 'mb-02', vehicle_id: VID[7], vehicle_name: 'Dacia Logan',    vehicle_plate: 'O-5566-P', type: 'Plaquettes frein', description: 'Remplacement plaquettes arrière', date: '2026-02-10', cost: 22000, status: 'completed',   provider: 'Auto Plus',       created_at: '2026-02-10' },
  { id: 'mb-03', vehicle_id: VID[0], vehicle_name: 'Toyota Corolla', vehicle_plate: 'A-1234-B', type: 'Rotation pneus',   description: 'Rotation + équilibrage',         date: '2026-02-05', cost: 6000,  status: 'completed',   provider: 'Pneu Service',    created_at: '2026-02-05' },
  { id: 'mb-04', vehicle_id: VID[1], vehicle_name: 'Hyundai Tucson', vehicle_plate: 'C-5678-D', type: 'Climatisation',    description: 'Recharge gaz + nettoyage',       date: '2026-02-25', cost: 15000, status: 'scheduled',   provider: 'Froid Auto',      created_at: '2026-02-20' },
  { id: 'mb-05', vehicle_id: VID[4], vehicle_name: 'Peugeot 3008',  vehicle_plate: 'I-7890-J', type: 'Révision complète', description: '60 000 km service',             date: '2026-03-01', cost: 34000, status: 'scheduled',   provider: 'Peugeot Service', created_at: '2026-02-25' },
])

const BASE_EXPENSES: readonly ExpenseRow[] = Object.freeze([
  { id: 'eb-01', category: 'maintenance', description: 'Renault Clio – Vidange + filtres',          amount: 12000,  date: '2026-02-05', vehicle_id: VID[3], vehicle_name: 'Renault Clio',   created_at: '2026-02-05' },
  { id: 'eb-02', category: 'fuel',        description: 'Carburant flotte – Semaine 1',              amount: 25000,  date: '2026-02-07', created_at: '2026-02-07' },
  { id: 'eb-03', category: 'insurance',   description: 'Toyota Corolla – Assurance annuelle',       amount: 45000,  date: '2026-02-01', vehicle_id: VID[0], vehicle_name: 'Toyota Corolla', created_at: '2026-02-01' },
  { id: 'eb-04', category: 'rent',        description: 'Loyer bureau + parking',                    amount: 80000,  date: '2026-02-01', created_at: '2026-02-01' },
  { id: 'eb-05', category: 'salaries',    description: 'Salaires personnel – Février',              amount: 180000, date: '2026-02-25', created_at: '2026-02-25' },
  { id: 'eb-06', category: 'taxes',       description: 'Paiement taxe mensuelle',                   amount: 35000,  date: '2026-02-15', created_at: '2026-02-15' },
  { id: 'eb-07', category: 'misc',        description: 'Fournitures bureau + nettoyage',            amount: 8000,   date: '2026-02-10', created_at: '2026-02-10' },
  { id: 'eb-08', category: 'maintenance', description: 'Dacia Logan – Plaquettes',                  amount: 15000,  date: '2026-02-12', vehicle_id: VID[7], vehicle_name: 'Dacia Logan',    created_at: '2026-02-12' },
  { id: 'eb-09', category: 'fuel',        description: 'Carburant flotte – Semaine 2',              amount: 22000,  date: '2026-02-14', created_at: '2026-02-14' },
  { id: 'eb-10', category: 'insurance',   description: 'Hyundai Tucson – Renouvellement assurance', amount: 52000,  date: '2026-02-18', vehicle_id: VID[1], vehicle_name: 'Hyundai Tucson', created_at: '2026-02-18' },
])

// ─── Session Delta Engine ──────────────────────────────────────────────────────
// sessionStorage is automatically cleared when the tab is closed or the page is reloaded.

const SK = 'ffpro_delta_'

interface Delta<T> {
  added:     T[]
  overrides: Record<string, Partial<T>>   // id → partial override for base items
  deleted:   string[]                     // base item ids hidden this session
}

function getDelta<T>(key: string): Delta<T> {
  try {
    const raw = sessionStorage.getItem(SK + key)
    if (raw) return JSON.parse(raw) as Delta<T>
  } catch { /* sessionStorage unavailable */ }
  return { added: [], overrides: {}, deleted: [] }
}

function saveDelta<T>(key: string, delta: Delta<T>) {
  try { sessionStorage.setItem(SK + key, JSON.stringify(delta)) } catch { /* quota */ }
}

function resolveAll<T extends { id: string }>(key: string, base: readonly T[]): T[] {
  const delta   = getDelta<T>(key)
  const deleted = new Set(delta.deleted)
  return [
    ...base
      .filter(item => !deleted.has(item.id))
      .map(item => delta.overrides[item.id] ? { ...item, ...delta.overrides[item.id] } : item),
    ...delta.added,
  ]
}

function insertItem<T extends { id: string }>(key: string, item: T): T {
  const delta = getDelta<T>(key)
  delta.added.push(item)
  saveDelta(key, delta)
  return item
}

function patchItem<T extends { id: string }>(key: string, input: Partial<T> & { id: string }, base: readonly T[]): T {
  const delta   = getDelta<T>(key)
  const isBase  = base.some(b => b.id === input.id)
  if (isBase) {
    delta.overrides[input.id] = { ...(delta.overrides[input.id] ?? {}), ...input } as Partial<T>
    saveDelta(key, delta)
    const baseItem = base.find(b => b.id === input.id)!
    return { ...baseItem, ...delta.overrides[input.id] }
  }
  const idx = delta.added.findIndex(a => a.id === input.id)
  if (idx >= 0) {
    delta.added[idx] = { ...delta.added[idx], ...input }
    saveDelta(key, delta)
    return delta.added[idx]
  }
  return input as T
}

function removeItem<T extends { id: string }>(key: string, id: string, base: readonly T[]) {
  const delta = getDelta<T>(key)
  if (base.some(b => b.id === id)) {
    if (!delta.deleted.includes(id)) delta.deleted.push(id)
  } else {
    delta.added = delta.added.filter(a => a.id !== id)
  }
  saveDelta(key, delta)
}

// ─── Expose session change stats (used by DemoBanner) ─────────────────────────

export function getSessionStats(): { added: number; modified: number; deleted: number } {
  let added = 0, modified = 0, deleted = 0
  for (const key of ['vehicles','clients','rentals','reservations','maintenance','expenses']) {
    const d = getDelta<{ id: string }>(key)
    added    += d.added.length
    modified += Object.keys(d.overrides).length
    deleted  += d.deleted.length
  }
  return { added, modified, deleted }
}

// ─── Enrich helpers ───────────────────────────────────────────────────────────

function vName(v: VehicleRow) { return `${v.brand} ${v.model}` }

function enrichRental(r: RentalRow): RentalRow {
  const v = resolveAll('vehicles', BASE_VEHICLES).find(x => x.id === r.vehicle_id)
  const c = resolveAll('clients',  BASE_CLIENTS).find(x => x.id === r.client_id)
  return { ...r, client_name: c?.name ?? r.client_name, vehicle_name: v ? vName(v) : r.vehicle_name, vehicle_plate: v?.plate ?? r.vehicle_plate }
}

function enrichReservation(r: ReservationRow): ReservationRow {
  const v = resolveAll('vehicles', BASE_VEHICLES).find(x => x.id === r.vehicle_id)
  const c = resolveAll('clients',  BASE_CLIENTS).find(x => x.id === r.client_id)
  return { ...r, client_name: c?.name ?? r.client_name, vehicle_name: v ? vName(v) : r.vehicle_name, vehicle_plate: v?.plate ?? r.vehicle_plate }
}

function enrichMaintenance(m: MaintenanceRow): MaintenanceRow {
  const v = resolveAll('vehicles', BASE_VEHICLES).find(x => x.id === m.vehicle_id)
  return { ...m, vehicle_name: v ? vName(v) : m.vehicle_name, vehicle_plate: v?.plate ?? m.vehicle_plate }
}

// ─── Settings (session-scoped override) ───────────────────────────────────────

const BASE_SETTINGS: AppSettings = {
  company_name:         'EasyRent',
  company_address:      'Rue Didouche Mourad, Alger 16000',
  company_phone:        '+213 21 XX XX XX',
  currency:             'DZD',
  currency_symbol:      'د.ج',
  language:             'ar',
  late_fee_per_day:     '1500',
  backup_folder:        '',
  backup_auto:          'false',
  backup_interval_days: '7',
  auth_username:        'admin',
  auth_role:            'admin',
}

function getSettings(): AppSettings {
  try {
    const raw = sessionStorage.getItem(SK + 'settings')
    if (raw) return { ...BASE_SETTINGS, ...JSON.parse(raw) }
  } catch { /* */ }
  return { ...BASE_SETTINGS }
}

// ─── Contract sequence (session-scoped) ───────────────────────────────────────

function nextContractNo(): string {
  const key = SK + 'contract_seq'
  const seq = parseInt(sessionStorage.getItem(key) ?? '6', 10) + 1
  sessionStorage.setItem(key, String(seq))
  return `LOC-2026-${String(seq).padStart(4, '0')}`
}

// ─── Live KPI computation ──────────────────────────────────────────────────────

function computeDashboard(): DashboardKPIs {
  const vehicles    = resolveAll('vehicles',    BASE_VEHICLES)
  const clients     = resolveAll('clients',     BASE_CLIENTS)
  const rentals     = resolveAll('rentals',     BASE_RENTALS)
  const maintenance = resolveAll('maintenance', BASE_MAINTENANCE)

  const totalVehicles     = vehicles.length
  const availableVehicles = vehicles.filter(v => v.status === 'available').length
  const activeRentals     = rentals.filter(r => r.status === 'active').length
  const overdueRentals    = rentals.filter(r => r.status === 'overdue').length
  const totalClients      = clients.length

  const thisMonth            = new Date().toISOString().slice(0, 7)
  const lastMonth            = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().slice(0, 7)
  const newClientsThisMonth  = clients.filter(c => c.join_date?.startsWith(thisMonth)).length
  const revenueThisMonth     = rentals.filter(r => r.start_date.startsWith('2026-02')).reduce((s, r) => s + r.total_amount, 0)
  const revenueLastMonth     = rentals.filter(r => r.start_date.startsWith('2026-01')).reduce((s, r) => s + r.total_amount, 0)
  const fleetUtilizationPct  = totalVehicles > 0 ? Math.round(((totalVehicles - availableVehicles) / totalVehicles) * 100) : 0
  const pendingPayments      = rentals.filter(r => r.status === 'active' || r.status === 'overdue').reduce((s, r) => s + Math.max(0, r.total_amount - r.paid_amount), 0)
  const maintenanceScheduled = maintenance.filter(m => m.status === 'scheduled').length
  const inThirty             = new Date(); inThirty.setDate(inThirty.getDate() + 30)
  const expiringLicenses     = clients.filter(c => c.license_expiry && new Date(c.license_expiry) <= inThirty).length
  const expiringInsurance    = vehicles.filter(v => new Date(v.insurance_expiry) <= inThirty).length

  void thisMonth; void lastMonth // suppress unused-var warnings (used for context clarity)

  return { totalVehicles, availableVehicles, activeRentals, overdueRentals, totalClients, newClientsThisMonth, revenueThisMonth, revenueLastMonth, fleetUtilizationPct, pendingPayments, maintenanceScheduled, expiringLicenses, expiringInsurance }
}

// ─── Build the mock ElectronAPI ───────────────────────────────────────────────

export function createDemoAPI(): typeof window.electronAPI {
  const noop = () => {}

  return {
    getAppVersion: () => delay('1.0.0-demo'),
    getPlatform:   () => delay('web'),

    minimizeWindow: noop,
    maximizeWindow: noop,
    closeWindow:    noop,

    downloadUpdate: noop,
    installUpdate:  noop,

    onUpdateChecking:         () => noop,
    onUpdateAvailable:        () => noop,
    onUpdateNotAvailable:     () => noop,
    onUpdateError:            () => noop,
    onUpdateDownloadProgress: () => noop,
    onUpdateDownloaded:       () => noop,
    onMainProcessMessage:     () => noop,
    removeAllListeners:       () => noop,

    // ─── Auth ──────────────────────────────────────────────────────────
    auth: {
      login: async (username: string, password: string) => {
        if (username === 'admin' && password === 'admin123') {
          return { success: true, role: 'admin' as const }
        }
        return { success: false, error: 'INVALID_CREDENTIALS' }
      },
      changePassword: async () => ({ success: true }),
    },

    // ─── Settings ──────────────────────────────────────────────────────
    settings: {
      get: async () => delay(getSettings()),
      update: async (s: Partial<AppSettings>) => {
        const updated = { ...getSettings(), ...s }
        try { sessionStorage.setItem(SK + 'settings', JSON.stringify(updated)) } catch { /* */ }
        return delay({ success: true })
      },
    },

    // ─── Vehicles ──────────────────────────────────────────────────────
    vehicles: {
      getAll: async () => delay(resolveAll('vehicles', BASE_VEHICLES)),
      getById: async (id: string) => delay(resolveAll('vehicles', BASE_VEHICLES).find(v => v.id === id) ?? null),
      create: async (input: any) => {
        const v: VehicleRow = { id: uuid(), created_at: new Date().toISOString(), ...input }
        return delay(insertItem('vehicles', v))
      },
      update: async (input: any) => delay(patchItem('vehicles', input, BASE_VEHICLES)),
      delete: async (id: string) => { removeItem('vehicles', id, BASE_VEHICLES); return delay(true) },
      utilization: async () => {
        const v = resolveAll('vehicles', BASE_VEHICLES)
        return delay({ total: v.length, available: v.filter(x => x.status === 'available').length, rented: v.filter(x => x.status === 'rented').length, maintenance: v.filter(x => x.status === 'maintenance').length })
      },
      expiringInsurance: async (days = 30) => {
        const lim = new Date(); lim.setDate(lim.getDate() + days)
        return delay(resolveAll('vehicles', BASE_VEHICLES).filter(v => new Date(v.insurance_expiry) <= lim))
      },
    },

    // ─── Clients ───────────────────────────────────────────────────────
    clients: {
      getAll: async () => delay(resolveAll('clients', BASE_CLIENTS)),
      getById: async (id: string) => delay(resolveAll('clients', BASE_CLIENTS).find(c => c.id === id) ?? null),
      search: async (q: string) => delay(resolveAll('clients', BASE_CLIENTS).filter(c => c.name.includes(q) || c.phone.includes(q))),
      create: async (input: any) => {
        const c: ClientRow = { id: uuid(), total_rentals: 0, created_at: new Date().toISOString(), ...input }
        return delay(insertItem('clients', c))
      },
      update: async (input: any) => delay(patchItem('clients', input, BASE_CLIENTS)),
      delete: async (id: string) => { removeItem('clients', id, BASE_CLIENTS); return delay(true) },
      toggleBlacklist: async (id: string, blacklisted: boolean, reason?: string) => {
        return delay(patchItem('clients', { id, blacklisted: blacklisted ? 1 : 0, blacklist_reason: reason }, BASE_CLIENTS))
      },
      expiringLicenses: async (days = 30) => {
        const lim = new Date(); lim.setDate(lim.getDate() + days)
        return delay(resolveAll('clients', BASE_CLIENTS).filter(c => c.license_expiry && new Date(c.license_expiry) <= lim))
      },
    },

    // ─── Rentals ───────────────────────────────────────────────────────
    rentals: {
      getAll: async () => delay(resolveAll('rentals', BASE_RENTALS).map(enrichRental)),
      getById: async (id: string) => {
        const r = resolveAll('rentals', BASE_RENTALS).find(x => x.id === id)
        return delay(r ? enrichRental(r) : null)
      },
      getByClient: async (clientId: string) => delay(resolveAll('rentals', BASE_RENTALS).filter(r => r.client_id === clientId).map(enrichRental)),
      create: async (input: any) => {
        const r: RentalRow = { id: uuid(), contract_no: nextContractNo(), created_at: new Date().toISOString(), ...input }
        return delay(enrichRental(insertItem('rentals', r)))
      },
      returnVehicle: async (id: string, opts: any) => {
        const r = patchItem('rentals', { id, status: 'completed' as const, ...opts }, BASE_RENTALS)
        patchItem('vehicles', { id: r.vehicle_id, status: 'available' as const }, BASE_VEHICLES)
        return delay(enrichRental(r))
      },
      addPayment: async (rentalId: string, amount: number) => {
        const cur = resolveAll('rentals', BASE_RENTALS).find(x => x.id === rentalId)!
        const r = patchItem('rentals', { id: rentalId, paid_amount: (cur.paid_amount ?? 0) + amount }, BASE_RENTALS)
        return delay(enrichRental(r))
      },
      updateOverdue: async () => {
        const today = new Date().toISOString().split('T')[0]
        let count = 0
        for (const r of resolveAll('rentals', BASE_RENTALS)) {
          if (r.status === 'active' && r.end_date < today) {
            patchItem('rentals', { id: r.id, status: 'overdue' as const }, BASE_RENTALS)
            count++
          }
        }
        return delay(count)
      },
      kpis: async () => {
        const all = resolveAll('rentals', BASE_RENTALS)
        return delay({
          active:             all.filter(r => r.status === 'active').length,
          overdue:            all.filter(r => r.status === 'overdue').length,
          completedThisMonth: all.filter(r => r.status === 'completed' && r.actual_return?.startsWith('2026-02')).length,
          revenueThisMonth:   all.filter(r => r.start_date.startsWith('2026-02')).reduce((s, r) => s + r.total_amount, 0),
        })
      },
    },

    // ─── Reservations ──────────────────────────────────────────────────
    reservations: {
      getAll: async () => delay(resolveAll('reservations', BASE_RESERVATIONS).map(enrichReservation)),
      getById: async (id: string) => {
        const r = resolveAll('reservations', BASE_RESERVATIONS).find(x => x.id === id)
        return delay(r ? enrichReservation(r) : null)
      },
      create: async (input: any) => {
        const r: ReservationRow = { id: uuid(), created_at: new Date().toISOString(), ...input }
        return delay(enrichReservation(insertItem('reservations', r)))
      },
      update: async (input: any) => delay(enrichReservation(patchItem('reservations', input, BASE_RESERVATIONS))),
      cancel: async (id: string) => {
        patchItem('reservations', { id, status: 'cancelled' as const }, BASE_RESERVATIONS)
        return delay(true)
      },
      checkAvailability: async () => delay({ available: true }),
    },

    // ─── Maintenance ───────────────────────────────────────────────────
    maintenance: {
      getAll: async () => delay(resolveAll('maintenance', BASE_MAINTENANCE).map(enrichMaintenance)),
      getById: async (id: string) => {
        const m = resolveAll('maintenance', BASE_MAINTENANCE).find(x => x.id === id)
        return delay(m ? enrichMaintenance(m) : null)
      },
      create: async (input: any) => {
        const m: MaintenanceRow = { id: uuid(), created_at: new Date().toISOString(), ...input }
        return delay(enrichMaintenance(insertItem('maintenance', m)))
      },
      update: async (input: any) => delay(enrichMaintenance(patchItem('maintenance', input, BASE_MAINTENANCE))),
      delete: async (id: string) => { removeItem('maintenance', id, BASE_MAINTENANCE); return delay(true) },
      costByVehicle: async () => {
        const map = new Map<string, number>()
        for (const m of resolveAll('maintenance', BASE_MAINTENANCE)) {
          const v = resolveAll('vehicles', BASE_VEHICLES).find(x => x.id === m.vehicle_id)
          const name = v ? vName(v) : 'غير معروف'
          map.set(name, (map.get(name) ?? 0) + m.cost)
        }
        return delay(Array.from(map, ([vehicle_name, total_cost]) => ({ vehicle_name, total_cost })))
      },
    },

    // ─── Expenses ──────────────────────────────────────────────────────
    expenses: {
      getAll: async () => delay(resolveAll('expenses', BASE_EXPENSES)),
      getById: async (id: string) => delay(resolveAll('expenses', BASE_EXPENSES).find(x => x.id === id) ?? null),
      getByRange: async (from: string, to: string) => delay(resolveAll('expenses', BASE_EXPENSES).filter(e => e.date >= from && e.date <= to)),
      create: async (input: any) => {
        const e: ExpenseRow = { id: uuid(), created_at: new Date().toISOString(), ...input }
        return delay(insertItem('expenses', e))
      },
      update: async (input: any) => delay(patchItem('expenses', input, BASE_EXPENSES)),
      delete: async (id: string) => { removeItem('expenses', id, BASE_EXPENSES); return delay(true) },
      monthlyPL: async () => delay([
        { month: '2025-09', revenue: 420000, expenses: 210000, maintenance: 100000, profit: 110000 },
        { month: '2025-10', revenue: 530000, expenses: 240000, maintenance: 100000, profit: 190000 },
        { month: '2025-11', revenue: 480000, expenses: 260000, maintenance: 100000, profit: 120000 },
        { month: '2025-12', revenue: 620000, expenses: 280000, maintenance: 100000, profit: 240000 },
        { month: '2026-01', revenue: 560000, expenses: 250000, maintenance: 100000, profit: 210000 },
        { month: '2026-02', revenue: 390000, expenses: 374000, maintenance: 100000, profit: -84000 },
      ]),
    },

    // ─── Operational Costs ─────────────────────────────────────────────
    opcosts: {
      getAll: async () => {
        const mCosts: OperationalCostRow[] = resolveAll('maintenance', BASE_MAINTENANCE).map(m => {
          const v = resolveAll('vehicles', BASE_VEHICLES).find(x => x.id === m.vehicle_id)
          return { id: m.id, cost_type: 'maintenance', category: m.type, description: m.description, amount: m.cost, date: m.date, vehicle_id: m.vehicle_id, vehicle_name: v ? vName(v) : m.vehicle_name, vendor: m.provider, status: m.status, created_at: m.created_at }
        })
        const eCosts: OperationalCostRow[] = resolveAll('expenses', BASE_EXPENSES).map(e => ({
          id: e.id, cost_type: 'expense', category: e.category, description: e.description, amount: e.amount, date: e.date, vehicle_id: e.vehicle_id, vehicle_name: e.vehicle_name, created_at: e.created_at,
        }))
        return delay([...mCosts, ...eCosts])
      },
      getByRange: async (from: string, to: string) => {
        const all = await window.electronAPI!.opcosts.getAll()
        return all.filter(c => c.date >= from && c.date <= to)
      },
      getCategoryBreakdown: async (): Promise<CostBreakdown[]> => {
        const map = new Map<string, CostBreakdown>()
        for (const m of resolveAll('maintenance', BASE_MAINTENANCE)) {
          const k = `m:${m.type}`
          const cur = map.get(k) ?? { category: m.type, cost_type: 'maintenance', total: 0, count: 0 }
          map.set(k, { ...cur, total: cur.total + m.cost, count: cur.count + 1 })
        }
        for (const e of resolveAll('expenses', BASE_EXPENSES)) {
          const k = `e:${e.category}`
          const cur = map.get(k) ?? { category: e.category, cost_type: 'expense', total: 0, count: 0 }
          map.set(k, { ...cur, total: cur.total + e.amount, count: cur.count + 1 })
        }
        return delay(Array.from(map.values()))
      },
      getMonthly: async (months = 12): Promise<MonthlyCostSummary[]> => {
        const result: MonthlyCostSummary[] = []
        const now = new Date()
        for (let i = months - 1; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const m = d.toISOString().slice(0, 7)
          const mt = resolveAll('maintenance', BASE_MAINTENANCE).filter(x => x.date.startsWith(m)).reduce((s, x) => s + x.cost, 0)
          const et = resolveAll('expenses', BASE_EXPENSES).filter(x => x.date.startsWith(m)).reduce((s, x) => s + x.amount, 0)
          result.push({ month: m, maintenance_total: mt, expense_total: et, total: mt + et })
        }
        return delay(result)
      },
      create: async (input: any) => {
        if (input.cost_type === 'maintenance') {
          const m: MaintenanceRow = { id: uuid(), vehicle_id: input.vehicle_id, type: input.category, description: input.description, date: input.date, cost: input.amount, status: input.status ?? 'completed', provider: input.vendor, created_at: new Date().toISOString() }
          insertItem('maintenance', m)
          return delay({ id: m.id, cost_type: 'maintenance', category: m.type, description: m.description, amount: m.cost, date: m.date, vehicle_id: m.vehicle_id, created_at: m.created_at } as OperationalCostRow)
        } else {
          const e: ExpenseRow = { id: uuid(), category: input.category, description: input.description, amount: input.amount, date: input.date, vehicle_id: input.vehicle_id, created_at: new Date().toISOString() }
          insertItem('expenses', e)
          return delay({ id: e.id, cost_type: 'expense', category: e.category, description: e.description, amount: e.amount, date: e.date, vehicle_id: e.vehicle_id, created_at: e.created_at } as OperationalCostRow)
        }
      },
      update: async (input: any) => delay(input as OperationalCostRow),
      delete: async (id: string, costType: string) => {
        if (costType === 'maintenance') removeItem('maintenance', id, BASE_MAINTENANCE)
        else removeItem('expenses', id, BASE_EXPENSES)
        return delay(true)
      },
    },

    // ─── Analytics (computed from live session state) ──────────────────
    analytics: {
      dashboard: async (): Promise<DashboardKPIs> => delay(computeDashboard()),
      revenueByMonth: async () => delay([
        { month: '2025-09', revenue: 420000, expenses: 310000, profit: 110000 },
        { month: '2025-10', revenue: 530000, expenses: 340000, profit: 190000 },
        { month: '2025-11', revenue: 480000, expenses: 360000, profit: 120000 },
        { month: '2025-12', revenue: 620000, expenses: 380000, profit: 240000 },
        { month: '2026-01', revenue: 560000, expenses: 350000, profit: 210000 },
        { month: '2026-02', revenue: 288000, expenses: 474000, profit: -186000 },
      ]),
      revenueByCategory: async () => delay([
        { category: 'Economy', revenue: 57500,  count: 10 },
        { category: 'Compact', revenue: 87500,  count: 14 },
        { category: 'SUV',     revenue: 101500, count: 11 },
        { category: 'Luxury',  revenue: 84000,  count: 5  },
        { category: 'Van',     revenue: 27500,  count: 4  },
      ]),
      paymentSplit: async () => delay([
        { method: 'cash',     amount: 119000, count: 12 },
        { method: 'card',     amount: 181500, count: 15 },
        { method: 'transfer', amount: 57500,  count: 6  },
      ]),
      vehicleUtil: async () => delay(
        resolveAll('vehicles', BASE_VEHICLES).map(v => ({
          vehicle:         vName(v),
          days_rented:     Math.floor(v.mileage / 500),
          days_available:  30 - Math.floor(v.mileage / 500),
          utilization_pct: Math.min(95, Math.round(v.mileage / 600)),
        }))
      ),
      topClients: async (limit = 5) => delay(
        resolveAll('clients', BASE_CLIENTS)
          .filter(c => !c.blacklisted)
          .sort((a, b) => b.total_rentals - a.total_rentals)
          .slice(0, limit)
          .map(c => ({ client_name: c.name, total_spent: c.total_rentals * 35000, rental_count: c.total_rentals }))
      ),
      alerts: async () => {
        const alerts: { type: string; message: string; severity: 'critical' | 'warning' | 'info'; ref_id?: string }[] = []
        const inThirty = new Date(); inThirty.setDate(inThirty.getDate() + 30)
        for (const r of resolveAll('rentals', BASE_RENTALS).filter(x => x.status === 'overdue'))
          alerts.push({ type: 'overdue_rental', message: `تأجير متأخر: ${r.client_name} — ${r.vehicle_name}`, severity: 'critical', ref_id: r.id })
        for (const v of resolveAll('vehicles', BASE_VEHICLES))
          if (new Date(v.insurance_expiry) <= inThirty)
            alerts.push({ type: 'insurance_expiry', message: `تأمين ينتهي قريباً: ${vName(v)}`, severity: 'warning', ref_id: v.id })
        for (const c of resolveAll('clients', BASE_CLIENTS))
          if (c.license_expiry && new Date(c.license_expiry) <= inThirty)
            alerts.push({ type: 'license_expiry', message: `رخصة قيادة تنتهي: ${c.name}`, severity: 'warning', ref_id: c.id })
        return delay(alerts)
      },
    },

    // ─── Backup (no-op in demo) ────────────────────────────────────────
    backup: {
      create:       async () => ({ success: true, path: 'demo-backup.db' }),
      chooseFolder: async () => null,
      restore:      async () => ({ success: true }),
    },

    // ─── PDF (no-op in demo) ───────────────────────────────────────────
    pdf: {
      generateFromHtml: async () => ({ success: false, error: 'غير متوفر في النسخة التجريبية' }),
    },

    // ─── License (always activated in demo) ────────────────────────────
    license: {
      check:     async () => true,
      status:    async () => 'ok' as const,
      machineId: async () => 'DEMO-WEB',
      activate:  async () => ({ success: true }),
      info:      async () => ({ key: 'DEMO-MODE', activatedAt: new Date().toISOString(), machineId: 'DEMO-WEB' }),
      revoke:    async () => ({ success: true }),
    },
  } as any
}

/**
 * Install the demo API on the global window object.
 * Call this BEFORE React mounts.
 * Guard: only runs when no real Electron API is present.
 */
export function installDemoAPI() {
  if (typeof window !== 'undefined' && !window.electronAPI) {
    ;(window as any).electronAPI = createDemoAPI()
    console.log('%c[EasyRent] Demo Mode — session changes reset on reload', 'color:#38bdf8;font-weight:bold')
  }
}
