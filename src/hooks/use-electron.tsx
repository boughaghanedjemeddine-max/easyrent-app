import { useEffect, useState } from 'react'

/**
 * Hook for interacting with Electron APIs.
 * Returns `null` for all values when running in a browser.
 */
export function useElectron() {
  const [appVersion, setAppVersion] = useState<string | null>(null)
  const [platform, setPlatform] = useState<string | null>(null)
  const isElectron = typeof window !== 'undefined' && !!window.electronAPI

  useEffect(() => {
    if (!window.electronAPI) return
    window.electronAPI.getAppVersion().then(setAppVersion)
    window.electronAPI.getPlatform().then(setPlatform)
  }, [])

  return {
    isElectron,
    appVersion,
    platform,
    api: window.electronAPI,
    isWindows: platform === 'win32',
    isMac: platform === 'darwin',
    isLinux: platform === 'linux',
  }
}
