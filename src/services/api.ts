/**
 * Thin typed wrapper around window.electronAPI for the renderer process.
 * In web-only mode (no Electron), all calls reject gracefully.
 */

const api = () => {
  if (typeof window !== 'undefined' && window.electronAPI) return window.electronAPI
  throw new Error('Electron API not available')
}

export const authAPI       = () => api().auth
export const settingsAPI   = () => api().settings
export const vehiclesAPI   = () => api().vehicles
export const clientsAPI    = () => api().clients
export const rentalsAPI    = () => api().rentals
export const reservationsAPI = () => api().reservations
export const maintenanceAPI  = () => api().maintenance
export const expensesAPI     = () => api().expenses
export const analyticsAPI    = () => api().analytics
export const backupAPI       = () => api().backup

export const isElectron = () =>
  typeof window !== 'undefined' && !!window.electronAPI
