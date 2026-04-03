import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useRentals } from '@/hooks/useRentals';
import { Loader2 } from 'lucide-react';

export default function RecentRentals() {
  const { t, currency } = useI18n();
  const { data: rentals = [], isLoading } = useRentals();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="glass-card overflow-hidden"
    >
      <div className="p-6 pb-0">
        <h3 className="text-base font-semibold text-foreground">{t('recentRentals')}</h3>
        <p className="text-sm text-muted-foreground">{t('latestActivity')}</p>
      </div>
      <div className="mt-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : rentals.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">لا توجد عقود إيجار</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('client')}</th>
                <th>{t('vehicle')}</th>
                <th>{t('period')}</th>
                <th>{t('status')}</th>
                <th>{t('amount')}</th>
              </tr>
            </thead>
            <tbody>
              {rentals.slice(0, 5).map((r) => (
                <tr key={r.id}>
                  <td className="font-medium text-foreground">{r.client_name}</td>
                  <td>{r.vehicle_name}</td>
                  <td className="text-muted-foreground">{r.start_date} → {r.end_date}</td>
                  <td>
                    <span className={
                      r.status === 'active'    ? 'status-rented' :
                      r.status === 'overdue'   ? 'status-overdue' :
                      r.status === 'completed' ? 'status-available' :
                      'status-maintenance'
                    }>
                      {t(r.status as 'active')}
                    </span>
                  </td>
                  <td className="font-medium text-foreground">{currency(r.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
}
