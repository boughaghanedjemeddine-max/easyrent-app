import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Wrench, Plus, Pencil, Trash2, AlertTriangle, TrendingDown, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useI18n } from '@/lib/i18n';
import {
  useOperationalCosts, useCreateOperationalCost,
  useUpdateOperationalCost, useDeleteOperationalCost,
} from '@/hooks/useOperationalCosts';
import { useVehicles } from '@/hooks/useVehicles';
import type { OperationalCostRow } from '@/electron.d';

// ─── Constants ────────────────────────────────────────────────────────────────
const EXPENSE_CATEGORIES = ['fuel', 'insurance', 'rent', 'salaries', 'taxes', 'misc'] as const;
const MAINT_TYPES = ['Oil Change', 'Tire Replacement', 'Brake Service', 'Engine Service', 'Body Repair', 'Electrical', 'AC Service', 'Inspection', 'Wash / Detailing', 'Other'];

const TYPE_BADGE: Record<string, string> = {
  maintenance: 'bg-warning/15 text-warning border-warning/20',
  expense:     'bg-blue-500/15 text-blue-400 border-blue-500/20',
};

const STATUS_BADGE: Record<string, string> = {
  scheduled:   'bg-muted/30 text-muted-foreground',
  in_progress: 'bg-warning/15 text-warning',
  completed:   'bg-success/15 text-success',
};

// ─── Default form ─────────────────────────────────────────────────────────────
type CostForm = {
  cost_type: 'maintenance' | 'expense';
  category: string;
  description: string;
  amount: string;
  date: string;
  vehicle_id: string;
  vendor: string;
  notes: string;
  status: 'scheduled' | 'in_progress' | 'completed';
};

const defaultForm = (type: 'maintenance' | 'expense' = 'maintenance'): CostForm => ({
  cost_type: type,
  category: type === 'maintenance' ? 'Oil Change' : 'fuel',
  description: '',
  amount: '',
  date: new Date().toISOString().slice(0, 10),
  vehicle_id: '',
  vendor: '',
  notes: '',
  status: 'completed',
});

