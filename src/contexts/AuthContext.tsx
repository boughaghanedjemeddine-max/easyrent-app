import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'

interface AuthUser {
  username: string
  role: 'admin' | 'staff'
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const SESSION_KEY = 'ff_session'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Restore session from sessionStorage on mount
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as AuthUser
        if (parsed?.username && parsed?.role) {
          setUser(parsed)
        }
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    try {
      const api = (window as Window & { electronAPI?: { auth: { login: (u: string, p: string) => Promise<{ success: boolean; role?: 'admin' | 'staff'; error?: string }> } } }).electronAPI
      if (!api) {
        // Dev fallback: accept admin/admin
        if (username === 'admin' && password === 'admin') {
          const u: AuthUser = { username: 'admin', role: 'admin' }
          setUser(u)
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(u))
          return { success: true }
        }
        return { success: false, error: 'INVALID_CREDENTIALS' }
      }
      const result = await api.auth.login(username, password)
      if (result.success && result.role) {
        const u: AuthUser = { username, role: result.role }
        setUser(u)
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(u))
        return { success: true }
      }
      return { success: false, error: result.error ?? 'INVALID_CREDENTIALS' }
    } catch {
      return { success: false, error: 'CONNECTION_ERROR' }
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    sessionStorage.removeItem(SESSION_KEY)
  }, [])

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
