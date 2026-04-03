import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useVehicleUtilizationAnalytics } from '@/hooks/useAnalytics';

export default function UtilizationChart() {
  const { t } = useI18n();
  const { data: raw = [] } = useVehicleUtilizationAnalytics();
  const vehicleUtilization = raw.slice(0, 6).map(d => ({ name: d.vehicle.split(' ').slice(0, 2).join(' '), utilization: d.utilization_pct }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
      className="glass-card p-6"
    >
      <h3 className="text-base font-semibold text-foreground mb-1">{t('vehicleUtilization')}</h3>
      <p className="text-sm text-muted-foreground mb-4">{t('usageRate')}</p>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={vehicleUtilization} layout="vertical" barSize={16}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
          <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} width={70} />
          <Tooltip
            contentStyle={{
              background: 'hsl(var(--popover))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--foreground))',
              fontSize: 13,
            }}
            formatter={(value: number) => [`${value}%`, t('utilization')]}
          />
          <Bar dataKey="utilization" fill="hsl(var(--success))" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
