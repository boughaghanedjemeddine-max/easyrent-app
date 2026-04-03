// Frontend unit tests — pure TypeScript, no Electron, no DOM needed for logic
import { describe, it, expect } from 'vitest';
import { generateFinancialReportHTML } from '@/lib/financial-export';
import type { MonthlyPL, Expense } from '@/data/financial-data';

const months: MonthlyPL[] = [
  { month: '2024-01', income: 150000, expenses: 60000, net: 90000 },
  { month: '2024-02', income: 120000, expenses: 80000, net: 40000 },
];

const expenses: Expense[] = [
  { id: 1, category: 'fuel',        description: 'Tank fill',   amount: 20000, date: '2024-01-05' },
  { id: 2, category: 'maintenance', description: 'Oil change',  amount: 15000, date: '2024-01-15' },
  { id: 3, category: 'insurance',   description: 'Annual ins.', amount: 25000, date: '2024-02-01' },
];

const range = { from: '2024-01-01', to: '2024-02-28' };

describe('generateFinancialReportHTML', () => {
  it('produces RTL HTML for Arabic locale', () => {
    const html = generateFinancialReportHTML(months, expenses, { locale: 'ar', dateRange: range });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('lang="ar"');
    expect(html).toContain('direction: rtl');
    // Arabic labels
    expect(html).toContain('بيان الأرباح والخسائر');
    expect(html).toContain('الملخص الشهري');
    expect(html).toContain('تفاصيل المصاريف');
  });

  it('produces LTR HTML for French locale', () => {
    const html = generateFinancialReportHTML(months, expenses, { locale: 'fr', dateRange: range });
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('lang="fr"');
    expect(html).not.toContain('direction: rtl');
    // French labels
    expect(html).toContain('Compte de Résultat');
    expect(html).toContain('Résumé Mensuel');
    expect(html).toContain('Détail des Dépenses');
  });

  it('produces LTR HTML for English locale', () => {
    const html = generateFinancialReportHTML(months, expenses, { locale: 'en', dateRange: range });
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('lang="en"');
    expect(html).toContain('Profit & Loss Statement');
    expect(html).toContain('Monthly Summary');
    expect(html).toContain('Expense Details');
  });

  it('correctly translates category names by locale', () => {
    const htmlAr = generateFinancialReportHTML(months, expenses, { locale: 'ar', dateRange: range });
    expect(htmlAr).toContain('وقود');
    expect(htmlAr).toContain('صيانة');
    expect(htmlAr).toContain('تأمين');

    const htmlFr = generateFinancialReportHTML(months, expenses, { locale: 'fr', dateRange: range });
    expect(htmlFr).toContain('Carburant');
    expect(htmlFr).toContain('Maintenance');
    expect(htmlFr).toContain('Assurance');

    const htmlEn = generateFinancialReportHTML(months, expenses, { locale: 'en', dateRange: range });
    expect(htmlEn).toContain('Fuel');
    expect(htmlEn).toContain('Insurance');
  });

  it('includes company name in output', () => {
    const html = generateFinancialReportHTML(months, expenses, {
      locale: 'en', dateRange: range, companyName: 'ACME Rentals',
    });
    expect(html).toContain('ACME Rentals');
  });

  it('displays correct net profit totals', () => {
    const totalNet = months.reduce((s, m) => s + m.net, 0); // 130000
    const htmlEn = generateFinancialReportHTML(months, expenses, { locale: 'en', dateRange: range });
    // The total net should appear as a number in the HTML
    const rendered = htmlEn.replace(/,/g, '');
    expect(rendered).toContain('130000');
  });

  it('marks negative net profit rows with red class', () => {
    const lossMonth: MonthlyPL[] = [{ month: '2024-03', income: 10000, expenses: 50000, net: -40000 }];
    const html = generateFinancialReportHTML(lossMonth, [], { locale: 'en', dateRange: range });
    // The loss row should have the 'red' class on the net column
    expect(html).toMatch(/class="num red">.*-40[,\s]*000/);
  });

  it('shows date range in output', () => {
    const html = generateFinancialReportHTML(months, expenses, { locale: 'en', dateRange: range });
    expect(html).toContain('2024-01-01');
    expect(html).toContain('2024-02-28');
  });
});
