import jsPDF from 'jspdf';
import type { Expense, MonthlyPL } from '@/data/financial-data';

export interface ExportOptions {
  locale: 'ar' | 'en' | 'fr';
  dateRange: { from: string; to: string };
  companyName?: string;
}

const labels = {
  title: { ar: 'بيان الأرباح والخسائر', en: 'Profit & Loss Statement', fr: 'Compte de Résultat' },
  period: { ar: 'الفترة', en: 'Period', fr: 'Période' },
  income: { ar: 'الإيرادات', en: 'Income', fr: 'Revenus' },
  expenses: { ar: 'المصاريف', en: 'Expenses', fr: 'Dépenses' },
  netProfit: { ar: 'صافي الربح', en: 'Net Profit', fr: 'Bénéfice Net' },
  margin: { ar: 'هامش الربح', en: 'Profit Margin', fr: 'Marge Bénéficiaire' },
  month: { ar: 'الشهر', en: 'Month', fr: 'Mois' },
  category: { ar: 'الفئة', en: 'Category', fr: 'Catégorie' },
  description: { ar: 'الوصف', en: 'Description', fr: 'Description' },
  amount: { ar: 'المبلغ', en: 'Amount', fr: 'Montant' },
  date: { ar: 'التاريخ', en: 'Date', fr: 'Date' },
  total: { ar: 'المجموع', en: 'Total', fr: 'Total' },
  expenseDetails: { ar: 'تفاصيل المصاريف', en: 'Expense Details', fr: 'Détail des Dépenses' },
  monthlySummary: { ar: 'الملخص الشهري', en: 'Monthly Summary', fr: 'Résumé Mensuel' },
  currency: { ar: 'د.ج', en: 'DZD', fr: 'DZD' },
  generatedOn: { ar: 'تم إنشاء التقرير في', en: 'Generated on', fr: 'Généré le' },
};

function fmt(amount: number, locale: string): string {
  return `${amount.toLocaleString()} ${labels.currency[locale as keyof typeof labels.currency] || 'DZD'}`;
}

