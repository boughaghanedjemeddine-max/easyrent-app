import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useRevenueByMonth } from '@/hooks/useAnalytics';

export default function RevenueChart() {
  const { t, currency } = useI18n();
  const { data: monthlyData = [] } = useRevenueByMonth(6);

  const chartData = monthlyData.map(d => ({ day: d.month.slice(5), revenue: d.revenue }))
  const total = monthlyData.reduce((s, d) => s + d.revenue, 0)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="glass-card p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-foreground">{t('weeklyRevenue')}</h3>
          <p className="text-sm text-muted-foreground">آخر 6 أشهر</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-foreground">{currency(total)}</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} barSize={32}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
          <Tooltip
            contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))', fontSize: 13 }}
            formatter={(value: number) => [currency(value), t('revenue')]}
          />
          <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
