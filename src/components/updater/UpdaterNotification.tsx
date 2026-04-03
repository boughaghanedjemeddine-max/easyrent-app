import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'

type UpdateState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'

export function UpdaterNotification() {
  const [state, setState] = useState<UpdateState>('idle')
  const [progress, setProgress] = useState(0)
  const [version, setVersion] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [installDialogOpen, setInstallDialogOpen] = useState(false)

  const api = window.electronAPI

  useEffect(() => {
    if (!api) return // Running in browser, skip

    api.onUpdateChecking(() => {
      setState('checking')
    })

    api.onUpdateAvailable((info) => {
      setState('available')
      setVersion((info as { version: string }).version ?? '')
      setDialogOpen(true)
    })

    api.onUpdateNotAvailable(() => {
      setState('not-available')
    })

    api.onUpdateError((msg) => {
      setState('error')
      setErrorMsg(msg)
      toast.error(`خطأ في التحديث: ${msg}`)
    })

    api.onUpdateDownloadProgress((p) => {
      setState('downloading')
      setProgress(Math.floor((p as { percent: number }).percent ?? 0))
    })

    api.onUpdateDownloaded(() => {
      setState('downloaded')
      setInstallDialogOpen(true)
      toast.success('تم تنزيل التحديث! أعد تشغيل التطبيق لتثبيته.')
    })

    return () => {
      api.removeAllListeners('update-checking')
      api.removeAllListeners('update-available')
      api.removeAllListeners('update-not-available')
      api.removeAllListeners('update-error')
      api.removeAllListeners('update-download-progress')
      api.removeAllListeners('update-downloaded')
    }
  }, [api])

  if (!api) return null

  return (
    <>
      {/* Update Available Dialog */}
      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تحديث جديد متاح</AlertDialogTitle>
            <AlertDialogDescription>
              الإصدار <span className="font-bold text-primary">{version}</span> متاح الآن.
              هل تريد تنزيله وتثبيته؟
            </AlertDialogDescription>
          </AlertDialogHeader>

          {state === 'downloading' && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">جارٍ التنزيل... {progress}%</p>
              <Progress value={progress} />
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel>لاحقاً</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                api.downloadUpdate()
                setState('downloading')
              }}
              disabled={state === 'downloading'}
            >
              {state === 'downloading' ? 'جارٍ التنزيل...' : 'تنزيل وتثبيت'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Install Ready Dialog */}
      <AlertDialog open={installDialogOpen} onOpenChange={setInstallDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>التحديث جاهز للتثبيت</AlertDialogTitle>
            <AlertDialogDescription>
              تم تنزيل التحديث بنجاح. يرجى إعادة تشغيل التطبيق لإكمال التثبيت.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>لاحقاً</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                api.installUpdate()
              }}
            >
              إعادة التشغيل والتثبيت
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
