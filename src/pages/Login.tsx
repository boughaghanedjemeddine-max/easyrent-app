import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'اسم المستخدم أو كلمة المرور غير صحيحة',
  NO_CREDENTIALS: 'لم يتم تعيين بيانات الاعتماد',
  CONNECTION_ERROR: 'تعذر الاتصال بقاعدة البيانات',
  IPC_TIMEOUT: 'انتهت مهلة الاتصال — أعد المحاولة',
}

export default function Login() {
  const { login } = useAuth()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Guard: preload bridge not available
  const bridgeMissing = typeof window === 'undefined' || !window.electronAPI

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) return
    setLoading(true)
    setError(null)
    const result = await login(username, password)
    setLoading(false)
    if (!result.success) {
      setError(ERROR_MESSAGES[result.error ?? ''] ?? result.error ?? 'خطأ غير معروف')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      {bridgeMissing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 backdrop-blur">
          <div className="bg-red-950 border border-red-700 text-red-200 rounded-2xl p-8 max-w-sm text-center shadow-2xl">
            <div className="text-4xl mb-3">⚠️</div>
            <h2 className="text-lg font-bold mb-2">تعذّر تحميل جسر الاتصال</h2>
            <p className="text-sm text-red-300">
              لم يتم تحميل preload script بشكل صحيح.<br />
              أغلق التطبيق وأعد تشغيله.
            </p>
          </div>
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img src="/icon.png" alt="EasyRent" className="w-16 h-16 rounded-2xl object-contain mb-4 drop-shadow-2xl" />
          <h1 className="text-3xl font-bold text-white">EasyRent</h1>
          <p className="text-slate-400 mt-1 text-sm">نظام إدارة تأجير السيارات</p>
        </div>

        <Card className="border-slate-700 bg-slate-800/60 backdrop-blur shadow-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-white text-center">تسجيل الدخول</CardTitle>
            <CardDescription className="text-slate-400 text-center text-sm">
              أدخل بياناتك للوصول إلى لوحة التحكم
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-slate-200">اسم المستخدم</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  placeholder="admin"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-200">كلمة المرور</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white pr-10 placeholder:text-slate-400"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="text-red-400 text-sm bg-red-950/40 border border-red-800/50 rounded-lg px-3 py-2"
                >
                  {error}
                </motion.p>
              )}

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium h-11"
                disabled={loading}
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin ml-2" />جارٍ التحقق...</>
                ) : 'دخول'}
              </Button>

              <p className="text-center text-xs text-slate-500 pt-2">
                بيانات الدخول الافتراضية: <span className="text-slate-300 font-mono">admin / admin123</span>
              </p>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
