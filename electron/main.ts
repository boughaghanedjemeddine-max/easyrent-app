import { app, BrowserWindow, shell, ipcMain, Menu, nativeImage, Tray, dialog, protocol, net } from 'electron'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
// electron-updater is CommonJS – use require() to import it
const { autoUpdater } = require('electron-updater')

// Electron major version (determines available APIs)
const ELECTRON_MAJOR = parseInt(process.versions.electron.split('.')[0], 10)

// ─── DB Imports ───────────────────────────────────────────────────────────────
import { initDB } from './db/database'
import { seedDemoData, ensureAuthCredentials } from './db/seed'
import * as VehicleService   from './db/vehicles'
import * as ClientService    from './db/clients'
import * as RentalService    from './db/rentals'
import * as ReservationService from './db/reservations'
import * as MaintenanceService from './db/maintenance'
import * as ExpenseService   from './db/expenses'
import * as OpCostService    from './db/operational-costs'
import * as AnalyticsService from './db/analytics'
import * as AuthService      from './db/auth'
import * as LicenseService   from './license'
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ─── Paths ────────────────────────────────────────────────────────────────────
process.env.APP_ROOT = path.join(__dirname, '..')
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST  = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST

// ─── Production feature flags ────────────────────────────────────────────────
/** Auto-update is disabled until a publish channel is configured in electron-builder.yml */
const AUTO_UPDATE_ENABLED = false

// ─── Register app:// protocol (fixes crossorigin/file:// issues in Electron 33+) ─
// Electron <25 uses protocol.registerFileProtocol; ≥25 uses protocol.handle.
// Electron <33 doesn't need this at all (file:// works), but it's harmless.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      allowServiceWorkers: true,
    },
  },
])

// ─── Window & DB state ────────────────────────────────────────────────────────
let win: BrowserWindow | null = null
let splash: BrowserWindow | null = null
let tray: Tray | null = null
let db: ReturnType<typeof initDB>

// ─── Security: disable remote modules ─────────────────────────────────────────
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl)
    const allowed = ['null', 'app:'].includes(parsedUrl.origin) || !!VITE_DEV_SERVER_URL
    if (!allowed) {
      event.preventDefault()
    }
  })

  contents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
})

// ─── Create main window ───────────────────────────────────────────────────────
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: 'EasyRent',
    icon: path.join(process.env.VITE_PUBLIC!, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#0f172a',
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    autoHideMenuBar: true,
  })

  // Show window when ready; close splash at this point
  win.once('ready-to-show', () => {
    splash?.close()
    splash = null
    win?.show()
    win?.focus()
  })

  // Open DevTools in development
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', new Date().toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    win.loadURL('app://./index.html')
  }

  // Handle external links
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })
}

// ─── System Tray ──────────────────────────────────────────────────────────────
function createTray() {
  const iconPath = path.join(process.env.VITE_PUBLIC!, 'icon.png')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon.resize({ width: 16, height: 16 }))

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'إظهار EasyRent',
      click: () => {
        win?.show()
        win?.focus()
      },
    },
    { type: 'separator' },
    {
      label: 'إغلاق',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setToolTip('EasyRent')
  tray.setContextMenu(contextMenu)

  tray.on('double-click', () => {
    win?.show()
    win?.focus()
  })
}

