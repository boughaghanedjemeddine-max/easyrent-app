#!/usr/bin/env node
/**
 * EasyRent — Machine-ID License Key Generator
 * Company: THRONE — Internal Use Only
 *
 * Usage:
 *   node scripts/keygen.js --machine FFPRO-A1B2C3D4                          # Generate key for machine
 *   node scripts/keygen.js --machine FFPRO-A1B2C3D4 --customer "Ahmed"       # With customer name
 *   node scripts/keygen.js --machine FFPRO-A1B2C3D4 --export                 # Generate + save CSV
 *   node scripts/keygen.js --verify --machine FFPRO-A1B2C3D4 --key XXXX-...  # Verify a key
 *
 * ⚠ NEVER share this file publicly. It contains the secret used to validate licenses.
 */

import { createHmac } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// ─── Secret — MUST match electron/license.ts & keygen.html exactly ───────────
function _secret() {
  const _a = [0x54, 0x48, 0x52, 0x4F, 0x4E, 0x45] // THRONE
  const _b = [0x5F, 0x46, 0x46, 0x50, 0x52, 0x4F]  // _FFPRO
  const _c = [0x5F, 0x32, 0x30, 0x32, 0x36, 0x5F]  // _2026_
  const _d = [0x38, 0x62, 0x33, 0x64, 0x39, 0x66, 0x31, 0x61] // 8b3d9f1a
  return Buffer.from([..._a, ..._b, ..._c, ..._d]).toString('ascii')
}

// ─── Generate license key for a Machine ID ────────────────────────────────────
function generateKeyForMachine(machineId) {
  const normalized = machineId.toUpperCase().trim()
  const hmac = createHmac('sha256', _secret())
    .update(normalized)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase()
  return hmac.match(/.{4}/g).join('-')
}

// ─── Validate a key against a Machine ID ──────────────────────────────────────
function validateKey(machineId, rawKey) {
  const key = rawKey.toUpperCase().replace(/\s/g, '')
  const parts = key.split('-')
  if (parts.length !== 8) return false
  if (!parts.every(p => /^[0-9A-F]{4}$/.test(p))) return false
  const expected = generateKeyForMachine(machineId)
  return key === expected
}

// ─── Parse args ───────────────────────────────────────────────────────────────
const args      = process.argv.slice(2)
const doExport  = args.includes('--export')
const doVerify  = args.includes('--verify')
const machineId = args.includes('--machine') ? args[args.indexOf('--machine') + 1] : null
const verifyKey = args.includes('--key') ? args[args.indexOf('--key') + 1] : null
const customer  = args.includes('--customer') ? args[args.indexOf('--customer') + 1] : ''

// ─── Validate Machine ID format ──────────────────────────────────────────────
if (!machineId || !/^FFPRO-[0-9A-Fa-f]{8}$/i.test(machineId)) {
  console.error('\n  ❌ Machine ID is required. Use: --machine FFPRO-XXXXXXXX\n')
  console.error('  Example: node scripts/keygen.js --machine FFPRO-A1B2C3D4\n')
  process.exit(1)
}

const normalizedMachineId = machineId.toUpperCase().trim()

// ─── Verify mode ─────────────────────────────────────────────────────────────
if (doVerify) {
  if (!verifyKey) {
    console.error('\n  ❌ Key is required for verification. Use: --key XXXX-XXXX-...\n')
    process.exit(1)
  }
  const valid = validateKey(normalizedMachineId, verifyKey)
  console.log(`\n  Machine ID : ${normalizedMachineId}`)
  console.log(`  Key        : ${verifyKey.toUpperCase()}`)
  console.log(`  Status     : ${valid ? '✅ VALID' : '❌ INVALID'}\n`)
  process.exit(valid ? 0 : 1)
}

// ─── Generate mode ────────────────────────────────────────────────────────────
const now  = new Date()
const date = now.toISOString().slice(0, 10)
const key  = generateKeyForMachine(normalizedMachineId)

console.log('\n╔══════════════════════════════════════════════════════════╗')
console.log('║   EasyRent — Machine-ID License Key (THRONE)       ║')
console.log('╚══════════════════════════════════════════════════════════╝\n')
if (customer) console.log(`  Customer   : ${customer}`)
console.log(`  Date       : ${date}`)
console.log(`  Machine ID : ${normalizedMachineId}`)
console.log(`  Key        : ${key}`)
console.log('\n────────────────────────────────────────────────────────────\n')

// ─── Export to CSV ────────────────────────────────────────────────────────────
if (doExport) {
  const __dirname = dirname(fileURLToPath(import.meta.url))
  const filename  = join(__dirname, '..', `keys-${date}-${Date.now()}.csv`)
  const header    = 'No,MachineID,Key,Customer,Date,Status,Notes'
  const row       = `1,${normalizedMachineId},${key},${customer || ''},${date},unused,`
  writeFileSync(filename, [header, row].join('\n'), 'utf-8')
  console.log(`  ✅ Exported to: ${filename}\n`)
}
