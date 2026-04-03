import { useState, useEffect, useCallback } from 'react';
import { Bell, AlertTriangle, Shield, Clock, Wrench, RefreshCw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/lib/i18n';

type AlertSeverity = 'critical' | 'warning' | 'info';
type AlertType = 'overdue' | 'expiry_license' | 'expiry_insurance' | 'maintenance';

interface Alert {
  type: AlertType;
  message: string;
  severity: AlertSeverity;
  ref_id?: string;
}

interface Notification {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  read: boolean;
}

const ICON_MAP: Record<AlertType, typeof AlertTriangle> = {
  overdue:          AlertTriangle,
  expiry_license:   Shield,
  expiry_insurance: Shield,
  maintenance:      Wrench,
};

const COLOR_MAP: Record<AlertSeverity, string> = {
  critical: 'text-destructive',
  warning:  'text-yellow-500',
  info:     'text-blue-400',
};

const BG_MAP: Record<AlertSeverity, string> = {
  critical: 'bg-destructive/10',
  warning:  'bg-yellow-500/10',
  info:     'bg-blue-400/10',
};

export default function NotificationDropdown() {
  const { t } = useI18n();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const api = (window as any).electronAPI;
      if (!api?.analytics?.alerts) return;
      const alerts: Alert[] = await api.analytics.alerts();
      setNotifications(
        alerts.map((a, i) => ({
          id: `${a.type}-${a.ref_id ?? i}`,
          type: a.type,
          severity: a.severity,
          message: a.message,
          read: false,
        }))
      );
    } catch (err) {
      console.error('[notifications]', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount, and refresh every 2 minutes
  useEffect(() => {
    fetchAlerts();
    const timer = setInterval(fetchAlerts, 2 * 60 * 1000);
    return () => clearInterval(timer);
  }, [fetchAlerts]);

  // Reload when dropdown opens
  useEffect(() => {
    if (open) fetchAlerts();
  }, [open, fetchAlerts]);

  const markAllRead = () =>
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Bell className="w-5 h-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0 bg-card border-border" align="end">
        {/* Header */}
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground">
            {t('notifications')}
            {notifications.length > 0 && (
              <span className="ml-2 text-xs text-muted-foreground font-normal">
                ({notifications.length})
              </span>
            )}
          </h4>
          <div className="flex items-center gap-1">
            <button
              onClick={fetchAlerts}
              disabled={loading}
              className="p-1 rounded hover:bg-muted/50 transition-colors text-muted-foreground"
              title="تحديث"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-[10px] text-primary hover:underline px-1"
              >
                {t('markAllRead') ?? 'قراءة الكل'}
              </button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="max-h-80 overflow-y-auto">
          {loading && notifications.length === 0 ? (
            <div className="p-4 flex justify-center">
              <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground text-center">
              {t('noNotifications')}
            </p>
          ) : (
            notifications.map((n) => {
              const Icon = ICON_MAP[n.type] ?? Clock;
              return (
                <div
                  key={n.id}
                  className={`flex items-start gap-3 p-3 border-b border-border/50 last:border-0 transition-colors
                    ${n.read ? 'opacity-60' : BG_MAP[n.severity]}`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${COLOR_MAP[n.severity]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground leading-relaxed break-words">
                      {n.message}
                    </p>
                    <p className={`text-[10px] mt-0.5 font-medium ${COLOR_MAP[n.severity]}`}>
                      {n.severity === 'critical' ? '🔴 حرج' :
                       n.severity === 'warning'  ? '🟡 تحذير' : '🔵 تنبيه'}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}