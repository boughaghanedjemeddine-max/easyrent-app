import { useState, useEffect } from 'react';
import { KeyRound, Loader2, CheckCircle, AlertTriangle, Shield, Copy, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  onActivated: () => void;
}

export default function ActivationPage({ onActivated }: Props) {
  const [key, setKey] = useState('');
  const [machineId, setMachineId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingId, setLoadingId] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load machine ID on mount
  useEffect(() => {
    const api = (window as any).electronAPI;
    if (api?.license?.machineId) {
      api.license.machineId().then((id: string) => {
        setMachineId(id);
        setLoadingId(false);
      }).catch(() => setLoadingId(false));
    } else {
      setLoadingId(false);
    }
  }, []);

  const handleCopyMachineId = async () => {
    try {
      await navigator.clipboard.writeText(machineId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  // Auto-format: XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
  const handleKeyChange = (raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 32);
    const formatted = cleaned.match(/.{1,4}/g)?.join('-') ?? cleaned;
    setKey(formatted);
    setError('');
  };

  const handleActivate = async () => {
    if (key.replace(/-/g, '').length < 32) {
      setError('يرجى إدخال مفتاح ترخيص كامل (32 حرفاً)');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const api = (window as any).electronAPI;
      const result: { success: boolean; error?: string } = await api.license.activate(key);
      if (result.success) {
        setSuccess(true);
        setTimeout(onActivated, 1200);
      } else {
        setError(result.error ?? 'مفتاح الترخيص غير صالح لهذا الجهاز.');
      }
    } catch {
      setError('حدث خطأ أثناء التحقق من الترخيص.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-8"
      dir="rtl"
    >
      {/* Card */}
      <div className="w-full max-w-md bg-[#1e293b] rounded-2xl border border-[#334155] shadow-2xl p-8">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img src="/icon.png" alt="EasyRent" className="w-16 h-16 rounded-2xl object-contain mb-4 drop-shadow-lg" />
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Easy<span className="text-blue-400">Rent</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">نظام إدارة أسطول السيارات الذكي</p>
        </div>

        {success ? (
          /* Success state */
          <div className="flex flex-col items-center gap-3 py-4">
            <CheckCircle className="w-12 h-12 text-green-400" />
            <p className="text-green-400 font-semibold text-lg">تم تفعيل الترخيص بنجاح!</p>
            <p className="text-slate-400 text-sm">جارٍ تشغيل التطبيق...</p>
            <Loader2 className="w-5 h-5 text-slate-400 animate-spin mt-2" />
          </div>
        ) : (
          /* Activation form */
          <>
            <div className="flex items-center gap-2 mb-6 p-3 rounded-lg bg-blue-600/10 border border-blue-600/20">
              <Shield className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <p className="text-xs text-blue-300">
                يتطلب هذا التطبيق مفتاح ترخيص صالح للتشغيل.
                أرسل رقم تعريف الجهاز إلى THRONE للحصول على مفتاحك.
              </p>
            </div>

            {/* Machine ID Section */}
            <div className="mb-6">
              <Label className="text-slate-300 text-sm mb-1.5 block">
                رقم تعريف الجهاز
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <Monitor className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <div
                    className="pr-10 bg-[#0f172a] border border-[#334155] text-amber-400 rounded-md
                               text-center font-mono tracking-widest text-base py-2.5 px-3
                               select-all cursor-text"
                  >
                    {loadingId ? (
                      <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-500" />
                    ) : (
                      machineId || '—'
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyMachineId}
                  disabled={!machineId}
                  className="h-10 w-10 border-[#334155] bg-[#0f172a] hover:bg-[#1e293b] text-slate-400 hover:text-white"
                  title="نسخ رقم تعريف الجهاز"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5 text-center">
                انسخ هذا الرقم وأرسله إلى THRONE للحصول على مفتاح الترخيص
              </p>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 h-px bg-[#334155]" />
              <span className="text-[10px] text-slate-500 uppercase tracking-widest">ثم أدخل المفتاح</span>
              <div className="flex-1 h-px bg-[#334155]" />
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-slate-300 text-sm mb-1.5 block">
                  مفتاح الترخيص
                </Label>
                <div className="relative">
                  <KeyRound className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={key}
                    onChange={e => handleKeyChange(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleActivate()}
                    placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                    maxLength={39}
                    className="pr-10 bg-[#0f172a] border-[#334155] text-white placeholder:text-slate-600
                               text-center font-mono tracking-widest text-sm focus:border-blue-500
                               focus:ring-blue-500/20"
                    autoFocus
                    spellCheck={false}
                    autoComplete="off"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-900/20 border border-red-800/40">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-300">{error}</p>
                </div>
              )}

              <Button
                onClick={handleActivate}
                disabled={loading || key.replace(/-/g, '').length < 32}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-11"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin ml-2" />جارٍ التحقق...</>
                ) : (
                  'تفعيل الترخيص'
                )}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <p className="mt-6 text-xs text-slate-600">
        © 2026 THRONE · developed by THRONE
      </p>
      <p className="mt-1 text-[10px] text-slate-700">
        للدعم الفني: throne2026@gmail.com
      </p>
    </div>
  );
}
