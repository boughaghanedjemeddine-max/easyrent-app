import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { TrendingUp, TrendingDown, DollarSign, Receipt, FileDown, FileSpreadsheet, CalendarIcon, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { exportPLtoPDF, exportPLtoExcel, generateFinancialReportHTML } from '@/lib/financial-export';
import { toast } from 'sonner';
import { useMonthlyPL, useExpenses } from '@/hooks/useExpenses';
import { useOperationalCosts } from '@/hooks/useOperationalCosts';

const CAT_COLORS: Record<string, string> = {
  maintenance: 'hsl(0,72%,51%)', fuel: 'hsl(38,92%,50%)', insurance: 'hsl(210,100%,56%)',
  rent: 'hsl(152,69%,41%)', salaries: 'hsl(280,65%,60%)', taxes: 'hsl(200,60%,50%)', misc: 'hsl(340,60%,50%)',
  // maintenance sub-types get the maintenance color
  'Oil Change': 'hsl(0,72%,51%)', 'Tire Replacement': 'hsl(0,72%,51%)',
  'Brake Service': 'hsl(10,80%,50%)', 'Engine Service': 'hsl(20,80%,45%)',
  'Body Repair': 'hsl(30,75%,45%)', Electrical: 'hsl(0,65%,55%)',
  'AC Service': 'hsl(0,60%,50%)', Inspection: 'hsl(0,70%,48%)',
};

// Aggregate maintenance by merged 'maintenance' key for the pie chart
const MAINT_COLOR = CAT_COLORS['maintenance'];

export default function Financial() {
  const { t, currency, dir, locale } = useI18n();
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const { data: rawPL = [] } = useMonthlyPL();
  const { data: rawExpenses = [] } = useExpenses();
  const { data: allOpCosts = [] } = useOperationalCosts();

  // Normalize PL data to { month, income, expenses, net } for charts + export
  const monthlyPL = rawPL.map(d => ({ month: d.month.slice(0, 7), income: d.revenue, expenses: d.expenses, net: d.profit }));

  // Filter ALL operational costs (expenses + maintenance) by date for pie chart & table
  const filteredOpCosts = useMemo(() => {
    return allOpCosts.filter(c => {
      const d = new Date(c.date);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [allOpCosts, dateFrom, dateTo]);

  // Keep filteredExpenses for backward-compat (export functions)
  const filteredExpenses = useMemo(() => {
    return rawExpenses.filter((e) => {
      const d = new Date(e.date);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [rawExpenses, dateFrom, dateTo]);

  // Filter monthly PL by date
  const filteredMonthlyPL = useMemo(() => {
    if (!dateFrom && !dateTo) return monthlyPL;
    return monthlyPL.filter(m => {
      const fromStr = dateFrom ? format(dateFrom, 'yyyy-MM') : null;
      const toStr = dateTo ? format(dateTo, 'yyyy-MM') : null;
      if (fromStr && m.month < fromStr) return false;
      if (toStr && m.month > toStr) return false;
      return true;
    });
  }, [monthlyPL, dateFrom, dateTo]);

  const currentMonth = filteredMonthlyPL[filteredMonthlyPL.length - 1] ?? { income: 0, expenses: 0, net: 0 };
  const totalIncome = currentMonth.income;
  const totalExpenses_ = currentMonth.expenses;
  const netProfit = currentMonth.net;
  const profitMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : '0';

  // Expense category breakdown — includes BOTH expenses + maintenance costs
  const expenseCategoryData = useMemo(() => {
    const map = new Map<string, number>();
    // Aggregate expenses by their category
    filteredOpCosts
      .filter(c => c.cost_type === 'expense')
      .forEach(c => map.set(c.category, (map.get(c.category) ?? 0) + c.amount));
    // Aggregate all maintenance as one 'maintenance' slice
    const maintTotal = filteredOpCosts
      .filter(c => c.cost_type === 'maintenance')
      .reduce((s, c) => s + c.amount, 0);
    if (maintTotal > 0) map.set('maintenance', (map.get('maintenance') ?? 0) + maintTotal);
    return Array.from(map.entries()).map(([cat, val]) => ({
      name: cat, value: val, fill: CAT_COLORS[cat] ?? MAINT_COLOR,
    }));
  }, [filteredOpCosts]);

  // Normalize for export
  const exportExpenses = filteredExpenses.map(e => ({ id: String(e.id), category: e.category as any, description: e.description ?? e.category, amount: e.amount, date: e.date }));

  const handleExportPDF = async () => {
    const range = { from: dateFrom ? format(dateFrom, 'yyyy-MM-dd') : '', to: dateTo ? format(dateTo, 'yyyy-MM-dd') : '' };
    if (!window.electronAPI?.pdf) {
      toast.error('PDF generation not available');
      return;
    }
    const html = generateFinancialReportHTML(filteredMonthlyPL as any, exportExpenses, { locale, dateRange: range });
    const filename = `PL_Report_${range.from || 'report'}.pdf`;
    const result = await window.electronAPI.pdf.generateFromHtml(html, filename);
    if (result.success) {
      toast.success(locale === 'ar' ? `تم حفظ التقرير في: ${result.path}` : `Report saved: ${result.path}`);
    } else {
      toast.error(result.error ?? (locale === 'ar' ? 'فشل إنشاء الملف' : 'PDF generation failed'));
    }
  };

  const handleExportExcel = () => {
    exportPLtoExcel(filteredMonthlyPL as any, exportExpenses, { locale, dateRange: { from: dateFrom ? format(dateFrom, 'yyyy-MM-dd') : '', to: dateTo ? format(dateTo, 'yyyy-MM-dd') : '' } });
  };

  const clearFilters = () => { setDateFrom(undefined); setDateTo(undefined); };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('financialTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('financialSubtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportPDF}><FileDown className="w-4 h-4" /> {t('exportPdf')}</Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportExcel}><FileSpreadsheet className="w-4 h-4" /> {t('exportExcel')}</Button>
        </div>
      </div>

      {/* Date Filters */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Filter className="w-4 h-4" />{t('filterByDate')}:</div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("gap-2 text-sm", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon className="w-4 h-4" />{dateFrom ? format(dateFrom, 'yyyy-MM-dd') : t('dateFrom')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>
        <span className="text-muted-foreground">→</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("gap-2 text-sm", !dateTo && "text-muted-foreground")}>
              <CalendarIcon className="w-4 h-4" />{dateTo ? format(dateTo, 'yyyy-MM-dd') : t('dateTo')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>
        {(dateFrom || dateTo) && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground hover:text-foreground">✕ {t('allPeriods')}</Button>
        )}
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="kpi-card">
          <div className="flex items-start justify-between">
            <div><p className="text-sm text-muted-foreground font-medium">{t('totalIncome')}</p><p className="text-3xl font-bold text-foreground mt-2">{currency(totalIncome)}</p></div>
            <div className="p-3 rounded-xl bg-success/10 text-success"><TrendingUp className="w-6 h-6" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="kpi-card">
          <div className="flex items-start justify-between">
            <div><p className="text-sm text-muted-foreground font-medium">{t('totalExpenses')}</p><p className="text-3xl font-bold text-foreground mt-2">{currency(totalExpenses_)}</p></div>
            <div className="p-3 rounded-xl bg-destructive/10 text-destructive"><TrendingDown className="w-6 h-6" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="kpi-card">
          <div className="flex items-start justify-between">
            <div><p className="text-sm text-muted-foreground font-medium">{t('netProfit')}</p><p className={`text-3xl font-bold mt-2 ${netProfit >= 0 ? 'text-success' : 'text-destructive'}`}>{currency(netProfit)}</p></div>
            <div className="p-3 rounded-xl bg-primary/10 text-primary"><DollarSign className="w-6 h-6" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="kpi-card">
          <div className="flex items-start justify-between">
            <div><p className="text-sm text-muted-foreground font-medium">{t('profitMargin')}</p><p className={`text-3xl font-bold mt-2 ${Number(profitMargin) >= 0 ? 'text-success' : 'text-destructive'}`}>{profitMargin}%</p></div>
            <div className="p-3 rounded-xl bg-warning/10 text-warning"><Receipt className="w-6 h-6" /></div>
          </div>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">{t('incomeVsExpenses')}</CardTitle>
              <p className="text-xs text-muted-foreground">{t('last6Months')}</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={filteredMonthlyPL}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} formatter={(value: number) => currency(value)} />
                  <Line type="monotone" dataKey="income" stroke="hsl(var(--success))" strokeWidth={2.5} dot={{ r: 4 }} name={t('totalIncome')} />
                  <Line type="monotone" dataKey="expenses" stroke="hsl(var(--destructive))" strokeWidth={2.5} dot={{ r: 4 }} name={t('totalExpenses')} />
                  <Legend />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">{t('netProfitTrend')}</CardTitle>
              <p className="text-xs text-muted-foreground">{t('monthlyNetProfit')}</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={filteredMonthlyPL}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} formatter={(value: number) => currency(value)} />
                  <Bar dataKey="net" radius={[6, 6, 0, 0]} name={t('netProfit')}>
                    {filteredMonthlyPL.map((entry, idx) => (
                      <Cell key={idx} fill={entry.net >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Expense Pie + Expense Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="glass-card h-full">
            <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">{t('expenseBreakdown')}</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={expenseCategoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {expenseCategoryData.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} formatter={(value: number) => currency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="lg:col-span-2">
          <Card className="glass-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">{t('recentExpenses')}</CardTitle>
              <p className="text-xs text-muted-foreground">{filteredOpCosts.length} {t('recentExpenses').toLowerCase()}</p>
            </CardHeader>
            <CardContent className="p-0">
              <table className="data-table">
                <thead>
                  <tr><th>{t('date')}</th><th>{t('category')}</th><th>{t('description')}</th><th>{t('amount')}</th></tr>
                </thead>
                <tbody>
                  {filteredOpCosts.map((c) => (
                    <tr key={`${c.cost_type}-${c.id}`}>
                      <td className="text-muted-foreground text-xs">{c.date}</td>
                      <td>
                        <span className={`status-badge ${c.cost_type === 'maintenance' ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground'}`}>
                          {c.category}
                        </span>
                      </td>
                      <td className="text-foreground text-sm">{c.description ?? c.category}</td>
                      <td className="font-medium text-destructive">{currency(c.amount)}</td>
                    </tr>
                  ))}
                  {filteredOpCosts.length === 0 && (
                    <tr><td colSpan={4} className="text-center text-muted-foreground py-8">{t('allPeriods')}</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
