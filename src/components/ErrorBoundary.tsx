import React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  children: React.ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught error:', error, info.componentStack)
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null })
    // Also do a hard reload so any stale state is cleared
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div
        dir="rtl"
        className="min-h-screen bg-background flex items-center justify-center p-6"
        style={{ fontFamily: "'Cairo', 'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full bg-card border border-border rounded-2xl shadow-xl p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-foreground">حدث خطأ غير متوقع</h1>
            <p className="text-sm text-muted-foreground">
              واجه التطبيق مشكلة. جميع بياناتك محفوظة بأمان.
            </p>
          </div>

          {this.state.error && (
            <details className="text-left">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                تفاصيل الخطأ (للمطور)
              </summary>
              <pre className="mt-2 text-xs text-destructive bg-destructive/5 rounded p-3 overflow-auto max-h-32 text-left direction-ltr">
                {this.state.error.message}
              </pre>
            </details>
          )}

          <Button onClick={this.handleReload} className="w-full gap-2">
            <RefreshCw className="w-4 h-4" />
            إعادة تشغيل التطبيق
          </Button>
        </div>
      </div>
    )
  }
}
