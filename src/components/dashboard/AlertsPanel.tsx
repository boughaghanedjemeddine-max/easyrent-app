import { motion } from 'framer-motion';
import { AlertTriangle, Clock, Shield, CalendarCheck, Loader2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useAlerts } from '@/hooks/useAnalytics';

const ICON_MAP = {
  overdue: AlertTriangle,
  expiry_license: Shield,
  expiry_insurance: Shield,
  maintenance: CalendarCheck,
}
const COLOR_MAP = {
  critical: 'text-destructive bg-destructive/10',
  warning:  'text-warning bg-warning/10',
  info:     'text-primary bg-primary/10',
}

export default function AlertsPanel() {
  const { t } = useI18n();
  const { data: alerts = [], isLoading } = useAlerts();

  if (isLoading) return (
    <div className="glass-card p-6 mb-5 flex items-center gap-3">
      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      <span className="text-sm text-muted-foreground">جارٍ تحميل التنبيهات…</span>
    </div>
  );

  if (alerts.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6 mb-5">
      <h3 className="text-base font-semibold text-foreground mb-4">{t('alertsTitle')} ({alerts.length})</h3>
      <div className="space-y-3">
        {alerts.map((alert, i) => {
          const Icon = ICON_MAP[alert.type as keyof typeof ICON_MAP] ?? AlertTriangle;
          const color = COLOR_MAP[alert.severity as keyof typeof COLOR_MAP] ?? COLOR_MAP.info;
          return (
            <motion.div
              key={`${alert.type}-${i}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              className="flex items-start gap-3"
            >
              <div className={`p-2 rounded-lg ${color} flex-shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{alert.message}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}



