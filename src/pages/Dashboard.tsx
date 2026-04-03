import KpiCard from '@/components/dashboard/KpiCard';
import RevenueChart from '@/components/dashboard/RevenueChart';
import MonthlyTrendChart from '@/components/dashboard/MonthlyTrendChart';
import CategoryPieChart from '@/components/dashboard/CategoryPieChart';
import PaymentPieChart from '@/components/dashboard/PaymentPieChart';
import UtilizationChart from '@/components/dashboard/UtilizationChart';
import RecentRentals from '@/components/dashboard/RecentRentals';
import AlertsPanel from '@/components/dashboard/AlertsPanel';
import QuickActions from '@/components/dashboard/QuickActions';
import { Car, FileText, DollarSign, AlertTriangle, Gauge } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useDashboardKPIs } from '@/hooks/useAnalytics';
import { useSettings } from '@/hooks/useAnalytics';

export default function Dashboard() {
  const { t, dir } = useI18n();
  const { data: kpis } = useDashboardKPIs();
  const { data: settings } = useSettings();
  const currSymbol = settings?.currency_symbol ?? 'د.ج';

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('dashboardTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('dashboardSubtitle')}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <QuickActions />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 mb-8">
        <KpiCard title={t('availableVehicles')} value={kpis?.availableVehicles ?? 0} icon={Car} color="primary" change={0} delay={0} />
        <KpiCard title={t('activeRentals')} value={kpis?.activeRentals ?? 0} icon={FileText} color="success" change={0} delay={100} />
        <KpiCard
          title={t('todayRevenue')}
          value={kpis?.revenueThisMonth ?? 0}
          suffix={` ${currSymbol}`}
          icon={DollarSign}
          color="warning"
          change={kpis && kpis.revenueLastMonth > 0
            ? Math.round(((kpis.revenueThisMonth - kpis.revenueLastMonth) / kpis.revenueLastMonth) * 100)
            : 0}
          delay={200}
        />
        <KpiCard title={t('overdueRentals')} value={kpis?.overdueRentals ?? 0} icon={AlertTriangle} color="destructive" change={0} delay={300} />
        <KpiCard title={t('fleetUtilization')} value={kpis?.fleetUtilizationPct ?? 0} suffix="%" icon={Gauge} color="primary" change={0} delay={400} />
      </div>

      <AlertsPanel />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <RevenueChart />
        <MonthlyTrendChart />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <CategoryPieChart />
        <PaymentPieChart />
        <UtilizationChart />
      </div>

      <RecentRentals />
    </div>
  );
}