// ─── Component ────────────────────────────────────────────────────────────────
export default function OperationalCosts() {
  const { t, currency, dir } = useI18n();

  const [dialogOpen, setDialogOpen]     = useState(false);
  const [editing, setEditing]           = useState<OperationalCostRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OperationalCostRow | null>(null);
  const [form, setForm]                 = useState<CostForm>(defaultForm());

  const { data: costs = [], isLoading } = useOperationalCosts();
  const { data: vehicles = [] }         = useVehicles();
  const createCost  = useCreateOperationalCost();
  const updateCost  = useUpdateOperationalCost();
  const deleteCost  = useDeleteOperationalCost();

  const set = (k: keyof CostForm, v: string) => setForm(f => ({ ...f, [k]: v }));

  // ── KPIs ───────────────────────────────────────────────────────────────────
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

  const thisMonth = useMemo(() => costs.filter(c => c.date >= monthStart), [costs, monthStart]);
  const totalThisMonth    = thisMonth.reduce((s, c) => s + c.amount, 0);
  const maintThisMonth    = thisMonth.filter(c => c.cost_type === 'maintenance').reduce((s, c) => s + c.amount, 0);
  const expensesThisMonth = thisMonth.filter(c => c.cost_type === 'expense').reduce((s, c) => s + c.amount, 0);
  const inMaintenanceCount = vehicles.filter(v => v.status === 'maintenance').length;

  // ── Dialogs ────────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm(defaultForm('maintenance'));
    setDialogOpen(true);
  };

  const openEdit = (row: OperationalCostRow) => {
    setEditing(row);
    setForm({
      cost_type:   row.cost_type,
      category:    row.category,
      description: row.description ?? '',
      amount:      String(row.amount),
      date:        row.date,
      vehicle_id:  row.vehicle_id ?? '',
      vendor:      row.vendor ?? '',
      notes:       row.notes ?? '',
      status:      (row.status as CostForm['status']) ?? 'completed',
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const payload = {
      cost_type:   form.cost_type,
      category:    form.category,
      description: form.description || undefined,
      amount:      Number(form.amount),
      date:        form.date,
      vehicle_id:  form.vehicle_id || undefined,
      vendor:      form.vendor || undefined,
      notes:       form.notes || undefined,
      status:      form.cost_type === 'maintenance' ? form.status : undefined,
    };

    if (editing) {
      updateCost.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createCost.mutate(payload, { onSuccess: () => { setDialogOpen(false); setForm(defaultForm('maintenance')); } });
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteCost.mutate({ id: deleteTarget.id, costType: deleteTarget.cost_type }, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  // ── Table component ────────────────────────────────────────────────────────
  const CostTable = ({ rows }: { rows: OperationalCostRow[] }) => (
    <table className="data-table">
      <thead>
        <tr>
          <th>{t('costType')}</th>
          <th>{t('category')}</th>
          <th>{t('description')}</th>
          <th>{t('vehicle')}</th>
          <th>{t('date')}</th>
          <th>{t('amount')}</th>
          <th>{t('status')}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={`${row.cost_type}-${row.id}`}>
            <td>
              <span className={`status-badge border text-[10px] ${TYPE_BADGE[row.cost_type]}`}>
                {row.cost_type === 'maintenance' ? <Wrench className="w-2.5 h-2.5 inline-block me-1" /> : <DollarSign className="w-2.5 h-2.5 inline-block me-1" />}
                {row.cost_type === 'maintenance' ? t('maintenance') : t('otherExpenses')}
              </span>
            </td>
            <td className="font-medium text-foreground">{row.category}</td>
            <td className="text-muted-foreground text-sm">{row.description ?? '—'}</td>
            <td className="text-sm">{row.vehicle_name ?? '—'}</td>
            <td className="text-muted-foreground text-sm">{row.date}</td>
            <td className="font-semibold text-destructive">{currency(row.amount)}</td>
            <td>
              {row.status ? (
                <span className={`status-badge ${STATUS_BADGE[row.status] ?? ''}`}>{t(row.status as any)}</span>
              ) : '—'}
            </td>
            <td>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors">
                  <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button onClick={() => setDeleteTarget(row)} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors">
                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                </button>
              </div>
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr><td colSpan={8} className="text-center text-muted-foreground py-12">{t('loading').replace('...', '')}</td></tr>
        )}
      </tbody>
    </table>
  );

  return (
    <div dir={dir}>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('operationalCostsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('operationalCostsSubtitle')} · {costs.length}</p>
        </div>
        <Button className="gap-2" onClick={openAdd}>
          <Plus className="w-4 h-4" /> {t('addCost')}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-destructive/10"><TrendingDown className="w-5 h-5 text-destructive" /></div>
            <div>
              <p className="text-sm text-muted-foreground">{t('totalOperationalCosts')}</p>
              <p className="text-2xl font-bold text-foreground">{currency(totalThisMonth)}</p>
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10"><Wrench className="w-5 h-5 text-warning" /></div>
            <div>
              <p className="text-sm text-muted-foreground">{t('maintenanceCosts')}</p>
              <p className="text-2xl font-bold text-foreground">{currency(maintThisMonth)}</p>
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10"><DollarSign className="w-5 h-5 text-blue-400" /></div>
            <div>
              <p className="text-sm text-muted-foreground">{t('operationalExpenses')}</p>
              <p className="text-2xl font-bold text-foreground">{currency(expensesThisMonth)}</p>
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10"><Wrench className="w-5 h-5 text-warning" /></div>
            <div>
              <p className="text-sm text-muted-foreground">{t('inMaintenance')}</p>
              <p className="text-2xl font-bold text-foreground">{inMaintenanceCount}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tabs */}
      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Tabs defaultValue="all">
            <TabsList className="mb-4">
              <TabsTrigger value="all">{t('allCosts')}</TabsTrigger>
              <TabsTrigger value="maintenance">{t('maintenanceTitle')}</TabsTrigger>
              <TabsTrigger value="expenses">{t('otherExpenses')}</TabsTrigger>
            </TabsList>
            <div className="glass-card overflow-hidden">
              <TabsContent value="all" className="mt-0">
                <CostTable rows={costs} />
              </TabsContent>
              <TabsContent value="maintenance" className="mt-0">
                <CostTable rows={costs.filter(c => c.cost_type === 'maintenance')} />
              </TabsContent>
              <TabsContent value="expenses" className="mt-0">
                <CostTable rows={costs.filter(c => c.cost_type === 'expense')} />
              </TabsContent>
            </div>
          </Tabs>
        </motion.div>
      )}

      {/* ── Add / Edit Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? t('editCost') : t('addCost')}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 mt-4">
            {/* Cost type (disabled when editing) */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('costType')}</Label>
              <Select
                value={form.cost_type}
                onValueChange={v => {
                  const t = v as 'maintenance' | 'expense';
                  setForm({ ...defaultForm(t), date: form.date });
                }}
                disabled={!!editing}
              >
                <SelectTrigger className="search-input">
                  <SelectValue placeholder={t('selectCostType')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="maintenance">{t('maintenance')} — {t('maintenanceCosts')}</SelectItem>
                  <SelectItem value="expense">{t('otherExpenses')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('category')}</Label>
              {form.cost_type === 'maintenance' ? (
                <Select value={form.category} onValueChange={v => set('category', v)}>
                  <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MAINT_TYPES.map(mt => <SelectItem key={mt} value={mt}>{mt}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Select value={form.category} onValueChange={v => set('category', v)}>
                  <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{t(cat as any)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Vehicle (required for maintenance, optional for expense) */}
            <div className="space-y-1.5 col-span-2">
              <Label>
                {t('vehicle')}
                {form.cost_type === 'maintenance' && <span className="text-destructive ms-1">*</span>}
              </Label>
              <Select value={form.vehicle_id} onValueChange={v => set('vehicle_id', v)}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectVehicle')} /></SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={String(v.id)}>{v.brand} {v.model} — {v.plate}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date + Amount */}
            <div className="space-y-1.5">
              <Label>{t('date')}</Label>
              <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="search-input" />
            </div>
            <div className="space-y-1.5">
              <Label>{t('amount')}</Label>
              <Input type="number" min="0" value={form.amount} onChange={e => set('amount', e.target.value)} className="search-input" placeholder="0" />
            </div>

            {/* Maintenance-specific: status */}
            {form.cost_type === 'maintenance' && (
              <div className="space-y-1.5 col-span-2">
                <Label>{t('status')}</Label>
                <Select value={form.status} onValueChange={v => set('status', v)}>
                  <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">{t('scheduled')}</SelectItem>
                    <SelectItem value="in_progress">{t('in_progress')}</SelectItem>
                    <SelectItem value="completed">{t('completed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Vendor */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('vendor')}</Label>
              <Input value={form.vendor} onChange={e => set('vendor', e.target.value)} className="search-input" placeholder="—" />
            </div>

            {/* Description (required for expense) */}
            {form.cost_type === 'expense' && (
              <div className="space-y-1.5 col-span-2">
                <Label>{t('description')}</Label>
                <Input value={form.description} onChange={e => set('description', e.target.value)} className="search-input" />
              </div>
            )}

            {/* Notes */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('notes')}</Label>
              <Textarea value={form.notes} onChange={e => set('notes', e.target.value)} className="search-input resize-none" rows={2} />
            </div>
          </div>

          <Button
            className="w-full mt-4"
            onClick={handleSave}
            disabled={
              createCost.isPending || updateCost.isPending ||
              !form.amount || Number(form.amount) <= 0 ||
              (form.cost_type === 'maintenance' && !form.vehicle_id)
            }
          >
            {createCost.isPending || updateCost.isPending ? t('saving') : t('save')}
          </Button>
          {(createCost.isError || updateCost.isError) && (
            <p className="text-destructive text-sm mt-2 text-center">
              {String(createCost.error ?? updateCost.error)}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              {t('confirmDelete')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.category} — {deleteTarget?.date} — {currency(deleteTarget?.amount ?? 0)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
              disabled={deleteCost.isPending}
            >
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
