import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { useTopClients, useVehicleUtilizationAnalytics, useRevenueByCategory, usePaymentSplit, useRevenueByMonth } from '@/hooks/useAnalytics';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';
import { Trophy, Car, TrendingUp, Users } from 'lucide-react';

const COLORS = ['hsl(210,100%,56%)', 'hsl(152,69%,41%)', 'hsl(38,92%,50%)', 'hsl(280,65%,60%)', 'hsl(0,72%,51%)'];

export default function Analytics() {
  const { t, currency, dir } = useI18n();
  const { data: topClients = [] } = useTopClients(10);
  const { data: vehicleUtil = [] } = useVehicleUtilizationAnalytics();
  const { data: categoryRev = [] } = useRevenueByCategory();
  const { data: paymentSplit = [] } = usePaymentSplit();
  const { data: monthlyRev = [] } = useRevenueByMonth(12);

  const catData = categoryRev.map(d => ({ name: d.category, value: d.revenue }));
  const payData = paymentSplit.map(d => ({ name: d.method, value: d.amount }));

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('analyticsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('analyticsSubtitle')}</p>
        </div>
      </div>

      {/* Revenue 12 months */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 mb-5">
        <h3 className="text-base font-semibold text-foreground mb-1">{t('monthlyTrend')} (12 {t('months')})</h3>
        <p className="text-sm text-muted-foreground mb-4">{t('revenueLastMonths')}</p>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={monthlyRev}>
            <defs>
              <linearGradient id="areaGradR" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(210,100%,56%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(210,100%,56%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => currency(v)} />
            <Area type="monotone" dataKey="revenue" stroke="hsl(210,100%,56%)" fill="url(#areaGradR)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Category Breakdown */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4"><TrendingUp className="w-5 h-5 text-primary" /><h3 className="text-base font-semibold text-foreground">{t('revenueByCategory')}</h3></div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={catData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" strokeWidth={0}>
                {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => currency(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Payment Split */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4"><TrendingUp className="w-5 h-5 text-success" /><h3 className="text-base font-semibold text-foreground">{t('paymentMethods')}</h3></div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={payData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" strokeWidth={0}>
                {payData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => currency(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Top 10 Clients */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4"><Trophy className="w-5 h-5 text-warning" /><h3 className="text-base font-semibold text-foreground">{t('topClients')}</h3></div>
          <div className="space-y-3">
            {topClients.map((c, i) => (
              <div key={c.client_id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i < 3 ? 'bg-warning/20 text-warning' : 'bg-muted/40 text-muted-foreground'}`}>{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{c.client_name}</p>
                    <p className="text-xs text-muted-foreground">{c.rental_count} {t('rentals')}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-foreground">{currency(c.total_spent)}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Vehicle Utilization */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4"><Car className="w-5 h-5 text-primary" /><h3 className="text-base font-semibold text-foreground">{t('vehicleUtilization')}</h3></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={vehicleUtil.slice(0, 8).map(d => ({ name: d.vehicle.split(' ').slice(0, 2).join(' '), pct: d.utilization_pct }))} layout="vertical" barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="pct" fill="hsl(210,100%,56%)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Utilization Details Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card overflow-hidden">
        <div className="p-6 pb-0 flex items-center gap-2"><Users className="w-5 h-5 text-primary" /><h3 className="text-base font-semibold text-foreground">{t('vehicleUtilization')} — {t('details')}</h3></div>
        <table className="data-table mt-4">
          <thead>
            <tr><th>{t('vehicle')}</th><th>{t('totalRentals_')}</th><th>{t('totalDays')}</th><th>{t('totalRevenue')}</th><th>{t('utilization')}</th></tr>
          </thead>
          <tbody>
            {vehicleUtil.map((v) => (
              <tr key={v.vehicle_id}>
                <td className="font-medium text-foreground">{v.vehicle}</td>
                <td>{v.rental_count}</td>
                <td>{v.total_days}</td>
                <td className="font-medium text-foreground">{currency(v.revenue)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(v.utilization_pct, 100)}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground w-10 text-right">{v.utilization_pct}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
}

