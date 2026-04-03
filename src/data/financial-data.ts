export interface Expense {
  id: string;
  category: 'maintenance' | 'fuel' | 'insurance' | 'rent' | 'salaries' | 'taxes' | 'misc';
  description: string;
  amount: number;
  date: string;
}

export interface MonthlyPL {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

export const expenses: Expense[] = [
  { id: 'e1', category: 'maintenance', description: 'Renault Clio – Oil change & filters', amount: 12000, date: '2026-02-05' },
  { id: 'e2', category: 'fuel', description: 'Fleet fuel – Week 1', amount: 25000, date: '2026-02-07' },
  { id: 'e3', category: 'insurance', description: 'Toyota Corolla – Annual insurance', amount: 45000, date: '2026-02-01' },
  { id: 'e4', category: 'rent', description: 'Office & parking lot rent', amount: 80000, date: '2026-02-01' },
  { id: 'e5', category: 'salaries', description: 'Staff salaries – February', amount: 180000, date: '2026-02-25' },
  { id: 'e6', category: 'taxes', description: 'Monthly tax payment', amount: 35000, date: '2026-02-15' },
  { id: 'e7', category: 'misc', description: 'Office supplies & cleaning', amount: 8000, date: '2026-02-10' },
  { id: 'e8', category: 'maintenance', description: 'Dacia Logan – Brake pads', amount: 15000, date: '2026-02-12' },
  { id: 'e9', category: 'fuel', description: 'Fleet fuel – Week 2', amount: 22000, date: '2026-02-14' },
  { id: 'e10', category: 'insurance', description: 'Hyundai Tucson – Insurance renewal', amount: 52000, date: '2026-02-18' },
];

export const monthlyPL: MonthlyPL[] = [
  { month: 'Sep', income: 420000, expenses: 310000, net: 110000 },
  { month: 'Oct', income: 530000, expenses: 340000, net: 190000 },
  { month: 'Nov', income: 480000, expenses: 360000, net: 120000 },
  { month: 'Dec', income: 620000, expenses: 380000, net: 240000 },
  { month: 'Jan', income: 560000, expenses: 350000, net: 210000 },
  { month: 'Feb', income: 390000, expenses: 474000, net: -84000 },
];

export const expenseCategoryData = [
  { name: 'Maintenance', nameAr: 'الصيانة', nameFr: 'Maintenance', value: 27000, fill: 'hsl(0, 72%, 51%)' },
  { name: 'Fuel', nameAr: 'الوقود', nameFr: 'Carburant', value: 47000, fill: 'hsl(38, 92%, 50%)' },
  { name: 'Insurance', nameAr: 'التأمين', nameFr: 'Assurance', value: 97000, fill: 'hsl(210, 100%, 56%)' },
  { name: 'Rent', nameAr: 'الإيجار', nameFr: 'Loyer', value: 80000, fill: 'hsl(152, 69%, 41%)' },
  { name: 'Salaries', nameAr: 'الرواتب', nameFr: 'Salaires', value: 180000, fill: 'hsl(280, 65%, 60%)' },
  { name: 'Taxes', nameAr: 'الضرائب', nameFr: 'Impôts', value: 35000, fill: 'hsl(200, 60%, 50%)' },
  { name: 'Misc', nameAr: 'متنوع', nameFr: 'Divers', value: 8000, fill: 'hsl(340, 60%, 50%)' },
];
