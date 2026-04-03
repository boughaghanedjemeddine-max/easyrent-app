import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, Shield, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useI18n } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function LoginPage() {
  const { login } = useAuth()
  const { t, dir, locale } = useI18n()

  const [username, setUsername]       = useState('')
  const [password, setPassword]       = useState('')
  const [showPwd, setShowPwd]         = useState(false)
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState<string | null>(null)
  const [shake, setShake]             = useState(false)
  const [countdown, setCountdown]     = useState(0)
  const countdownRef                  = useRef<ReturnType<typeof setInterval> | null>(null)

  // Clear error when user types
  useEffect(() => { setError(null) }, [username, password])

  // Cleanup countdown interval on unmount
  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current) }, [])

  function startCountdown(seconds: number) {
    setCountdown(seconds)
    if (countdownRef.current) clearInterval(countdownRef.current)
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(countdownRef.current!); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim() || !password || countdown > 0) return

    setLoading(true)
    setError(null)

    const result = await login(username.trim(), password)
    setLoading(false)

    if (!result.success) {
      let msg: string
      if (result.error === 'LOCKED_OUT') {
        const secs = result.remainingSeconds ?? 300
        startCountdown(secs)
        msg = t('loginErrorLocked').replace('{N}', String(secs))
      } else if (result.error === 'INVALID_CREDENTIALS') {
        msg = t('loginErrorInvalid')
      } else if (result.error === 'NO_CREDENTIALS') {
        msg = t('loginErrorNoCredentials')
      } else if (result.error === 'CONNECTION_ERROR') {
        msg = t('loginErrorConnection')
      } else {
        msg = t('loginUnexpected')
      }
      setError(msg)
      setShake(true)
      setTimeout(() => setShake(false), 500)
    }
  }

  // Keep lockout error message in sync with live countdown
  useEffect(() => {
    if (countdown > 0) {
      setError(t('loginErrorLocked').replace('{N}', String(countdown)))
    } else if (countdown === 0 && error?.includes('{N}' ) === false && countdownRef.current === null) {
      // countdown just expired — clear error so user can try again
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, locale])

  const isLocked = countdown > 0

  return (
    <div
      dir={dir}
      className="min-h-screen bg-background flex items-center justify-center p-4"
      style={{ fontFamily: "'Cairo', 'Inter', sans-serif" }}
    >
      {/* Ambient background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-accent/5 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative w-full max-w-md"
      >
        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">

          {/* Top accent stripe */}
          <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" />

          <div className="p-8">
            {/* Logo + App name */}
            <div className="flex flex-col items-center gap-3 mb-8">
              <img src="/icon.png" alt="EasyRent" className="w-16 h-16 rounded-2xl object-contain drop-shadow-lg" />
              <div className="text-center">
                <h1 className="text-2xl font-bold text-foreground tracking-wide">EasyRent</h1>
                <p className="text-sm text-muted-foreground mt-1">{t('appSubtitle')}</p>
              </div>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 h-px bg-border" />
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Shield className="w-3.5 h-3.5" />
                {t('login')}
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Form */}
            <motion.form
              onSubmit={handleSubmit}
              animate={shake ? { x: [-8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-5"
            >
              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium">{t('username')}</Label>
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder={t('usernamePlaceholder')}
                  disabled={loading || isLocked}
                  className="h-11"
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">{t('password')}</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={t('passwordPlaceholder')}
                    disabled={loading || isLocked}
                    className={`h-11 ${dir === 'rtl' ? 'pl-10' : 'pr-10'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(v => !v)}
                    tabIndex={-1}
                    className={`absolute ${dir === 'rtl' ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors`}
                    aria-label={showPwd ? t('hidePassword') : t('showPassword')}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {/* Submit */}
              <Button
                type="submit"
                disabled={loading || !username.trim() || !password || isLocked}
                className="w-full h-11 text-base font-semibold"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('verifying')}
                  </span>
                ) : t('loginButton')}
              </Button>
            </motion.form>
          </div>

          {/* Footer */}
          <div className="px-8 pb-6 text-center">
            <p className="text-xs text-muted-foreground">
              EasyRent · {t('localDataNotice')}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