export function exportPLtoPDF(
  monthlyData: MonthlyPL[],
  expensesData: Expense[],
  options: ExportOptions
) {
  const { locale, dateRange } = options;
  const l = (key: keyof typeof labels) => labels[key][locale as keyof (typeof labels)[typeof key]] || labels[key].en;
  const doc = new jsPDF();
  const isRTL = locale === 'ar';
  let y = 20;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(l('title'), 105, 18, { align: 'center' });
  doc.setFontSize(10);
  doc.text(`${l('period')}: ${dateRange.from} → ${dateRange.to}`, 105, 30, { align: 'center' });
  doc.setFontSize(8);
  doc.text(`${l('generatedOn')} ${new Date().toLocaleDateString()}`, 105, 37, { align: 'center' });

  y = 52;
  doc.setTextColor(30, 41, 59);

  // Summary KPIs
  const totalIncome = monthlyData.reduce((s, m) => s + m.income, 0);
  const totalExp = monthlyData.reduce((s, m) => s + m.expenses, 0);
  const net = totalIncome - totalExp;
  const margin = totalIncome > 0 ? ((net / totalIncome) * 100).toFixed(1) : '0';

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, y - 6, 182, 28, 3, 3, 'F');

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(l('income'), 24, y + 2);
  doc.text(l('expenses'), 74, y + 2);
  doc.text(l('netProfit'), 124, y + 2);
  doc.text(l('margin'), 164, y + 2);

  doc.setFontSize(13);
  doc.setTextColor(22, 163, 74);
  doc.text(fmt(totalIncome, locale), 24, y + 14);
  doc.setTextColor(220, 38, 38);
  doc.text(fmt(totalExp, locale), 74, y + 14);
  doc.setTextColor(net >= 0 ? 22 : 220, net >= 0 ? 163 : 38, net >= 0 ? 74 : 38);
  doc.text(fmt(net, locale), 124, y + 14);
  doc.setTextColor(30, 41, 59);
  doc.text(`${margin}%`, 164, y + 14);

  y += 36;

  // Monthly Summary Table
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(l('monthlySummary'), 14, y);
  y += 8;

  // Table header
  doc.setFillColor(226, 232, 240);
  doc.rect(14, y - 5, 182, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(l('month'), 18, y);
  doc.text(l('income'), 65, y);
  doc.text(l('expenses'), 110, y);
  doc.text(l('netProfit'), 155, y);
  y += 6;

  doc.setTextColor(30, 41, 59);
  monthlyData.forEach((m) => {
    doc.setFontSize(9);
    doc.text(m.month, 18, y);
    doc.text(fmt(m.income, locale), 65, y);
    doc.text(fmt(m.expenses, locale), 110, y);
    doc.setTextColor(m.net >= 0 ? 22 : 220, m.net >= 0 ? 163 : 38, m.net >= 0 ? 74 : 38);
    doc.text(fmt(m.net, locale), 155, y);
    doc.setTextColor(30, 41, 59);
    y += 7;
  });

  y += 10;

  // Expense Details
  if (y > 240) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(l('expenseDetails'), 14, y);
  y += 8;

  doc.setFillColor(226, 232, 240);
  doc.rect(14, y - 5, 182, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(l('date'), 18, y);
  doc.text(l('category'), 52, y);
  doc.text(l('description'), 90, y);
  doc.text(l('amount'), 160, y);
  y += 6;

  doc.setTextColor(30, 41, 59);
  expensesData.forEach((e) => {
    if (y > 275) { doc.addPage(); y = 20; }
    doc.text(e.date, 18, y);
    doc.text(e.category, 52, y);
    doc.text(e.description.substring(0, 35), 90, y);
    doc.setTextColor(220, 38, 38);
    doc.text(fmt(e.amount, locale), 160, y);
    doc.setTextColor(30, 41, 59);
    y += 7;
  });

  // Total
  y += 3;
  doc.setDrawColor(148, 163, 184);
  doc.line(14, y - 3, 196, y - 3);
  doc.setFontSize(10);
  doc.text(l('total'), 90, y + 2);
  doc.setTextColor(220, 38, 38);
  const expTotal = expensesData.reduce((s, e) => s + e.amount, 0);
  doc.text(fmt(expTotal, locale), 160, y + 2);

  doc.save(`PL_Report_${dateRange.from}_${dateRange.to}.pdf`);
}

export function exportPLtoExcel(
  monthlyData: MonthlyPL[],
  expensesData: Expense[],
  options: ExportOptions
) {
  import('xlsx').then((XLSX) => {
    const wb = XLSX.utils.book_new();
    const l = (key: keyof typeof labels) => labels[key][options.locale as keyof (typeof labels)[typeof key]] || labels[key].en;

    // Monthly P&L sheet
    const plRows = monthlyData.map((m) => ({
      [l('month')]: m.month,
      [l('income')]: m.income,
      [l('expenses')]: m.expenses,
      [l('netProfit')]: m.net,
      [l('margin')]: m.income > 0 ? `${((m.net / m.income) * 100).toFixed(1)}%` : '0%',
    }));

    const totalIncome = monthlyData.reduce((s, m) => s + m.income, 0);
    const totalExp = monthlyData.reduce((s, m) => s + m.expenses, 0);
    plRows.push({
      [l('month')]: l('total'),
      [l('income')]: totalIncome,
      [l('expenses')]: totalExp,
      [l('netProfit')]: totalIncome - totalExp,
      [l('margin')]: totalIncome > 0 ? `${(((totalIncome - totalExp) / totalIncome) * 100).toFixed(1)}%` : '0%',
    });

    const ws1 = XLSX.utils.json_to_sheet(plRows);
    ws1['!cols'] = [{ wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws1, l('monthlySummary'));

    // Expenses sheet
    const expRows = expensesData.map((e) => ({
      [l('date')]: e.date,
      [l('category')]: e.category,
      [l('description')]: e.description,
      [l('amount')]: e.amount,
    }));
    expRows.push({
      [l('date')]: '',
      [l('category')]: '',
      [l('description')]: l('total'),
      [l('amount')]: expensesData.reduce((s, e) => s + e.amount, 0),
    });

    const ws2 = XLSX.utils.json_to_sheet(expRows);
    ws2['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 40 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, ws2, l('expenseDetails'));

    XLSX.writeFile(wb, `PL_Report_${options.dateRange.from}_${options.dateRange.to}.xlsx`);
  });
}

// ─── Multi-locale HTML PDF (via Electron printToPDF — Chromium text shaping) ──

const CATEGORY_LABELS: Record<string, Record<string, string>> = {
  maintenance: { ar: 'صيانة',   en: 'Maintenance', fr: 'Maintenance' },
  fuel:        { ar: 'وقود',    en: 'Fuel',         fr: 'Carburant'   },
  insurance:   { ar: 'تأمين',   en: 'Insurance',    fr: 'Assurance'   },
  rent:        { ar: 'إيجار',   en: 'Rent',         fr: 'Loyer'       },
  salaries:    { ar: 'رواتب',   en: 'Salaries',     fr: 'Salaires'    },
  taxes:       { ar: 'ضرائب',   en: 'Taxes',        fr: 'Impôts'      },
  misc:        { ar: 'متنوع',   en: 'Misc',         fr: 'Divers'      },
};

/** @deprecated kept for legacy callers; use generateFinancialReportHTML instead */
function arFmt(n: number, currency = 'د.ج'): string {
  return `${n.toLocaleString('ar-DZ')} ${currency}`;
}

function localeFmt(n: number, locale: string): string {
  const localeMap: Record<string, string> = { ar: 'ar-DZ', en: 'en-US', fr: 'fr-DZ' };
  const currencyLabel: Record<string, string> = { ar: 'د.ج', en: 'DZD', fr: 'DZD' };
  return `${n.toLocaleString(localeMap[locale] ?? 'en-US')} ${currencyLabel[locale] ?? 'DZD'}`;
}

export function generateFinancialReportHTML(
  monthlyData: MonthlyPL[],
  expensesData: Expense[],
  options: ExportOptions
): string {
  const { locale, dateRange, companyName = 'EasyRent' } = options;
  const l = (key: keyof typeof labels): string =>
    (labels[key] as Record<string, string>)[locale] ?? (labels[key] as Record<string, string>).en;

  const isRTL      = locale === 'ar';
  const dir        = isRTL ? 'rtl' : 'ltr';
  const textAlign  = isRTL ? 'right' : 'left';
  const numAlign   = isRTL ? 'left'  : 'right';
  const fontFace   = isRTL
    ? `'Segoe UI', Tahoma, Arial, sans-serif`
    : `'Segoe UI', Arial, sans-serif`;

  const totalIncome = monthlyData.reduce((s, m) => s + m.income, 0);
  const totalExp    = monthlyData.reduce((s, m) => s + m.expenses, 0);
  const netProfit   = totalIncome - totalExp;
  const margin      = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : '0';
  const expTotal    = expensesData.reduce((s, e) => s + e.amount, 0);

  const todayLocale = isRTL ? 'ar-DZ' : locale === 'fr' ? 'fr-FR' : 'en-US';
  const today = new Date().toLocaleDateString(todayLocale, { year: 'numeric', month: 'long', day: 'numeric' });

  const catLabel = (cat: string) =>
    (CATEGORY_LABELS[cat]?.[locale] ?? CATEGORY_LABELS[cat]?.en) || cat;

  const monthRows = monthlyData.map(m => `
    <tr>
      <td>${m.month}</td>
      <td class="num green">${localeFmt(m.income, locale)}</td>
      <td class="num red">${localeFmt(m.expenses, locale)}</td>
      <td class="num ${m.net >= 0 ? 'green' : 'red'}">${localeFmt(m.net, locale)}</td>
      <td class="num">${m.income > 0 ? ((m.net / m.income) * 100).toFixed(1) + '%' : '-'}</td>
    </tr>`).join('');

  const expRows = expensesData.map(e => `
    <tr>
      <td>${e.date}</td>
      <td>${catLabel(e.category)}</td>
      <td>${e.description}</td>
      <td class="num red">${localeFmt(e.amount, locale)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="UTF-8">
<title>${l('title')}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ${fontFace};
    font-size: 12px;
    color: #1a2030;
    direction: ${dir};
    background: #fff;
  }
  .header {
    background: #0f172a;
    color: #fff;
    padding: 20px 28px 16px;
  }
  .header h1 { font-size: 20px; font-weight: 700; }
  .header p  { font-size: 10px; color: #94a3b8; margin-top: 3px; }
  .title-block {
    text-align: center;
    padding: 16px 28px 10px;
    border-bottom: 1px solid #e2e8f0;
  }
  .title-block h2 { font-size: 17px; font-weight: 700; }
  .title-block .meta { font-size: 10px; color: #64748b; margin-top: 3px; }
  .kpi-row {
    display: flex;
    gap: 12px;
    padding: 16px 28px;
  }
  .kpi {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 14px;
  }
  .kpi .kpi-label { font-size: 10px; color: #64748b; }
  .kpi .kpi-value { font-size: 15px; font-weight: 700; margin-top: 3px; }
  .kpi.green .kpi-value { color: #16a34a; }
  .kpi.red   .kpi-value { color: #dc2626; }
  .kpi.blue  .kpi-value { color: #2563eb; }
  .content { padding: 0 28px 20px; }
  .section-title {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
    font-size: 13px;
    padding: 7px 12px;
    border-radius: 4px;
    margin: 16px 0 8px;
  }
  table { width: 100%; border-collapse: collapse; }
  th {
    background: #e2e8f0;
    color: #475569;
    font-size: 10px;
    font-weight: 600;
    padding: 6px 10px;
    text-align: ${textAlign};
  }
  td {
    padding: 6px 10px;
    font-size: 11px;
    border-bottom: 1px solid #f1f5f9;
    text-align: ${textAlign};
    page-break-inside: avoid;
  }
  tr:last-child td { border-bottom: none; }
  .num { text-align: ${numAlign}; direction: ltr; }
  .green { color: #16a34a; }
  .red   { color: #dc2626; }
  .total-row td { font-weight: 700; background: #f8fafc; }
  .footer {
    background: #0f172a;
    color: #94a3b8;
    font-size: 9px;
    text-align: center;
    padding: 9px 28px;
    margin-top: 20px;
  }
  @media print {
    .header, .footer, th, .kpi { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    tr { page-break-inside: avoid; }
  }
</style>
</head>
<body>
  <div class="header">
    <h1>${companyName}</h1>
    <p>${l('generatedOn')}: ${today}</p>
  </div>

  <div class="title-block">
    <h2>${l('title')}</h2>
    <div class="meta">${l('period')}: ${dateRange.from || '—'} → ${dateRange.to || '—'}</div>
  </div>

  <div class="kpi-row">
    <div class="kpi green">
      <div class="kpi-label">${l('income')}</div>
      <div class="kpi-value">${localeFmt(totalIncome, locale)}</div>
    </div>
    <div class="kpi red">
      <div class="kpi-label">${l('expenses')}</div>
      <div class="kpi-value">${localeFmt(totalExp, locale)}</div>
    </div>
    <div class="kpi ${netProfit >= 0 ? 'green' : 'red'}">
      <div class="kpi-label">${l('netProfit')}</div>
      <div class="kpi-value">${localeFmt(netProfit, locale)}</div>
    </div>
    <div class="kpi blue">
      <div class="kpi-label">${l('margin')}</div>
      <div class="kpi-value">${margin}%</div>
    </div>
  </div>

  <div class="content">
    <div class="section-title">${l('monthlySummary')}</div>
    <table>
      <thead>
        <tr>
          <th>${l('month')}</th>
          <th>${l('income')}</th>
          <th>${l('expenses')}</th>
          <th>${l('netProfit')}</th>
          <th>${l('margin')}</th>
        </tr>
      </thead>
      <tbody>
        ${monthRows}
        <tr class="total-row">
          <td>${l('total')}</td>
          <td class="num green">${localeFmt(totalIncome, locale)}</td>
          <td class="num red">${localeFmt(totalExp, locale)}</td>
          <td class="num ${netProfit >= 0 ? 'green' : 'red'}">${localeFmt(netProfit, locale)}</td>
          <td class="num">${margin}%</td>
        </tr>
      </tbody>
    </table>

    <div class="section-title">${l('expenseDetails')}</div>
    <table>
      <thead>
        <tr>
          <th>${l('date')}</th>
          <th>${l('category')}</th>
          <th>${l('description')}</th>
          <th>${l('amount')}</th>
        </tr>
      </thead>
      <tbody>
        ${expRows}
        <tr class="total-row">
          <td colspan="3">${l('total')}</td>
          <td class="num red">${localeFmt(expTotal, locale)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="footer">
    ${companyName} — ${l('generatedOn')}: ${today}
  </div>
</body>
</html>`;
}
