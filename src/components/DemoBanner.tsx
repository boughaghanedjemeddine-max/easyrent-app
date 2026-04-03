import { useState, useEffect } from 'react'
import { X, Monitor } from 'lucide-react'
import { getSessionStats } from '@/services/demo-api'

/**
 * Floating demo banner shown only in web demo mode (no Electron).
 * Professional, non-intrusive — can be dismissed.
 */
export function DemoBanner() {
  const [visible, setVisible] = useState(true)
  const [isDemo, setIsDemo] = useState(false)
  const [sessionChanges, setSessionChanges] = useState(0)

  useEffect(() => {
    const api = (window as any).electronAPI
    if (!api?.getPlatform) return
    api.getPlatform().then((p: string) => {
      if (p === 'web') setIsDemo(true)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isDemo) return
    const update = () => {
      const s = getSessionStats()
      setSessionChanges(s.added + s.modified + s.deleted)
    }
    update()
    const id = setInterval(update, 2000)
    return () => clearInterval(id)
  }, [isDemo])

  if (!isDemo || !visible) return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600/95 to-cyan-600/95 text-white shadow-2xl shadow-blue-900/30 backdrop-blur-md border border-white/10">
        <Monitor className="w-4 h-4 shrink-0 opacity-80" />
        <div className="flex flex-col gap-0.5 text-sm font-medium">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
              </span>
              نسخة تجريبية
            </span>
            {sessionChanges > 0 && (
              <>
                <span className="text-white/50">|</span>
                <span className="text-yellow-300 text-xs">{sessionChanges} تغيير في هذه الجلسة</span>
              </>
            )}
          </div>
          <span className="text-white/60 text-xs">التغييرات تُحذف عند إعادة التحميل</span>
        </div>
        <button
          onClick={() => setVisible(false)}
          className="ml-1 p-0.5 rounded-md hover:bg-white/20 transition-colors"
          aria-label="إغلاق"
        >
          <X className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>
    </div>
  )
}
