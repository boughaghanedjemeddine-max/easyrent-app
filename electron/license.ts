/**
 * EasyRent — Machine-ID Based License System
 * Company: THRONE
 *
 * How it works:
 *   1. App generates a unique Machine ID from hardware fingerprint
 *   2. Machine ID is displayed to the user (format: FFPRO-XXXXXXXX)
 *   3. User sends Machine ID to THRONE
 *   4. THRONE generates a license key = HMAC-SHA256(secret, machineId)
 *   5. User enters the license key → app validates it against current machine
 *
 * License key format: XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX (32 hex chars)
 * Machine ID format:  FFPRO-XXXXXXXX (8 hex chars derived from hardware)
 *
 * Key generation: use keygen.html or scripts/keygen.js  (internal use only)
 */

import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { execSync } from 'node:child_process'
import { createHmac, createHash } from 'node:crypto'

// ─── Types ────────────────────────────────────────────────────────────────────
export interface LicenseInfo {
  key: string
  activatedAt: string
  machineId: string
}

// ─── Secret (obfuscated — do NOT expose or share) ────────────────────────────
function _secret(): string {
  // Assembled at runtime to avoid trivial string search in binary
  const _a = [0x54, 0x48, 0x52, 0x4F, 0x4E, 0x45] // THRONE
  const _b = [0x5F, 0x46, 0x46, 0x50, 0x52, 0x4F]  // _FFPRO
  const _c = [0x5F, 0x32, 0x30, 0x32, 0x36, 0x5F]  // _2026_
  const _d = [0x38, 0x62, 0x33, 0x64, 0x39, 0x66, 0x31, 0x61] // 8b3d9f1a
  return Buffer.from([..._a, ..._b, ..._c, ..._d]).toString('ascii')
}

// ─── Storage path ─────────────────────────────────────────────────────────────
function getLicensePath(): string {
  return path.join(app.getPath('userData'), 'license.json')
}

// ─── Raw hardware fingerprint ─────────────────────────────────────────────────
function _getRawHardwareId(): string {
  let raw = ''

  // 1. BIOS UUID (Windows)
  //    wmic on Win10 may output UTF-16LE when piped — strip null bytes & BOM,
  //    then validate UUID format so the header line "UUID" is never picked up.
  if (process.platform === 'win32') {
    try {
      const out = execSync('wmic csproduct get uuid', { timeout: 5000 })
        .toString('utf-8')
        .replace(/\0/g, '')              // strip null bytes (UTF-16LE artefact)
        .replace(/^\uFEFF/, '')          // strip BOM
        .replace(/\r/g, '')
        .split('\n')
        .map(l => l.trim())
        .filter(l => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(l))
      if (out.length > 0 && out[0].toUpperCase() !== 'FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF') {
        raw = out[0]
      }
    } catch {
      // wmic unavailable — fall through
    }
  }

  // 2. Primary MAC address (cross-platform fallback)
  if (!raw) {
    const ifaces = os.networkInterfaces()
    for (const name of Object.keys(ifaces)) {
      if (/loopback|lo|vmware|virtualbox|hyper-v/i.test(name)) continue
      const iface = ifaces[name]?.find(i => !i.internal && i.mac !== '00:00:00:00:00:00')
      if (iface) { raw = iface.mac; break }
    }
  }

  // 3. Last resort: hostname + CPU model
  if (!raw) {
    const cpuModel = os.cpus()?.[0]?.model ?? 'unknown'
    raw = `${os.hostname()}::${cpuModel}`
  }

  return raw.toLowerCase()
}

// ─── Machine ID (user-facing, readable) ───────────────────────────────────────
/**
 * Returns a stable, readable machine identifier: FFPRO-XXXXXXXX
 * Derived from hardware fingerprint via SHA-256 (first 8 hex chars).
 * This is what the user sees and sends to THRONE.
 */
export function getMachineId(): string {
  const raw = _getRawHardwareId()
  const hash = createHash('sha256').update(raw).digest('hex')
  const shortId = hash.slice(0, 8).toUpperCase()
  return `FFPRO-${shortId}`
}

// ─── Generate expected license key for a given Machine ID ────────────────────
/**
 * Computes the valid license key for a given machineId.
 * key = HMAC-SHA256(secret, machineId) → first 32 hex chars → formatted
 * Format: XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
 */
function _computeLicenseKey(machineId: string): string {
  const hmac = createHmac('sha256', _secret())
    .update(machineId.toUpperCase().trim())
    .digest('hex')
    .slice(0, 32)
    .toUpperCase()
  return hmac.match(/.{4}/g)!.join('-')
}

// ─── Validate key against THIS machine ───────────────────────────────────────
export function validateKey(rawKey: string): boolean {
  const key = rawKey.toUpperCase().replace(/\s/g, '')
  // Validate format: 8 groups of 4 hex chars
  const parts = key.split('-')
  if (parts.length !== 8) return false
  if (!parts.every(p => /^[0-9A-F]{4}$/.test(p))) return false

  const machineId = getMachineId()
  const expected = _computeLicenseKey(machineId)
  return key === expected
}

// ─── Check if currently activated on THIS machine ────────────────────────────
export function isActivated(): boolean {
  try {
    const p = getLicensePath()
    if (!fs.existsSync(p)) return false
    const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as LicenseInfo
    return validateKey(data.key)
  } catch {
    return false
  }
}

/**
 * Returns 'ok' | 'not_activated' | 'wrong_machine'
 */
export function getActivationStatus(): 'ok' | 'not_activated' | 'wrong_machine' {
  try {
    const p = getLicensePath()
    if (!fs.existsSync(p)) return 'not_activated'
    const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as LicenseInfo

    // Detect old-format license from previous system (not FFPRO-XXXXXXXX)
    // Treat as not_activated so user can re-activate with new system
    if (data.machineId && !/^FFPRO-[0-9A-F]{8}$/i.test(data.machineId)) {
      // Auto-cleanup old license file
      try { fs.unlinkSync(p) } catch { /* non-fatal */ }
      return 'not_activated'
    }

    // Check if the stored machineId matches current machine
    if (data.machineId && data.machineId !== getMachineId()) return 'wrong_machine'

    // Validate the key
    if (!validateKey(data.key)) return 'not_activated'
    return 'ok'
  } catch {
    return 'not_activated'
  }
}

// ─── Save activation ─────────────────────────────────────────────────────────
export function saveActivation(key: string): void {
  const info: LicenseInfo = {
    key: key.toUpperCase().replace(/\s/g, ''),
    activatedAt: new Date().toISOString(),
    machineId: getMachineId(),
  }
  const p = getLicensePath()
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(info, null, 2), { encoding: 'utf-8' })
}

// ─── Get current license info (or null) ──────────────────────────────────────
export function getLicenseInfo(): LicenseInfo | null {
  try {
    const p = getLicensePath()
    if (!fs.existsSync(p)) return null
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as LicenseInfo
  } catch {
    return null
  }
}

// ─── Revoke activation (for testing / admin use) ──────────────────────────────
export function revokeActivation(): void {
  try {
    const p = getLicensePath()
    if (fs.existsSync(p)) fs.unlinkSync(p)
  } catch {
    // non-fatal
  }
}
