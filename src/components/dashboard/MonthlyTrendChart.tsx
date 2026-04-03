import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useRevenueByMonth } from '@/hooks/useAnalytics';

export default function MonthlyTrendChart() {
  const { t, currency } = useI18n();
  const { data: raw = [] } = useRevenueByMonth(6);
  const monthlyRevenue = raw.map(d => ({ month: d.month.slice(5), revenue: d.revenue }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="glass-card p-6"
    >
      <h3 className="text-base font-semibold text-foreground mb-1">{t('monthlyTrend')}</h3>
      <p className="text-sm text-muted-foreground mb-4">{t('revenueLastMonths')}</p>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={monthlyRevenue}>
          <defs>
            <linearGradient id="gradientRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
          <Tooltip
            contentStyle={{
              background: 'hsl(var(--popover))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--foreground))',
              fontSize: 13,
            }}
            formatter={(value: number) => [currency(value), t('revenue')]}
          />
          <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#gradientRevenue)" />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
