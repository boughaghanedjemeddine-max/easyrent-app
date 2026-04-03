import { contextBridge, ipcRenderer } from 'electron'

// ─── Expose safe APIs to the renderer ────────────────────────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
  // ── App info ────────────────────────────────────────────────────────────────
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getPlatform:   () => ipcRenderer.invoke('get-platform'),
  showAbout:     () => ipcRenderer.invoke('show-about'),

  // ── Window controls ─────────────────────────────────────────────────────────
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow:    () => ipcRenderer.send('window-close'),

  // ── Auto-updater ────────────────────────────────────────────────────────────
  downloadUpdate: () => ipcRenderer.send('download-update'),
  installUpdate:  () => ipcRenderer.send('install-update'),

  // ── Update event listeners ──────────────────────────────────────────────────
  onUpdateChecking:         (cb: () => void)              => ipcRenderer.on('update-checking',          () => cb()),
  onUpdateAvailable:        (cb: (info: unknown) => void) => ipcRenderer.on('update-available',         (_e, info) => cb(info)),
  onUpdateNotAvailable:     (cb: () => void)              => ipcRenderer.on('update-not-available',     () => cb()),
  onUpdateError:            (cb: (msg: string) => void)   => ipcRenderer.on('update-error',             (_e, msg) => cb(msg)),
  onUpdateDownloadProgress: (cb: (p: unknown) => void)    => ipcRenderer.on('update-download-progress', (_e, p) => cb(p)),
  onUpdateDownloaded:       (cb: () => void)              => ipcRenderer.on('update-downloaded',        () => cb()),
  onMainProcessMessage:     (cb: (msg: string) => void)   => ipcRenderer.on('main-process-message',    (_e, msg) => cb(msg)),
  removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel),

  // ── Auth ─────────────────────────────────────────────────────────────────────
  auth: {
    login:          (username: string, password: string) => ipcRenderer.invoke('auth:login', username, password),
    changePassword: (current: string, next: string)      => ipcRenderer.invoke('auth:changePassword', current, next),
  },

  // ── Settings ─────────────────────────────────────────────────────────────────
  settings: {
    get:    ()          => ipcRenderer.invoke('settings:get'),
    update: (s: object) => ipcRenderer.invoke('settings:update', s),
  },

  // ── Vehicles ─────────────────────────────────────────────────────────────────
  vehicles: {
    getAll:            ()              => ipcRenderer.invoke('vehicles:getAll'),
    getById:           (id: string)    => ipcRenderer.invoke('vehicles:getById', id),
    create:            (input: object) => ipcRenderer.invoke('vehicles:create', input),
    update:            (input: object) => ipcRenderer.invoke('vehicles:update', input),
    delete:            (id: string)    => ipcRenderer.invoke('vehicles:delete', id),
    utilization:       ()              => ipcRenderer.invoke('vehicles:utilization'),
    expiringInsurance: (days?: number) => ipcRenderer.invoke('vehicles:expiringInsurance', days ?? 30),
  },

  // ── Clients ──────────────────────────────────────────────────────────────────
  clients: {
    getAll:           ()           => ipcRenderer.invoke('clients:getAll'),
    getById:          (id: string) => ipcRenderer.invoke('clients:getById', id),
    search:           (q: string)  => ipcRenderer.invoke('clients:search', q),
    create:           (input: object)   => ipcRenderer.invoke('clients:create', input),
    update:           (input: object)   => ipcRenderer.invoke('clients:update', input),
    delete:           (id: string)      => ipcRenderer.invoke('clients:delete', id),
    toggleBlacklist:  (id: string, blacklisted: boolean, reason?: string) => ipcRenderer.invoke('clients:toggleBlacklist', id, blacklisted, reason),
    expiringLicenses: (days?: number)   => ipcRenderer.invoke('clients:expiringLicenses', days ?? 30),
  },

  // ── Rentals ──────────────────────────────────────────────────────────────────
  rentals: {
    getAll:        ()              => ipcRenderer.invoke('rentals:getAll'),
    getById:       (id: string)    => ipcRenderer.invoke('rentals:getById', id),
    getByClient:   (cid: string)   => ipcRenderer.invoke('rentals:getByClient', cid),
    create:        (input: object) => ipcRenderer.invoke('rentals:create', input),
    returnVehicle: (id: string, opts: object) => ipcRenderer.invoke('rentals:returnVehicle', id, opts),
    addPayment:    (rentalId: string, amount: number) => ipcRenderer.invoke('rentals:addPayment', rentalId, amount),
    updateOverdue: ()              => ipcRenderer.invoke('rentals:updateOverdue'),
    kpis:          ()              => ipcRenderer.invoke('rentals:kpis'),
  },

  // ── Reservations ─────────────────────────────────────────────────────────────
  reservations: {
    getAll:              ()              => ipcRenderer.invoke('reservations:getAll'),
    getById:             (id: string)    => ipcRenderer.invoke('reservations:getById', id),
    create:              (input: object) => ipcRenderer.invoke('reservations:create', input),
    update:              (input: object) => ipcRenderer.invoke('reservations:update', input),
    cancel:              (id: string)    => ipcRenderer.invoke('reservations:cancel', id),
    checkAvailability:   (vehicleId: string, startDate: string, endDate: string, excludeId?: string) =>
      ipcRenderer.invoke('reservations:checkAvailability', vehicleId, startDate, endDate, excludeId),
  },

  // ── Maintenance ───────────────────────────────────────────────────────────────
  maintenance: {
    getAll:        ()              => ipcRenderer.invoke('maintenance:getAll'),
    getById:       (id: string)    => ipcRenderer.invoke('maintenance:getById', id),
    create:        (input: object) => ipcRenderer.invoke('maintenance:create', input),
    update:        (input: object) => ipcRenderer.invoke('maintenance:update', input),
    delete:        (id: string)    => ipcRenderer.invoke('maintenance:delete', id),
    costByVehicle: ()              => ipcRenderer.invoke('maintenance:costByVehicle'),
  },

  // ── Expenses ──────────────────────────────────────────────────────────────────
  expenses: {
    getAll:     ()                         => ipcRenderer.invoke('expenses:getAll'),
    getById:    (id: string)               => ipcRenderer.invoke('expenses:getById', id),
    getByRange: (from: string, to: string) => ipcRenderer.invoke('expenses:getByRange', from, to),
    create:     (input: object)            => ipcRenderer.invoke('expenses:create', input),
    update:     (input: object)            => ipcRenderer.invoke('expenses:update', input),
    delete:     (id: string)              => ipcRenderer.invoke('expenses:delete', id),
    monthlyPL:  ()                         => ipcRenderer.invoke('expenses:monthlyPL'),
  },

  // ── Operational Costs (unified maintenance + expenses) ──────────────────────
  opcosts: {
    getAll:               ()                               => ipcRenderer.invoke('opcosts:getAll'),
    getByRange:           (from: string, to: string)       => ipcRenderer.invoke('opcosts:getByRange', from, to),
    getCategoryBreakdown: ()                               => ipcRenderer.invoke('opcosts:getCategoryBreakdown'),
    getMonthly:           (months?: number)                => ipcRenderer.invoke('opcosts:getMonthly', months ?? 12),
    create:               (input: object)                  => ipcRenderer.invoke('opcosts:create', input),
    update:               (input: object)                  => ipcRenderer.invoke('opcosts:update', input),
    delete:               (id: string, costType: string)   => ipcRenderer.invoke('opcosts:delete', id, costType),
  },

  // ── Analytics ────────────────────────────────────────────────────────────────
  analytics: {
    dashboard:         ()               => ipcRenderer.invoke('analytics:dashboard'),
    revenueByMonth:    (months?: number) => ipcRenderer.invoke('analytics:revenueByMonth', months ?? 12),
    revenueByCategory: ()               => ipcRenderer.invoke('analytics:revenueByCategory'),
    paymentSplit:      ()               => ipcRenderer.invoke('analytics:paymentSplit'),
    vehicleUtil:       ()               => ipcRenderer.invoke('analytics:vehicleUtil'),
    topClients:        (limit?: number) => ipcRenderer.invoke('analytics:topClients', limit ?? 10),
    alerts:            ()               => ipcRenderer.invoke('analytics:alerts'),
  },

  // ── Backup / Restore ─────────────────────────────────────────────────────────
  backup: {
    create:       (targetDir?: string) => ipcRenderer.invoke('backup:create', targetDir),
    chooseFolder: ()                   => ipcRenderer.invoke('backup:chooseFolder'),
    restore:      (filePath?: string)  => ipcRenderer.invoke('backup:restore', filePath),
  },
  // ── PDF generation (uses Electron native renderer for full Arabic/RTL support) ───
  pdf: {
    /** Render htmlContent to a PDF file; returns the saved file path on success */
    generateFromHtml: (htmlContent: string, filename: string) =>
      ipcRenderer.invoke('pdf:generateFromHtml', htmlContent, filename),
  },

  // ── License / Activation ─────────────────────────────────────────────────────
  license: {
    check:     ()              => ipcRenderer.invoke('license:check'),
    status:    ()              => ipcRenderer.invoke('license:status'),
    machineId: ()              => ipcRenderer.invoke('license:machineId'),
    activate:  (key: string)   => ipcRenderer.invoke('license:activate', key),
    info:      ()              => ipcRenderer.invoke('license:info'),
    revoke:    ()              => ipcRenderer.invoke('license:revoke'),
  },
})
