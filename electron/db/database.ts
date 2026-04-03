import { createRequire } from 'node:module'
import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const Database = require('better-sqlite3')

// ─── DB path ────────────────────────────────────────────────────────────────
const DB_DIR = app.getPath('userData')
const DB_PATH = path.join(DB_DIR, 'easyrent.db')

export type DBInstance = ReturnType<typeof Database>

let _db: DBInstance | null = null

export function getDB(): DBInstance {
  if (_db) return _db
  _db = new Database(DB_PATH, { verbose: undefined })
  _db.pragma('journal_mode = WAL')
  _db.pragma('foreign_keys = ON')
  runMigrations(_db)
  return _db
}

export function getDBPath() { return DB_PATH }

/** Alias kept for backwards-compatibility with main.ts */
export const initDB = getDB

// ─── Migrations ──────────────────────────────────────────────────────────────
function runMigrations(db: DBInstance) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id      INTEGER PRIMARY KEY,
      name    TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `)
  const applied = new Set(
    (db.prepare('SELECT name FROM migrations').all() as {name:string}[]).map(r => r.name)
  )

  const migrations: Array<{ name: string; sql: string }> = [
    {
      name: '001_initial',
      sql: `
        CREATE TABLE IF NOT EXISTS vehicles (
          id              TEXT PRIMARY KEY,
          brand           TEXT NOT NULL,
          model           TEXT NOT NULL,
          year            INTEGER NOT NULL,
          plate           TEXT NOT NULL UNIQUE,
          category        TEXT NOT NULL DEFAULT 'Economy',
          status          TEXT NOT NULL DEFAULT 'available',
          daily_rate      REAL NOT NULL,
          mileage         INTEGER NOT NULL DEFAULT 0,
          fuel_type       TEXT NOT NULL DEFAULT 'Gasoline',
          insurance_expiry TEXT,
          color           TEXT,
          transmission    TEXT DEFAULT 'manual',
          notes           TEXT,
          created_at      TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS clients (
          id              TEXT PRIMARY KEY,
          name            TEXT NOT NULL,
          phone           TEXT NOT NULL,
          email           TEXT,
          license_no      TEXT NOT NULL,
          license_expiry  TEXT,
          national_id     TEXT,
          address         TEXT,
          total_rentals   INTEGER NOT NULL DEFAULT 0,
          blacklisted     INTEGER NOT NULL DEFAULT 0,
          blacklist_reason TEXT,
          join_date       TEXT NOT NULL DEFAULT (date('now')),
          created_at      TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS rentals (
          id              TEXT PRIMARY KEY,
          client_id       TEXT NOT NULL REFERENCES clients(id),
          vehicle_id      TEXT NOT NULL REFERENCES vehicles(id),
          start_date      TEXT NOT NULL,
          end_date        TEXT NOT NULL,
          actual_return   TEXT,
          status          TEXT NOT NULL DEFAULT 'active',
          daily_rate      REAL NOT NULL,
          total_amount    REAL NOT NULL,
          paid_amount     REAL NOT NULL DEFAULT 0,
          deposit         REAL NOT NULL DEFAULT 0,
          late_fee        REAL NOT NULL DEFAULT 0,
          payment_method  TEXT DEFAULT 'cash',
          mileage_out     INTEGER,
          mileage_in      INTEGER,
          fuel_out        TEXT DEFAULT 'full',
          fuel_in         TEXT,
          notes           TEXT,
          contract_no     TEXT,
          created_at      TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS reservations (
          id              TEXT PRIMARY KEY,
          client_id       TEXT NOT NULL REFERENCES clients(id),
          vehicle_id      TEXT NOT NULL REFERENCES vehicles(id),
          start_date      TEXT NOT NULL,
          end_date        TEXT NOT NULL,
          status          TEXT NOT NULL DEFAULT 'pending',
          deposit         REAL NOT NULL DEFAULT 0,
          notes           TEXT,
          created_at      TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS payments (
          id              TEXT PRIMARY KEY,
          rental_id       TEXT NOT NULL REFERENCES rentals(id),
          amount          REAL NOT NULL,
          method          TEXT NOT NULL DEFAULT 'cash',
          type            TEXT NOT NULL DEFAULT 'payment',
          notes           TEXT,
          created_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS maintenance (
          id              TEXT PRIMARY KEY,
          vehicle_id      TEXT NOT NULL REFERENCES vehicles(id),
          type            TEXT NOT NULL,
          description     TEXT,
          date            TEXT NOT NULL,
          cost            REAL NOT NULL DEFAULT 0,
          status          TEXT NOT NULL DEFAULT 'scheduled',
          provider        TEXT,
          next_due_date   TEXT,
          next_due_mileage INTEGER,
          created_at      TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS expenses (
          id              TEXT PRIMARY KEY,
          category        TEXT NOT NULL,
          description     TEXT NOT NULL,
          amount          REAL NOT NULL,
          date            TEXT NOT NULL,
          vehicle_id      TEXT REFERENCES vehicles(id),
          created_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS settings (
          key   TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `
    },
    {
      name: '002_contract_seq',
      sql: `
        CREATE TABLE IF NOT EXISTS contract_sequence (
          year  INTEGER NOT NULL,
          seq   INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (year)
        );
      `
    },
    {
      name: '003_missing_columns',
      sql: `
        ALTER TABLE vehicles    ADD COLUMN image TEXT;
        ALTER TABLE maintenance ADD COLUMN notes TEXT;
        ALTER TABLE expenses    ADD COLUMN notes TEXT;
      `
    },
    {
      name: '004_indexes',
      sql: `
        CREATE INDEX IF NOT EXISTS idx_rentals_vehicle_id   ON rentals(vehicle_id);
        CREATE INDEX IF NOT EXISTS idx_rentals_status        ON rentals(status);
        CREATE INDEX IF NOT EXISTS idx_rentals_start_date    ON rentals(start_date);
        CREATE INDEX IF NOT EXISTS idx_rentals_created_at    ON rentals(created_at);
        CREATE INDEX IF NOT EXISTS idx_reservations_vehicle  ON reservations(vehicle_id);
        CREATE INDEX IF NOT EXISTS idx_clients_blacklisted   ON clients(blacklisted);
        CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle   ON maintenance(vehicle_id);
        CREATE INDEX IF NOT EXISTS idx_expenses_date         ON expenses(date);
      `
    }
  ]

  for (const m of migrations) {
    if (applied.has(m.name)) continue   // ← skip already-applied migrations

    // Run each statement individually so one failure doesn't block others
    const stmts = m.sql.split(';').map(s => s.trim()).filter(s => s.length > 0)
    for (const stmt of stmts) {
      try {
        db.exec(stmt)
      } catch (err: unknown) {
        // Ignore "duplicate column" errors (column already exists from a previous partial run)
        const msg = String(err)
        if (!msg.includes('duplicate column') && !msg.includes('already exists')) {
          throw err
        }
      }
    }
    db.prepare(`INSERT INTO migrations (name) VALUES (?)`).run(m.name)
  }
}
