import { createContext, useContext, useState, ReactNode } from 'react';

export type Locale = 'ar' | 'en' | 'fr';

const translations = {
  // App
  appName: { ar: 'أوتو رنت', en: 'AutoRent', fr: 'AutoRent' },
  appSubtitle: { ar: 'نظام إدارة', en: 'Management System', fr: 'Système de Gestion' },
  searchPlaceholder: { ar: 'بحث عن المركبات، العملاء، الإيجارات...', en: 'Search vehicles, clients, rentals...', fr: 'Rechercher véhicules, clients, locations...' },
  admin: { ar: 'مدير', en: 'Admin', fr: 'Admin' },
  manager: { ar: 'مسؤول', en: 'Manager', fr: 'Gestionnaire' },
  collapse: { ar: 'طي', en: 'Collapse', fr: 'Réduire' },

  // Nav
  navDashboard: { ar: 'لوحة القيادة', en: 'Dashboard', fr: 'Tableau de bord' },
  navVehicles: { ar: 'المركبات', en: 'Vehicles', fr: 'Véhicules' },
  navClients: { ar: 'العملاء', en: 'Clients', fr: 'Clients' },
  navRentals: { ar: 'الإيجارات', en: 'Rentals', fr: 'Locations' },
  navReservations: { ar: 'الحجوزات', en: 'Reservations', fr: 'Réservations' },
  navPayments: { ar: 'المدفوعات', en: 'Payments', fr: 'Paiements' },
  navMaintenance: { ar: 'الصيانة', en: 'Maintenance', fr: 'Maintenance' },
  navOperationalCosts: { ar: 'التكاليف التشغيلية', en: 'Operational Costs', fr: 'Coûts opérationnels' },
  navAnalytics: { ar: 'التحليلات', en: 'Analytics', fr: 'Analytique' },

  // Dashboard
  dashboardTitle: { ar: 'لوحة القيادة', en: 'Dashboard', fr: 'Tableau de bord' },
  dashboardSubtitle: { ar: 'نظرة عامة على عمليات الأسطول', en: 'Overview of your fleet operations', fr: 'Aperçu des opérations de votre flotte' },
  availableVehicles: { ar: 'المركبات المتاحة', en: 'Available Vehicles', fr: 'Véhicules disponibles' },
  activeRentals: { ar: 'الإيجارات النشطة', en: 'Active Rentals', fr: 'Locations actives' },
  todayRevenue: { ar: 'إيرادات اليوم', en: "Today's Revenue", fr: "Revenus d'aujourd'hui" },
  overdueRentals: { ar: 'الإيجارات المتأخرة', en: 'Overdue Rentals', fr: 'Locations en retard' },
  vsLastWeek: { ar: 'مقارنة بالأسبوع الماضي', en: 'vs last week', fr: 'vs semaine dernière' },

  // Charts
  weeklyRevenue: { ar: 'الإيرادات الأسبوعية', en: 'Weekly Revenue', fr: 'Revenus hebdomadaires' },
  dailyBreakdown: { ar: 'تحليل يومي', en: 'Daily breakdown', fr: 'Répartition quotidienne' },
  monthlyTrend: { ar: 'الاتجاه الشهري', en: 'Monthly Trend', fr: 'Tendance mensuelle' },
  revenueLastMonths: { ar: 'الإيرادات خلال 6 أشهر الأخيرة', en: 'Revenue over the last 6 months', fr: 'Revenus des 6 derniers mois' },
  revenueByCategory: { ar: 'الإيرادات حسب الفئة', en: 'Revenue by Category', fr: 'Revenus par catégorie' },
  categoryDistribution: { ar: 'توزيع فئات المركبات', en: 'Vehicle category distribution', fr: 'Distribution par catégorie' },
  paymentMethods: { ar: 'طرق الدفع', en: 'Payment Methods', fr: 'Méthodes de paiement' },
  distributionBreakdown: { ar: 'توزيع المدفوعات', en: 'Distribution breakdown', fr: 'Répartition des paiements' },
  vehicleUtilization: { ar: 'استخدام المركبات', en: 'Vehicle Utilization', fr: 'Utilisation des véhicules' },
  usageRate: { ar: 'نسبة الاستخدام لكل مركبة (%)', en: 'Usage rate per vehicle (%)', fr: "Taux d'utilisation par véhicule (%)" },
  revenue: { ar: 'الإيرادات', en: 'Revenue', fr: 'Revenus' },
  utilization: { ar: 'الاستخدام', en: 'Utilization', fr: 'Utilisation' },
  share: { ar: 'النسبة', en: 'Share', fr: 'Part' },

  // Recent Rentals
  recentRentals: { ar: 'الإيجارات الأخيرة', en: 'Recent Rentals', fr: 'Locations récentes' },
  latestActivity: { ar: 'آخر النشاطات', en: 'Latest activity', fr: 'Activité récente' },

  // Table headers
  client: { ar: 'العميل', en: 'Client', fr: 'Client' },
  vehicle: { ar: 'المركبة', en: 'Vehicle', fr: 'Véhicule' },
  period: { ar: 'الفترة', en: 'Period', fr: 'Période' },
  status: { ar: 'الحالة', en: 'Status', fr: 'Statut' },
  amount: { ar: 'المبلغ', en: 'Amount', fr: 'Montant' },
  total: { ar: 'المجموع', en: 'Total', fr: 'Total' },
  paid: { ar: 'المدفوع', en: 'Paid', fr: 'Payé' },
  balance: { ar: 'الرصيد', en: 'Balance', fr: 'Solde' },
  method: { ar: 'الطريقة', en: 'Method', fr: 'Méthode' },
  contract: { ar: 'العقد', en: 'Contract', fr: 'Contrat' },
  start: { ar: 'البداية', en: 'Start', fr: 'Début' },
  end: { ar: 'النهاية', en: 'End', fr: 'Fin' },
  name: { ar: 'الاسم', en: 'Name', fr: 'Nom' },
  contact: { ar: 'الاتصال', en: 'Contact', fr: 'Contact' },
  license: { ar: 'رخصة القيادة', en: 'License', fr: 'Permis' },
  rentals: { ar: 'الإيجارات', en: 'Rentals', fr: 'Locations' },
  joined: { ar: 'تاريخ الانضمام', en: 'Joined', fr: 'Inscription' },
  date: { ar: 'التاريخ', en: 'Date', fr: 'Date' },
  cost: { ar: 'التكلفة', en: 'Cost', fr: 'Coût' },
  type: { ar: 'النوع', en: 'Type', fr: 'Type' },
  rentalId: { ar: 'رقم الإيجار', en: 'Rental ID', fr: 'ID Location' },

  // Statuses
  active: { ar: 'نشط', en: 'active', fr: 'actif' },
  completed: { ar: 'مكتمل', en: 'completed', fr: 'terminé' },
  overdue: { ar: 'متأخر', en: 'overdue', fr: 'en retard' },
  available: { ar: 'متاح', en: 'available', fr: 'disponible' },
  rented: { ar: 'مؤجر', en: 'rented', fr: 'loué' },
  maintenance: { ar: 'صيانة', en: 'maintenance', fr: 'maintenance' },
  confirmed: { ar: 'مؤكد', en: 'confirmed', fr: 'confirmé' },
  pending: { ar: 'معلق', en: 'pending', fr: 'en attente' },
  cancelled: { ar: 'ملغي', en: 'cancelled', fr: 'annulé' },
  scheduled: { ar: 'مجدول', en: 'scheduled', fr: 'planifié' },
  in_progress: { ar: 'قيد التنفيذ', en: 'in progress', fr: 'en cours' },
  blacklisted: { ar: 'في القائمة السوداء', en: 'Blacklisted', fr: 'Liste noire' },
  partial: { ar: 'جزئي', en: 'Partial', fr: 'Partiel' },

  // Vehicles page
  vehiclesTitle: { ar: 'المركبات', en: 'Vehicles', fr: 'Véhicules' },
  vehiclesInFleet: { ar: 'مركبة في الأسطول', en: 'vehicles in fleet', fr: 'véhicules dans la flotte' },
  addVehicle: { ar: 'إضافة مركبة', en: 'Add Vehicle', fr: 'Ajouter un véhicule' },
  addNewVehicle: { ar: 'إضافة مركبة جديدة', en: 'Add New Vehicle', fr: 'Nouveau véhicule' },
  searchVehicles: { ar: 'بحث عن المركبات...', en: 'Search vehicles...', fr: 'Rechercher véhicules...' },
  brand: { ar: 'العلامة التجارية', en: 'Brand', fr: 'Marque' },
  model: { ar: 'الموديل', en: 'Model', fr: 'Modèle' },
  licensePlate: { ar: 'لوحة الترقيم', en: 'License Plate', fr: "Plaque d'immatriculation" },
  dailyRate: { ar: 'السعر اليومي', en: 'Daily Rate', fr: 'Tarif journalier' },
  saveVehicle: { ar: 'حفظ المركبة', en: 'Save Vehicle', fr: 'Enregistrer' },
  insExp: { ar: 'انتهاء التأمين', en: 'Ins. exp', fr: 'Exp. assurance' },
  perDay: { ar: '/يوم', en: '/day', fr: '/jour' },
  all: { ar: 'الكل', en: 'all', fr: 'tout' },

  // Clients page
  clientsTitle: { ar: 'العملاء', en: 'Clients', fr: 'Clients' },
  registeredClients: { ar: 'عملاء مسجلين', en: 'registered clients', fr: 'clients enregistrés' },
  addClient: { ar: 'إضافة عميل', en: 'Add Client', fr: 'Ajouter un client' },
  addNewClient: { ar: 'إضافة عميل جديد', en: 'Add New Client', fr: 'Nouveau client' },
  searchClients: { ar: 'بحث عن العملاء...', en: 'Search clients...', fr: 'Rechercher clients...' },
  fullName: { ar: 'الاسم الكامل', en: 'Full Name', fr: 'Nom complet' },
  email: { ar: 'البريد الإلكتروني', en: 'Email', fr: 'Email' },
  phone: { ar: 'الهاتف', en: 'Phone', fr: 'Téléphone' },
  licenseNumber: { ar: 'رقم الرخصة', en: 'License Number', fr: 'Numéro de permis' },
  saveClient: { ar: 'حفظ العميل', en: 'Save Client', fr: 'Enregistrer' },

  // Rentals page
  rentalsTitle: { ar: 'الإيجارات', en: 'Rentals', fr: 'Locations' },
  totalRentals: { ar: 'إجمالي الإيجارات', en: 'total rentals', fr: 'locations au total' },
  newRental: { ar: 'إيجار جديد', en: 'New Rental', fr: 'Nouvelle location' },
  createRental: { ar: 'إنشاء إيجار', en: 'Create Rental', fr: 'Créer une location' },
  searchRentals: { ar: 'بحث عن الإيجارات...', en: 'Search rentals...', fr: 'Rechercher locations...' },
  clientName: { ar: 'اسم العميل', en: 'Client Name', fr: 'Nom du client' },
  generateContract: { ar: 'إنشاء عقد', en: 'Generate Contract', fr: 'Générer un contrat' },

  // Reservations page
  reservationsTitle: { ar: 'الحجوزات', en: 'Reservations', fr: 'Réservations' },
  calendarView: { ar: 'عرض التقويم', en: 'Calendar view', fr: 'Vue calendrier' },
  reservations: { ar: 'حجوزات', en: 'reservations', fr: 'réservations' },
  upcomingReservations: { ar: 'الحجوزات القادمة', en: 'Upcoming Reservations', fr: 'Réservations à venir' },

  // Payments page
  paymentsTitle: { ar: 'المدفوعات', en: 'Payments', fr: 'Paiements' },
  paymentsSubtitle: { ar: 'تتبع المدفوعات والفواتير', en: 'Payment tracking & invoices', fr: 'Suivi des paiements et factures' },
  totalCollected: { ar: 'إجمالي المحصل', en: 'Total Collected', fr: 'Total encaissé' },
  outstanding: { ar: 'المستحق', en: 'Outstanding', fr: 'En attente' },
  collectionRate: { ar: 'نسبة التحصيل', en: 'Collection Rate', fr: 'Taux de recouvrement' },
  paymentHistory: { ar: 'سجل المدفوعات', en: 'Payment History', fr: 'Historique des paiements' },
  cash: { ar: 'نقدي', en: 'cash', fr: 'espèces' },
  card: { ar: 'بطاقة', en: 'card', fr: 'carte' },
  transfer: { ar: 'تحويل', en: 'transfer', fr: 'virement' },

  // Maintenance page
  maintenanceTitle: { ar: 'الصيانة', en: 'Maintenance', fr: 'Maintenance' },
  maintenanceSubtitle: { ar: 'صيانة المركبات والإصلاحات', en: 'Vehicle servicing & repairs', fr: 'Entretien et réparations des véhicules' },
  inMaintenance: { ar: 'قيد الصيانة', en: 'In Maintenance', fr: 'En maintenance' },
  totalCostMonth: { ar: 'التكلفة الإجمالية (الشهر)', en: 'Total Cost (Month)', fr: 'Coût total (Mois)' },

  // Operational Costs page
  operationalCostsTitle:    { ar: 'التكاليف التشغيلية', en: 'Operational Costs', fr: 'Coûts opérationnels' },
  operationalCostsSubtitle: { ar: 'الصيانة والمصاريف التشغيلية موحدة', en: 'Unified maintenance & operational expenses', fr: 'Maintenance et dépenses opérationnelles unifiées' },
  allCosts:           { ar: 'جميع التكاليف', en: 'All Costs', fr: 'Tous les coûts' },
  otherExpenses:      { ar: 'مصاريف أخرى', en: 'Other Expenses', fr: 'Autres dépenses' },
  costType:           { ar: 'نوع التكلفة', en: 'Cost Type', fr: 'Type de coût' },
  addCost:            { ar: 'إضافة تكلفة', en: 'Add Cost', fr: 'Ajouter un coût' },
  editCost:           { ar: 'تعديل التكلفة', en: 'Edit Cost', fr: 'Modifier le coût' },
  vendor:             { ar: 'المورد / الميكانيكي', en: 'Vendor / Mechanic', fr: 'Fournisseur' },
  maintenanceCosts:   { ar: 'تكاليف الصيانة', en: 'Maintenance Costs', fr: 'Coûts maintenance' },
  operationalExpenses:{ ar: 'المصاريف التشغيلية', en: 'Operational Expenses', fr: 'Dépenses opérationnelles' },
  totalOperationalCosts:{ ar: 'إجمالي التكاليف', en: 'Total Operational Costs', fr: 'Total des coûts' },
  maintenanceCostPct: { ar: '% من الإيرادات', en: '% of Revenue', fr: '% des revenus' },
  maintenanceVsExpenses: { ar: 'الصيانة مقابل المصاريف', en: 'Maintenance vs Expenses', fr: 'Maintenance vs Dépenses' },
  selectCostType:     { ar: 'اختر نوع التكلفة', en: 'Select cost type', fr: 'Choisir le type' },
  rent:               { ar: 'إيجار', en: 'Rent', fr: 'Loyer' },

  // Analytics page
  analyticsTitle: { ar: 'التحليلات', en: 'Analytics', fr: 'Analytique' },
  analyticsSubtitle: { ar: 'رؤى مفصلة عن أداء الأسطول', en: 'Detailed fleet performance insights', fr: 'Analyses détaillées des performances de la flotte' },

  // Contract modal
  generateContractTitle: { ar: 'إنشاء عقد', en: 'Generate Contract', fr: 'Générer un contrat' },
  template: { ar: 'القالب', en: 'Template', fr: 'Modèle' },
  french: { ar: 'فرنسي', en: 'French', fr: 'Français' },
  arabic: { ar: 'عربي', en: 'Arabic', fr: 'Arabe' },
  preview: { ar: 'معاينة', en: 'Preview', fr: 'Aperçu' },
  downloadPdf: { ar: 'تحميل PDF', en: 'Download PDF', fr: 'Télécharger PDF' },

  // Days
  mon: { ar: 'إثن', en: 'Mon', fr: 'Lun' },
  tue: { ar: 'ثلا', en: 'Tue', fr: 'Mar' },
  wed: { ar: 'أرب', en: 'Wed', fr: 'Mer' },
  thu: { ar: 'خمي', en: 'Thu', fr: 'Jeu' },
  fri: { ar: 'جمع', en: 'Fri', fr: 'Ven' },
  sat: { ar: 'سبت', en: 'Sat', fr: 'Sam' },
  sun: { ar: 'أحد', en: 'Sun', fr: 'Dim' },

  // Financial
  navFinancial: { ar: 'الإدارة المالية', en: 'Financial', fr: 'Finances' },
  navSettings: { ar: 'الإعدادات', en: 'Settings', fr: 'Paramètres' },
  financialTitle: { ar: 'الإدارة المالية', en: 'Financial Management', fr: 'Gestion Financière' },
  financialSubtitle: { ar: 'تتبع الإيرادات والمصاريف والأرباح', en: 'Track income, expenses & profit', fr: 'Suivi des revenus, dépenses et bénéfices' },
  totalIncome: { ar: 'إجمالي الإيرادات', en: 'Total Income', fr: 'Revenus totaux' },
  totalExpenses: { ar: 'إجمالي المصاريف', en: 'Total Expenses', fr: 'Dépenses totales' },
  netProfit: { ar: 'صافي الربح', en: 'Net Profit', fr: 'Bénéfice net' },
  profitMargin: { ar: 'هامش الربح', en: 'Profit Margin', fr: 'Marge bénéficiaire' },
  incomeVsExpenses: { ar: 'الإيرادات مقابل المصاريف', en: 'Income vs Expenses', fr: 'Revenus vs Dépenses' },
  last6Months: { ar: 'آخر 6 أشهر', en: 'Last 6 months', fr: '6 derniers mois' },
  netProfitTrend: { ar: 'اتجاه صافي الربح', en: 'Net Profit Trend', fr: 'Tendance du bénéfice net' },
  monthlyNetProfit: { ar: 'صافي الربح الشهري', en: 'Monthly net profit', fr: 'Bénéfice net mensuel' },
  expenseBreakdown: { ar: 'توزيع المصاريف', en: 'Expense Breakdown', fr: 'Répartition des dépenses' },
  recentExpenses: { ar: 'المصاريف الأخيرة', en: 'Recent Expenses', fr: 'Dépenses récentes' },
  category: { ar: 'الفئة', en: 'Category', fr: 'Catégorie' },
  description: { ar: 'الوصف', en: 'Description', fr: 'Description' },

  // Expense categories
  fuel: { ar: 'الوقود', en: 'Fuel', fr: 'Carburant' },
  insurance: { ar: 'التأمين', en: 'Insurance', fr: 'Assurance' },
  rent_expense: { ar: 'إيجار المكتب', en: 'Rent', fr: 'Loyer' },
  salaries: { ar: 'الرواتب', en: 'Salaries', fr: 'Salaires' },
  taxes: { ar: 'الضرائب', en: 'Taxes', fr: 'Impôts' },
  misc: { ar: 'متنوع', en: 'Miscellaneous', fr: 'Divers' },

  // Alerts
  alertsTitle: { ar: 'التنبيهات', en: 'Alerts', fr: 'Alertes' },
  alertOverdue: { ar: 'إيجار متأخر', en: 'Overdue rental', fr: 'Location en retard' },
  alertInsurance: { ar: 'تأمين قارب على الانتهاء', en: 'Insurance expiring soon', fr: "Assurance expire bientôt" },
  alertReturnToday: { ar: 'إرجاع اليوم', en: 'Return today', fr: "Retour aujourd'hui" },
  alertReservation: { ar: 'حجز قادم', en: 'Upcoming reservation', fr: 'Réservation à venir' },

  // Notifications
  notifications: { ar: 'الإشعارات', en: 'Notifications', fr: 'Notifications' },
  noNotifications: { ar: 'لا توجد إشعارات', en: 'No notifications', fr: 'Aucune notification' },

  // Quick Actions
  newReservation: { ar: 'حجز جديد', en: 'New Reservation', fr: 'Nouvelle réservation' },

  // Fleet
  fleetUtilization: { ar: 'نسبة استخدام الأسطول', en: 'Fleet Utilization', fr: "Taux d'utilisation" },

  // Export
  exportPdf: { ar: 'تصدير PDF', en: 'Export PDF', fr: 'Exporter PDF' },
  exportExcel: { ar: 'تصدير Excel', en: 'Export Excel', fr: 'Exporter Excel' },
  dateFrom: { ar: 'من تاريخ', en: 'From', fr: 'Du' },
  dateTo: { ar: 'إلى تاريخ', en: 'To', fr: 'Au' },
  filterByDate: { ar: 'فلتر حسب التاريخ', en: 'Filter by date', fr: 'Filtrer par date' },
  allPeriods: { ar: 'جميع الفترات', en: 'All periods', fr: 'Toutes les périodes' },

  // Common UI actions
  loading:         { ar: 'جاري التحميل...', en: 'Loading...', fr: 'Chargement...' },
  save:            { ar: 'حفظ', en: 'Save', fr: 'Enregistrer' },
  saving:          { ar: 'جاري الحفظ...', en: 'Saving...', fr: 'Enregistrement...' },
  cancel:          { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' },
  delete:          { ar: 'حذف', en: 'Delete', fr: 'Supprimer' },
  confirmDelete:   { ar: 'تأكيد الحذف', en: 'Confirm Delete', fr: 'Confirmer la suppression' },
  actions:         { ar: 'إجراءات', en: 'Actions', fr: 'Actions' },
  selectVehicle:   { ar: 'اختر مركبة', en: 'Select vehicle', fr: 'Choisir un véhicule' },
  selectClient:    { ar: 'اختر عميلاً', en: 'Select client', fr: 'Choisir un client' },
  totalAmount:     { ar: 'المبلغ الإجمالي', en: 'Total Amount', fr: 'Montant total' },
  deposit:         { ar: 'الوديعة', en: 'Deposit', fr: 'Dépôt' },
  paymentMethod:   { ar: 'طريقة الدفع', en: 'Payment Method', fr: 'Mode de paiement' },
  mileageIn:       { ar: 'عداد الإرجاع', en: 'Mileage In', fr: 'Kilométrage retour' },
  fuelIn:          { ar: 'مستوى الوقود', en: 'Fuel Level', fr: 'Niveau carburant' },
  returnVehicle:   { ar: 'تسليم المركبة', en: 'Return Vehicle', fr: 'Retourner le véhicule' },
  confirmReturn:   { ar: 'تأكيد التسليم', en: 'Confirm Return', fr: 'Confirmer le retour' },
  recordPayment:   { ar: 'تسجيل دفعة', en: 'Record Payment', fr: 'Enregistrer paiement' },
  actualReturn:    { ar: 'تاريخ الإرجاع', en: 'Return Date', fr: 'Date de retour' },
  amountDue:       { ar: 'المبلغ المستحق', en: 'Amount Due', fr: 'Montant dû' },
  provider:        { ar: 'المزود / ميكانيكي', en: 'Provider / Mechanic', fr: 'Prestataire' },
  nextDueDate:     { ar: 'تاريخ الصيانة القادم', en: 'Next Service Date', fr: 'Prochaine maintenance' },
  addMaintenance:  { ar: 'إضافة صيانة', en: 'Add Maintenance', fr: 'Ajouter maintenance' },
  editMaintenance: { ar: 'تعديل الصيانة', en: 'Edit Maintenance', fr: 'Modifier maintenance' },
  addExpense:      { ar: 'إضافة مصروف', en: 'Add Expense', fr: 'Ajouter dépense' },
  newReservationTitle: { ar: 'حجز جديد', en: 'New Reservation', fr: 'Nouvelle réservation' },

  // Confirmation dialogs
  confirmCancelTitle: { ar: 'إلغاء الحجز', en: 'Cancel Reservation', fr: 'Annuler la réservation' },
  confirmCancelBody:  { ar: 'هل أنت متأكد من إلغاء هذا الحجز؟ لا يمكن التراجع عن هذا الإجراء.', en: 'Are you sure you want to cancel this reservation? This cannot be undone.', fr: 'Êtes-vous sûr de vouloir annuler cette réservation ? Cette action est irréversible.' },
  no:                 { ar: 'لا', en: 'No', fr: 'Non' },
  yesCancel:          { ar: 'نعم، إلغاء', en: 'Yes, Cancel', fr: 'Oui, annuler' },

  // Login errors
  loginErrorInvalid:      { ar: 'اسم المستخدم أو كلمة المرور غير صحيحة', en: 'Invalid username or password', fr: 'Identifiants invalides' },
  loginErrorLocked:       { ar: 'الحساب مقفل. حاول بعد {N} ثانية', en: 'Account locked. Retry in {N}s', fr: 'Compte bloqué. Réessayez dans {N}s' },
  loginErrorNoCredentials:{ ar: 'لم يتم إعداد بيانات الدخول بعد', en: 'No credentials configured', fr: 'Aucun identifiant configuré' },
  loginErrorConnection:   { ar: 'تعذّر الاتصال بقاعدة البيانات', en: 'Connection error', fr: 'Erreur de connexion' },
  loginUnexpected:        { ar: 'حدث خطأ غير متوقع', en: 'Unexpected error', fr: 'Erreur inattendue' },

  // Login UI
  login:               { ar: 'تسجيل الدخول', en: 'Sign In', fr: 'Connexion' },
  loginButton:         { ar: 'دخول', en: 'Sign In', fr: 'Connexion' },
  username:            { ar: 'اسم المستخدم', en: 'Username', fr: "Nom d'utilisateur" },
  usernamePlaceholder: { ar: 'أدخل اسم المستخدم', en: 'Enter username', fr: "Entrez le nom d'utilisateur" },
  password:            { ar: 'كلمة المرور', en: 'Password', fr: 'Mot de passe' },
  passwordPlaceholder: { ar: 'أدخل كلمة المرور', en: 'Enter password', fr: 'Entrez le mot de passe' },
  showPassword:        { ar: 'إظهار كلمة المرور', en: 'Show password', fr: 'Afficher le mot de passe' },
  hidePassword:        { ar: 'إخفاء كلمة المرور', en: 'Hide password', fr: 'Masquer le mot de passe' },
  verifying:           { ar: 'جارٍ التحقق...', en: 'Verifying...', fr: 'Vérification...' },
  localDataNotice:     { ar: 'جميع البيانات محفوظة محلياً', en: 'All data stored locally', fr: 'Données stockées localement' },
} as const;

export type TranslationKey = keyof typeof translations;

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
  dir: 'ltr' | 'rtl';
  currency: (amount: number) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    return (localStorage.getItem('locale') as Locale) || 'ar';
  });

  const t = (key: TranslationKey): string => {
    return translations[key]?.[locale] || key;
  };

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const currency = (amount: number): string => {
    return `${amount.toLocaleString()} د.ج`;
  };

  const handleSetLocale = (l: Locale) => {
    setLocale(l);
    localStorage.setItem('locale', l);
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale: handleSetLocale, t, dir, currency }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
