import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { usePaymentSplit } from '@/hooks/useAnalytics';

const COLORS = ['hsl(152, 69%, 41%)', 'hsl(210, 100%, 56%)', 'hsl(38, 92%, 50%)', 'hsl(280, 65%, 60%)'];

export default function PaymentPieChart() {
  const { t, currency } = useI18n();
  const { data: raw = [] } = usePaymentSplit();
  const paymentMethodData = raw.map(d => ({ name: d.method, value: d.amount }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="glass-card p-6"
    >
      <h3 className="text-base font-semibold text-foreground mb-1">{t('paymentMethods')}</h3>
      <p className="text-sm text-muted-foreground mb-4">{t('distributionBreakdown')}</p>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie data={paymentMethodData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={4} dataKey="value" strokeWidth={0}>
            {paymentMethodData.map((_, index) => (
              <Cell key={index} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'hsl(var(--popover))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--foreground))',
              fontSize: 13,
            }}
            formatter={(value: number) => [`${value}%`, t('share')]}
          />
          <Legend verticalAlign="bottom" iconType="circle" iconSize={8}
            formatter={(value) => <span style={{ color: 'hsl(var(--muted-foreground))', fontSize: 12 }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