// ─── Application Menu ─────────────────────────────────────────────────────────
function createMenu() {
  const isMac = process.platform === 'darwin'

  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'ملف',
      submenu: [isMac ? { role: 'close' as const } : { role: 'quit' as const }],
    },
    {
      label: 'تحرير',
      submenu: [
        { role: 'undo' as const },
        { role: 'redo' as const },
        { type: 'separator' as const },
        { role: 'cut' as const },
        { role: 'copy' as const },
        { role: 'paste' as const },
        { role: 'selectAll' as const },
      ],
    },
    {
      label: 'عرض',
      submenu: [
        { role: 'reload' as const },
        { role: 'forceReload' as const },
        { type: 'separator' as const },
        { role: 'resetZoom' as const },
        { role: 'zoomIn' as const },
        { role: 'zoomOut' as const },
        { type: 'separator' as const },
        { role: 'togglefullscreen' as const },
      ],
    },
    {
      label: 'نافذة',
      submenu: [
        { role: 'minimize' as const },
        { role: 'zoom' as const },
        ...(isMac
          ? [
              { type: 'separator' as const },
              { role: 'front' as const },
              { type: 'separator' as const },
              { role: 'window' as const },
            ]
          : [{ role: 'close' as const }]),
      ],
    },
    {
      label: 'مساعدة',
      submenu: [
        {
          label: 'حول EasyRent',
          click: async () => {
            dialog.showMessageBox({
              type: 'info',
              title: 'حول EasyRent',
              message: 'EasyRent',
              detail: `الإصدار: ${app.getVersion()}\nنظام التشغيل: ${os.platform()} ${os.release()}\nNode.js: ${process.versions.node}\nElectron: ${process.versions.electron}`,
              buttons: ['موافق'],
            })
          },
        },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// ─── Auto Updater ─────────────────────────────────────────────────────────────
function setupAutoUpdater() {
  // Disabled: AUTO_UPDATE_ENABLED = false
  // Guard: also skip in dev (no packaged app)
  if (!AUTO_UPDATE_ENABLED || VITE_DEV_SERVER_URL) return

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => {
    win?.webContents.send('update-checking')
  })

  autoUpdater.on('update-available', (info) => {
    win?.webContents.send('update-available', info)
  })

  autoUpdater.on('update-not-available', () => {
    win?.webContents.send('update-not-available')
  })

  autoUpdater.on('error', (err) => {
    win?.webContents.send('update-error', err.message)
  })

  autoUpdater.on('download-progress', (progress) => {
    win?.webContents.send('update-download-progress', progress)
  })

  autoUpdater.on('update-downloaded', () => {
    win?.webContents.send('update-downloaded')
  })

  // checkForUpdates() intentionally omitted until a publish channel is active
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────
ipcMain.handle('get-app-version', () => app.getVersion())
ipcMain.handle('get-platform', () => process.platform)

// ─── About dialog ─────────────────────────────────────────────────────────────
ipcMain.handle('show-about', async () => {
  const year = new Date().getFullYear()
  await dialog.showMessageBox(win!, {
    type: 'info',
    title: 'EasyRent',
    message: 'EasyRent',
    detail: [
      'Smart Car Rental Management System',
      'نظام إدارة أسطول السيارات الذكي',
      '',
      `الإصدار: ${app.getVersion()}`,
      '',
      'المطور: THRONE',
      'الدعم الفني: support@throne.com',
      '',
      `© ${year} THRONE. All rights reserved.`,
    ].join('\n'),
    buttons: ['حسناً'],
  })
})

// ─── First-run welcome ────────────────────────────────────────────────────────
function checkFirstRun(dbInst: ReturnType<typeof initDB>) {
  try {
    const row = dbInst.prepare(
      "SELECT value FROM settings WHERE key = 'firstRunDone'"
    ).get() as { value: string } | undefined
    if (!row) {
      dbInst.prepare(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('firstRunDone', '1')"
      ).run()
      setTimeout(() => {
        if (win) {
          dialog.showMessageBox(win, {
            type: 'info',
            title: 'مرحباً بك في EasyRent',
            message: 'مرحباً بك في EasyRent من THRONE',
            detail: 'نظام إدارة أسطول السيارات الذكي\n\nEasyRent v1.0.0 · THRONE\n\nيمكنك البدء بإدارة أسطولك فوراً.',
            buttons: ['ابدأ الآن'],
          }).catch(() => {})
        }
      }, 1500)
    }
  } catch (err) {
    console.warn('[firstRun]', err) // non-fatal
  }
}
ipcMain.on('window-minimize', () => win?.minimize())
ipcMain.on('window-maximize', () => { if (win?.isMaximized()) win.restore(); else win?.maximize() })
ipcMain.on('window-close', () => win?.close())

// ─── Auth ─────────────────────────────────────────────────────────────────────
ipcMain.handle('auth:login', async (_e, username: string, password: string) => {
  try {
    if (!db) return { success: false, error: 'CONNECTION_ERROR' }
    const result = AuthService.verifyCredentials(db, username, password)
    console.log('[auth:login] result for', username, '->', result.success ? 'OK' : result.error)
    return result
  } catch (err: unknown) {
    console.error('[auth:login] handler threw:', err)
    return { success: false, error: 'CONNECTION_ERROR' }
  }
})

ipcMain.handle('auth:changePassword', async (_e, currentPwd: string, newPwd: string) => {
  try {
    if (!db) return { success: false, error: 'CONNECTION_ERROR' }
    return AuthService.changePassword(db, currentPwd, newPwd)
  } catch (err: unknown) {
    console.error('[auth:changePassword] threw:', err)
    return { success: false, error: 'CONNECTION_ERROR' }
  }
})

// ─── IPC helper: log errors, re-throw so ipcRenderer.invoke rejects properly ─
function h(channel: string, fn: (...a: unknown[]) => unknown) {
  ipcMain.handle(channel, async (_e, ...args: unknown[]) => {
    try {
      if (!db) throw new Error('DB_NOT_READY — database not yet initialized')
      const result = await fn(...args)
      // Services that return { error } instead of throwing — convert to thrown error
      if (result !== null && typeof result === 'object' && 'error' in (result as object)) {
        throw new Error((result as { error: string }).error)
      }
      return result
    } catch (err: unknown) {
      const msg = (err instanceof Error) ? err.message : String(err)
      console.error(`[IPC:${channel}]`, msg)
      throw new Error(msg)  // re-throw clean Error so renderer ipcRenderer.invoke rejects
    }
  })
}

// ─── Settings ────────────────────────────────────────────────────────────────
h('settings:get',    () => AuthService.getAllSettings(db))
h('settings:update', (settings) => { AuthService.updateSettings(db, settings as object); return { success: true } })

// ─── Vehicles ────────────────────────────────────────────────────────────────
h('vehicles:getAll',            () => VehicleService.getAllVehicles(db))
h('vehicles:getById',           (id) => VehicleService.getVehicleById(db, id as string))
h('vehicles:create',            (input) => VehicleService.createVehicle(db, input as Parameters<typeof VehicleService.createVehicle>[1]))
h('vehicles:update',            (input) => VehicleService.updateVehicle(db, input as Parameters<typeof VehicleService.updateVehicle>[1]))
h('vehicles:delete',            (id) => VehicleService.deleteVehicle(db, id as string))
h('vehicles:utilization',       () => VehicleService.getVehicleUtilizationStats(db))
h('vehicles:expiringInsurance', (days) => VehicleService.getExpiringInsuranceVehicles(db, (days as number) ?? 30))

// ─── Clients ─────────────────────────────────────────────────────────────────
h('clients:getAll',           () => ClientService.getAllClients(db))
h('clients:getById',          (id) => ClientService.getClientById(db, id as string))
h('clients:search',           (q) => ClientService.searchClients(db, q as string))
h('clients:create',           (input) => ClientService.createClient(db, input as Parameters<typeof ClientService.createClient>[1]))
h('clients:update',           (input) => ClientService.updateClient(db, input as Parameters<typeof ClientService.updateClient>[1]))
h('clients:delete',           (id) => ClientService.deleteClient(db, id as string))
h('clients:toggleBlacklist',  (id, blacklisted, reason) => ClientService.toggleBlacklist(db, id as string, blacklisted as boolean, reason as string | undefined))
h('clients:expiringLicenses', (days) => ClientService.getExpiringLicenseClients(db, (days as number) ?? 30))

// ─── Rentals ─────────────────────────────────────────────────────────────────
h('rentals:getAll',       () => RentalService.getAllRentals(db))
h('rentals:getById',      (id) => RentalService.getRentalById(db, id as string))
h('rentals:getByClient',  (cid) => RentalService.getRentalsByClient(db, cid as string))
h('rentals:create',       (input) => RentalService.createRental(db, input as Parameters<typeof RentalService.createRental>[1]))
h('rentals:returnVehicle',(id, opts) => RentalService.returnVehicle(db, id as string, opts as Parameters<typeof RentalService.returnVehicle>[2]))
h('rentals:addPayment',   (rentalId, amount) => RentalService.addPayment(db, rentalId as string, amount as number))
h('rentals:updateOverdue',() => RentalService.updateOverdueStatuses(db))
h('rentals:kpis',         () => RentalService.getRentalKPIs(db))

// ─── Reservations ────────────────────────────────────────────────────────────
h('reservations:getAll',           () => ReservationService.getAllReservations(db))
h('reservations:getById',          (id) => ReservationService.getReservationById(db, id as string))
h('reservations:create',           (input) => ReservationService.createReservation(db, input as Parameters<typeof ReservationService.createReservation>[1]))
h('reservations:update',           (input) => ReservationService.updateReservation(db, input as Parameters<typeof ReservationService.updateReservation>[1]))
h('reservations:cancel',           (id) => ReservationService.cancelReservation(db, id as string))
h('reservations:checkAvailability',(vid, sd, ed, excl) => ReservationService.checkVehicleAvailability(db, vid as string, sd as string, ed as string, excl as string | undefined))

// ─── Maintenance ─────────────────────────────────────────────────────────────
h('maintenance:getAll',        () => MaintenanceService.getAllMaintenance(db))
h('maintenance:getById',       (id) => MaintenanceService.getMaintenanceById(db, id as string))
h('maintenance:create',        (input) => MaintenanceService.createMaintenance(db, input as Parameters<typeof MaintenanceService.createMaintenance>[1]))
h('maintenance:update',        (input) => MaintenanceService.updateMaintenance(db, input as Parameters<typeof MaintenanceService.updateMaintenance>[1]))
h('maintenance:delete',        (id) => MaintenanceService.deleteMaintenance(db, id as string))
h('maintenance:costByVehicle', () => MaintenanceService.getMaintenanceCostByVehicle(db))

// ─── Expenses ────────────────────────────────────────────────────────────────
h('expenses:getAll',      () => ExpenseService.getAllExpenses(db))
h('expenses:getById',     (id) => ExpenseService.getExpenseById(db, id as string))
h('expenses:getByRange',  (from, to) => ExpenseService.getExpensesByDateRange(db, from as string, to as string))
h('expenses:create',      (input) => ExpenseService.createExpense(db, input as Parameters<typeof ExpenseService.createExpense>[1]))
h('expenses:update',      (input) => ExpenseService.updateExpense(db, input as Parameters<typeof ExpenseService.updateExpense>[1]))
h('expenses:delete',      (id) => ExpenseService.deleteExpense(db, id as string))
h('expenses:monthlyPL',   () => ExpenseService.getMonthlyPL(db))

// ─── Operational Costs (unified maintenance + expenses) ─────────────────────
h('opcosts:getAll',               () => OpCostService.getAllOperationalCosts(db))
h('opcosts:getByRange',           (from, to) => OpCostService.getOperationalCostsByDateRange(db, from as string, to as string))
h('opcosts:getCategoryBreakdown', () => OpCostService.getCostBreakdown(db))
h('opcosts:getMonthly',           (months) => OpCostService.getMonthlyOperationalCosts(db, (months as number) ?? 12))
h('opcosts:create',               (input) => OpCostService.createOperationalCost(db, input as Parameters<typeof OpCostService.createOperationalCost>[1]))
h('opcosts:update',               (input) => OpCostService.updateOperationalCost(db, input as Parameters<typeof OpCostService.updateOperationalCost>[1]))
h('opcosts:delete',               (id, costType) => OpCostService.deleteOperationalCost(db, id as string, costType as 'maintenance' | 'expense'))

// ─── Analytics ───────────────────────────────────────────────────────────────
h('analytics:dashboard',         () => AnalyticsService.getDashboardKPIs(db))
h('analytics:revenueByMonth',    (months) => AnalyticsService.getRevenueByMonth(db, (months as number) ?? 12))
h('analytics:revenueByCategory', () => AnalyticsService.getRevenueByCategory(db))
h('analytics:paymentSplit',      () => AnalyticsService.getPaymentMethodSplit(db))
h('analytics:vehicleUtil',       () => AnalyticsService.getVehicleUtilization(db))
h('analytics:topClients',        (limit) => AnalyticsService.getTopClients(db, (limit as number) ?? 10))
h('analytics:alerts',            () => AnalyticsService.getAlerts(db))

// ─── DB health check ─────────────────────────────────────────────────────────
ipcMain.handle('db:health', () => {
  try { if (db) { db.prepare('SELECT 1').get(); return { ok: true } } } catch { /* */ }
  return { ok: false }
})

// ─── Backup / Restore ────────────────────────────────────────────────────────
ipcMain.handle('backup:create', async (_e, targetDir?: string) => {
  try {
    const dbPath = db.name as string
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const backupName = `easyrent-backup-${timestamp}.db`
    const destDir = targetDir || app.getPath('documents')
    const destPath = path.join(destDir, backupName)
    fs.copyFileSync(dbPath, destPath)
    return { success: true, path: destPath }
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message }
  }
})

ipcMain.handle('backup:chooseFolder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('backup:restore', async (_e, backupPath?: string) => {
  try {
    let filePath = backupPath
    if (!filePath) {
      const result = await dialog.showOpenDialog({
        filters: [{ name: 'EasyRent Backup', extensions: ['db'] }],
        properties: ['openFile'],
      })
      if (result.canceled || !result.filePaths[0]) return { success: false, error: 'CANCELLED' }
      filePath = result.filePaths[0]
    }
    const dbPath = db.name as string
    // Close DB, copy, reopen
    db.close()
    fs.copyFileSync(filePath, dbPath)
    db = initDB()
    seedDemoData(db)
    ensureAuthCredentials(db)
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message }
  }
})

