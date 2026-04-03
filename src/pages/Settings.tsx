import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSettings } from '@/hooks/useAnalytics'
import { useAuth } from '@/contexts/AuthContext'
import { settingsAPI } from '@/services/api'
import { backupAPI } from '@/services/api'
import { useI18n } from '@/lib/i18n'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { Building2, Shield, Database, Save, Download, Upload, RefreshCw, Loader2, KeyRound, Monitor, Copy, CheckCircle, AlertTriangle } from 'lucide-react'
import type { AppSettings } from '@/electron.d'

export default function Settings() {
  const { t } = useI18n()
  const { data: settings, isLoading } = useSettings()
  const { user } = useAuth()
  const qc = useQueryClient()

  const [form, setForm] = useState<Partial<AppSettings>>({})
  const [saving, setSaving] = useState(false)
  const [backingUp, setBackingUp] = useState(false)
  const [restoring, setRestoring] = useState(false)

  // Password change
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [pwdLoading, setPwdLoading] = useState(false)

  // License info
  const [licenseInfo, setLicenseInfo] = useState<{ key: string; activatedAt: string; machineId: string } | null>(null)
  const [machineId, setMachineId] = useState('')
  const [licenseLoading, setLicenseLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [revoking, setRevoking] = useState(false)

  useEffect(() => {
    const api = window.electronAPI
    if (!api?.license) { setLicenseLoading(false); return }
    Promise.all([
      api.license.info(),
      api.license.machineId(),
    ]).then(([info, mid]) => {
      setLicenseInfo(info)
      setMachineId(mid)
    }).finally(() => setLicenseLoading(false))
  }, [])

  const merged = { ...settings, ...form }

  const set = (key: keyof AppSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }))

  const handleSave = async () => {
    setSaving(true)
    try {
      await settingsAPI().update(form)
      qc.invalidateQueries({ queryKey: ['settings'] })
      setForm({})
      toast.success('تم حفظ الإعدادات بنجاح')
    } catch {
      toast.error('فشل حفظ الإعدادات')
    } finally {
      setSaving(false)
    }
  }

  const handleChangePwd = async () => {
    if (newPwd !== confirmPwd) { toast.error('كلمتا المرور غير متطابقتين'); return }
    if (newPwd.length < 6) { toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل'); return }
    setPwdLoading(true)
    try {
      const result = await window.electronAPI!.auth.changePassword(currentPwd, newPwd)
      if (result.success) {
        toast.success('تم تغيير كلمة المرور بنجاح')
        setCurrentPwd(''); setNewPwd(''); setConfirmPwd('')
      } else {
        toast.error(result.error === 'WRONG_PASSWORD' ? 'كلمة المرور الحالية غير صحيحة' : 'فشل تغيير كلمة المرور')
      }
    } finally {
      setPwdLoading(false)
    }
  }

  const handleBackup = async () => {
    setBackingUp(true)
    try {
      const folder = await backupAPI().chooseFolder()
      if (!folder) return
      const result = await backupAPI().create(folder)
      if (result.success) toast.success(`تم حفظ النسخة الاحتياطية:\n${result.path}`)
      else toast.error(`فشل النسخ الاحتياطي: ${result.error}`)
    } finally {
      setBackingUp(false)
    }
  }

  const handleRestore = async () => {
    if (!confirm('سيتم استبدال قاعدة البيانات الحالية. هل أنت متأكد؟')) return
    setRestoring(true)
    try {
      const result = await backupAPI().restore()
      if (result.success) {
        toast.success('تمت الاستعادة بنجاح. سيتم إعادة تحميل البيانات.')
        qc.invalidateQueries()
      } else if (result.error !== 'CANCELLED') {
        toast.error(`فشل الاستعادة: ${result.error}`)
      }
    } finally {
      setRestoring(false)
    }
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="animate-spin w-8 h-8 text-muted-foreground" />
    </div>
  )

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">الإعدادات</h1>
        <p className="text-muted-foreground text-sm mt-1">ضبط إعدادات التطبيق والشركة</p>
      </div>

      <Tabs defaultValue="company">
        <TabsList className="mb-4">
          <TabsTrigger value="company"><Building2 className="w-4 h-4 ml-1" />معلومات الشركة</TabsTrigger>
          <TabsTrigger value="security"><Shield className="w-4 h-4 ml-1" />الأمان</TabsTrigger>
          <TabsTrigger value="backup"><Database className="w-4 h-4 ml-1" />النسخ الاحتياطي</TabsTrigger>
          <TabsTrigger value="license"><KeyRound className="w-4 h-4 ml-1" />الترخيص</TabsTrigger>
        </TabsList>

        {/* Company Settings */}
        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle>معلومات الشركة</CardTitle>
              <CardDescription>ستظهر هذه المعلومات في العقود والتقارير</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>اسم الشركة</Label>
                  <Input value={merged.company_name ?? ''} onChange={set('company_name')} placeholder="Auto Location Pro" />
                </div>
                <div className="space-y-2">
                  <Label>رقم الهاتف</Label>
                  <Input value={merged.company_phone ?? ''} onChange={set('company_phone')} placeholder="+213 21 XX XX XX" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>العنوان</Label>
                  <Input value={merged.company_address ?? ''} onChange={set('company_address')} placeholder="الشارع، المدينة" />
                </div>
                <div className="space-y-2">
                  <Label>العملة</Label>
                  <Input value={merged.currency ?? ''} onChange={set('currency')} placeholder="DZD" />
                </div>
                <div className="space-y-2">
                  <Label>رمز العملة</Label>
                  <Input value={merged.currency_symbol ?? ''} onChange={set('currency_symbol')} placeholder="د.ج" />
                </div>
                <div className="space-y-2">
                  <Label>رسوم التأخير (يومياً)</Label>
                  <Input
                    type="number"
                    value={merged.late_fee_per_day ?? ''}
                    onChange={set('late_fee_per_day')}
                    placeholder="1500"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSave} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  حفظ التغييرات
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>تغيير كلمة المرور</CardTitle>
              <CardDescription>
                الحساب الحالي: <span className="font-mono text-foreground">{settings?.auth_username}</span>
                {' '}({settings?.auth_role === 'admin' ? 'مشرف' : 'موظف'})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-sm">
              <div className="space-y-2">
                <Label>كلمة المرور الحالية</Label>
                <Input type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>كلمة المرور الجديدة</Label>
                <Input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>تأكيد كلمة المرور</Label>
                <Input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} />
              </div>
              <Button onClick={handleChangePwd} disabled={pwdLoading || !currentPwd || !newPwd || !confirmPwd} className="gap-2">
                {pwdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                تغيير كلمة المرور
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backup */}
        <TabsContent value="backup">
          <Card>
            <CardHeader>
              <CardTitle>النسخ الاحتياطي والاستعادة</CardTitle>
              <CardDescription>احتفظ بنسخة احتياطية من بياناتك أو استعد من نسخة سابقة</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 flex-wrap">
                <Button onClick={handleBackup} disabled={backingUp} variant="outline" className="gap-2">
                  {backingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  إنشاء نسخة احتياطية
                </Button>
                <Button onClick={handleRestore} disabled={restoring} variant="outline" className="gap-2 border-amber-500 text-amber-400 hover:bg-amber-950">
                  {restoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  استعادة من نسخة احتياطية
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                ملف قاعدة البيانات: <span className="font-mono">.db</span> — يُنصح بإنشاء نسخة احتياطية يومياً
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* License */}
        <TabsContent value="license">
          <Card>
            <CardHeader>
              <CardTitle>معلومات الترخيص</CardTitle>
              <CardDescription>عرض حالة الترخيص ومعرف الجهاز</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {licenseLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  {/* Status badge */}
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">حالة الترخيص:</span>
                    {licenseInfo ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-600/20 text-green-400 border border-green-600/30">
                        <CheckCircle className="w-3.5 h-3.5" />
                        مفعّل
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-600/20 text-amber-400 border border-amber-600/30">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        غير مفعّل
                      </span>
                    )}
                  </div>

                  {/* Machine ID */}
                  <div className="space-y-1.5">
                    <Label className="text-sm">رقم تعريف الجهاز</Label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-2 bg-muted/50 border border-border rounded-md px-3 py-2">
                        <Monitor className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <span className="font-mono text-sm tracking-widest text-amber-400 select-all">{machineId || '—'}</span>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => {
                          navigator.clipboard.writeText(machineId)
                          setCopied(true)
                          setTimeout(() => setCopied(false), 2000)
                        }}
                        disabled={!machineId}
                      >
                        {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  {/* License details */}
                  {licenseInfo && (
                    <div className="space-y-3 p-4 bg-muted/30 rounded-lg border border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">مفتاح الترخيص</span>
                        <span className="font-mono text-xs tracking-wider text-foreground">{licenseInfo.key}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">تاريخ التفعيل</span>
                        <span className="text-sm text-foreground">
                          {new Date(licenseInfo.activatedAt).toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Revoke */}
                  {licenseInfo && (
                    <div className="pt-2">
                      <Button
                        variant="outline"
                        className="gap-2 border-red-500/50 text-red-400 hover:bg-red-950 hover:text-red-300"
                        disabled={revoking}
                        onClick={async () => {
                          if (!confirm('هل تريد إلغاء تفعيل الترخيص؟ سيتم إغلاق التطبيق وستحتاج إلى إدخال مفتاح جديد.')) return
                          setRevoking(true)
                          try {
                            await window.electronAPI!.license.revoke()
                            toast.success('تم إلغاء التفعيل. سيتم إغلاق التطبيق.')
                            setTimeout(() => window.close(), 1500)
                          } catch {
                            toast.error('فشل إلغاء التفعيل')
                          } finally {
                            setRevoking(false)
                          }
                        }}
                      >
                        {revoking ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                        إلغاء تفعيل الترخيص
                      </Button>
                      <p className="text-[11px] text-muted-foreground mt-2">
                        إلغاء التفعيل سيتطلب إدخال مفتاح ترخيص جديد لاستخدام التطبيق مجدداً
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
