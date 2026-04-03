import type { DBInstance } from './database'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const bcrypt = require('bcryptjs')

// ─── Brute-force constants ────────────────────────────────────────────────────
const MAX_ATTEMPTS  = 5
const LOCKOUT_MS    = 5 * 60 * 1000  // 5 minutes

function getFailedAttempts(db: DBInstance): number {
  const row = db.prepare(`SELECT value FROM settings WHERE key = 'auth_failed_attempts'`).get() as {value:string} | undefined
  return parseInt(row?.value ?? '0', 10)
}

function getLockoutUntil(db: DBInstance): number {
  const row = db.prepare(`SELECT value FROM settings WHERE key = 'auth_lockout_until'`).get() as {value:string} | undefined
  return parseInt(row?.value ?? '0', 10)
}

function recordFailure(db: DBInstance) {
  const attempts = getFailedAttempts(db) + 1
  const upsert = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`)
  upsert.run('auth_failed_attempts', String(attempts))
  if (attempts >= MAX_ATTEMPTS) {
    upsert.run('auth_lockout_until', String(Date.now() + LOCKOUT_MS))
  }
}

function resetFailures(db: DBInstance) {
  const upsert = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`)
  upsert.run('auth_failed_attempts', '0')
  upsert.run('auth_lockout_until', '0')
}

export interface UserCredentials {
  username: string
  password_hash: string
  role: 'admin' | 'staff'
}

export interface LoginResult {
  success: boolean
  role?: 'admin' | 'staff'
  error?: string
  remainingSeconds?: number
}

export function verifyCredentials(db: DBInstance, username: string, password: string): LoginResult {
  // ── Lockout check ────────────────────────────────────────────────────────
  const lockoutUntil = getLockoutUntil(db)
  if (lockoutUntil > Date.now()) {
    const remainingSeconds = Math.ceil((lockoutUntil - Date.now()) / 1000)
    return { success: false, error: 'LOCKED_OUT', remainingSeconds }
  }

  const storedUser = db.prepare(`SELECT value FROM settings WHERE key = 'auth_username'`).get() as {value:string} | undefined
  const storedHash = db.prepare(`SELECT value FROM settings WHERE key = 'auth_password_hash'`).get() as {value:string} | undefined
  const role = (db.prepare(`SELECT value FROM settings WHERE key = 'auth_role'`).get() as {value:string} | undefined)?.value ?? 'staff'

  if (!storedUser || !storedHash) return { success: false, error: 'NO_CREDENTIALS' }

  if (storedUser.value !== username) {
    recordFailure(db)
    return { success: false, error: 'INVALID_CREDENTIALS' }
  }

  const match = bcrypt.compareSync(password, storedHash.value)
  if (!match) {
    recordFailure(db)
    return { success: false, error: 'INVALID_CREDENTIALS' }
  }

  resetFailures(db)
  return { success: true, role: role as 'admin' | 'staff' }
}

export function changePassword(db: DBInstance, currentPassword: string, newPassword: string): { success: boolean; error?: string } {
  const storedHash = db.prepare(`SELECT value FROM settings WHERE key = 'auth_password_hash'`).get() as {value:string} | undefined
  if (!storedHash) return { success: false, error: 'NO_CREDENTIALS' }

  const match = bcrypt.compareSync(currentPassword, storedHash.value)
  if (!match) return { success: false, error: 'WRONG_PASSWORD' }

  const newHash = bcrypt.hashSync(newPassword, 10)
  db.prepare(`UPDATE settings SET value = ? WHERE key = 'auth_password_hash'`).run(newHash)
  return { success: true }
}

export interface AppSettings {
  company_name?: string
  company_address?: string
  company_phone?: string
  currency?: string
  currency_symbol?: string
  language?: string
  late_fee_per_day?: string
  backup_folder?: string
  backup_auto?: string
  backup_interval_days?: string
  auth_username?: string
  auth_role?: string
}

export function getAllSettings(db: DBInstance): AppSettings {
  const rows = db.prepare(`SELECT key, value FROM settings WHERE key NOT LIKE 'auth_password%'`).all() as {key:string; value:string}[]
  const settings: AppSettings = {}
  for (const row of rows) {
    (settings as Record<string, string>)[row.key] = row.value
  }
  return settings
}

export function updateSettings(db: DBInstance, settings: Partial<AppSettings>): void {
  const upsert = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`)
  for (const [k, v] of Object.entries(settings)) {
    if (v !== undefined) upsert.run(k, v)
  }
}