// ─── PDF Generation (native Electron renderer → proper Arabic/RTL support) ──
ipcMain.handle('pdf:generateFromHtml', async (_e, htmlContent: string, filename: string) => {
  const pdfWin = new BrowserWindow({
    show: false,
    width: 794, height: 1123,
    webPreferences: { contextIsolation: true, javascript: true },
  })
  try {
    await pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`)
    // Wait for fonts / layout to settle
    await new Promise(r => setTimeout(r, 1200))
    const pdfBuffer = await pdfWin.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: { marginType: 'none' },
    })
    const docsDir = app.getPath('documents')
    const outPath = path.join(docsDir, filename)
    fs.writeFileSync(outPath, Buffer.from(pdfBuffer))
    return { success: true, path: outPath }
  } catch (err: unknown) {
    console.error('[pdf:generateFromHtml]', err)
    return { success: false, error: (err as Error).message }
  } finally {
    pdfWin.destroy()
  }
})

// ─── Splash Screen ───────────────────────────────────────────────────────────
function createSplash() {
  // Skip splash in dev so hot-reload stays snappy
  if (VITE_DEV_SERVER_URL) return

  splash = new BrowserWindow({
    width: 460,
    height: 280,
    frame: false,
    transparent: false,
    resizable: false,
    movable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  splash.loadFile(path.join(process.env.VITE_PUBLIC!, 'splash.html'))
  splash.once('ready-to-show', () => splash?.show())

  // Safety net: close splash after 6 s even if main window never fires
  setTimeout(() => {
    if (splash && !splash.isDestroyed()) {
      splash.close()
      splash = null
    }
  }, 6000)
}

// ─── License IPC ─────────────────────────────────────────────────────────────
ipcMain.handle('license:check', () => LicenseService.isActivated())

ipcMain.handle('license:status', () => LicenseService.getActivationStatus())

ipcMain.handle('license:machineId', () => LicenseService.getMachineId())

ipcMain.handle('license:activate', (_e, key: string) => {
  if (!LicenseService.validateKey(key)) {
    return { success: false, error: 'مفتاح الترخيص غير صالح لهذا الجهاز. يرجى التأكد من إرسال رقم تعريف الجهاز الصحيح والمحاولة مجدداً.' }
  }
  LicenseService.saveActivation(key)
  return { success: true }
})

ipcMain.handle('license:info', () => LicenseService.getLicenseInfo())

ipcMain.handle('license:revoke', () => {
  LicenseService.revokeActivation()
  return { success: true }
})

// ─── App lifecycle ────────────────────────────────────────────────────────────

// Safety net: log all unhandled promise rejections instead of crashing silently
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason)
})

// Fix Windows notification name
if (process.platform === 'win32') {
  app.setAppUserModelId('com.throne.easyrent')
}

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(() => {
    // Register app:// protocol to serve renderer files (fixes crossorigin on file://)
    if (!VITE_DEV_SERVER_URL) {
      if (ELECTRON_MAJOR >= 25 && typeof protocol.handle === 'function') {
        // Electron 25+ — modern protocol.handle API
        protocol.handle('app', (request) => {
          const url = request.url.slice('app://./'.length)
          const filePath = path.join(RENDERER_DIST, ...url.split('/'))
          return net.fetch(`file://${filePath}`)
        })
      } else {
        // Electron 22-24 — legacy registerFileProtocol API
        protocol.registerFileProtocol('app', (request, callback) => {
          const url = request.url.slice('app://./'.length)
          const filePath = path.join(RENDERER_DIST, ...url.split('/'))
          callback({ path: filePath })
        })
      }
    }

    // Show splash immediately while DB initialises and renderer loads
    createSplash()

    // Initialize database — with corruption recovery
    try {
      db = initDB()
    } catch (err: unknown) {
      console.error('[DB init] failed, attempting corruption recovery:', err)
      try {
        // Backup corrupt file then recreate
        const { getDBPath } = require('./db/database') as { getDBPath: () => string }
        const dbPath = getDBPath()
        const backupPath = dbPath.replace('.db', `-corrupt-${Date.now()}.db`)
        if (fs.existsSync(dbPath)) fs.renameSync(dbPath, backupPath)
        console.warn('[DB recovery] corrupt DB backed up to:', backupPath)
        db = initDB()
        dialog.showMessageBoxSync({
          type:    'warning',
          title:   'تحذير — استعادة قاعدة البيانات',
          message: 'تم اكتشاف تلف في قاعدة البيانات.\nتم نسخ الملف المتضرر احتياطياً وإنشاء قاعدة بيانات جديدة.',
          buttons: ['حسناً'],
        })
      } catch (recoverErr: unknown) {
        dialog.showErrorBox('Database Error', `فشل تهيئة قاعدة البيانات:\n${String(recoverErr)}`)
        app.quit()
        return
      }
    }

    // ensureAuthCredentials runs independently — never blocked by other task failures
    try { ensureAuthCredentials(db) } catch (err) { console.error('[ensureAuthCredentials]', err) }

    try {
      seedDemoData(db)
      checkFirstRun(db)
      // Auto-mark overdue rentals on startup
      RentalService.updateOverdueStatuses(db)
    } catch (err: unknown) {
      console.error('[startup tasks]', err)
    }

    createMenu()
    createWindow()

    try {
      createTray()
    } catch (err: unknown) {
      console.warn('Tray creation failed (non-fatal):', err)
    }

    setupAutoUpdater()

    // Fallback: force-show window after 4 s if ready-to-show hasn't fired
    setTimeout(() => { win?.show(); win?.focus() }, 4000)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  }).catch((err: unknown) => {
    dialog.showErrorBox('Startup Error', String(err))
    app.quit()
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
  win = null
})
