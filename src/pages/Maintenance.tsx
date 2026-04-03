import { useState } from 'react';
import { motion } from 'framer-motion';
import { Wrench, AlertTriangle, CheckCircle, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/lib/i18n';
import { useMaintenance, useCreateMaintenance, useUpdateMaintenance, useDeleteMaintenance } from '@/hooks/useMaintenance';
import { useVehicles } from '@/hooks/useVehicles';
import type { MaintenanceRow } from '@/electron.d';

type MaintForm = Omit<MaintenanceRow, 'id' | 'vehicle_name' | 'vehicle_plate' | 'created_at'>;
const defaultForm = (): MaintForm => ({ vehicle_id: '', type: '', date: new Date().toISOString().slice(0, 10), status: 'scheduled', cost: 0, description: '', provider: '', next_due_date: '' });

export default function Maintenance() {
  const { t, currency, dir } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceRow | null>(null);
  const [form, setForm] = useState<MaintForm>(defaultForm());

  const { data: records = [], isLoading } = useMaintenance();
  const { data: vehicles = [] } = useVehicles();
  const createMaintenance = useCreateMaintenance();
  const updateMaintenance = useUpdateMaintenance();
  const deleteMaintenance = useDeleteMaintenance();

  const inMaintenance = vehicles.filter((v) => v.status === 'maintenance').length;
  const scheduled = records.filter(m => m.status === 'scheduled').length;
  const totalCost = records.reduce((s, m) => s + m.cost, 0);

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setDialogOpen(true); };
  const openEdit = (m: MaintenanceRow) => { setEditing(m); setForm({ vehicle_id: m.vehicle_id, type: m.type, date: m.date, status: m.status, cost: m.cost, description: m.description ?? '', provider: m.provider ?? '', next_due_date: m.next_due_date ?? '' }); setDialogOpen(true); };
  const set = (k: keyof MaintForm, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    const payload = { ...form, cost: Number(form.cost) };
    if (editing) {
      updateMaintenance.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createMaintenance.mutate(payload as Parameters<typeof createMaintenance.mutate>[0], { onSuccess: () => setDialogOpen(false) });
    }
  };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('maintenanceTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('maintenanceSubtitle')}</p>
        </div>
        <Button className="gap-2" onClick={openAdd}><Plus className="w-4 h-4" /> {t('addMaintenance')}</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10"><Wrench className="w-5 h-5 text-warning" /></div>
            <div><p className="text-sm text-muted-foreground">{t('inMaintenance')}</p><p className="text-2xl font-bold text-foreground">{inMaintenance}</p></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><AlertTriangle className="w-5 h-5 text-primary" /></div>
            <div><p className="text-sm text-muted-foreground">{t('scheduled')}</p><p className="text-2xl font-bold text-foreground">{scheduled}</p></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success/10"><CheckCircle className="w-5 h-5 text-success" /></div>
            <div><p className="text-sm text-muted-foreground">{t('totalCostMonth')}</p><p className="text-2xl font-bold text-foreground">{currency(totalCost)}</p></div>
          </div>
        </motion.div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('vehicle')}</th>
                <th>{t('type')}</th>
                <th>{t('date')}</th>
                <th>{t('cost')}</th>
                <th>{t('status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {records.map((m) => (
                <tr key={m.id}>
                  <td className="font-medium text-foreground">{m.vehicle_name}</td>
                  <td>{m.type}</td>
                  <td className="text-muted-foreground">{m.date}</td>
                  <td className="font-medium text-foreground">{currency(m.cost)}</td>
                  <td>
                    <span className={m.status === 'completed' ? 'status-available' : m.status === 'in_progress' ? 'status-maintenance' : 'status-rented'}>
                      {t(m.status as any)}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
                      <button onClick={() => setDeleteTarget(m)} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader><DialogTitle>{editing ? t('editMaintenance') : t('addMaintenance')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5 col-span-2">
              <Label>{t('vehicle')}</Label>
              <Select value={form.vehicle_id} onValueChange={v => set('vehicle_id', v)}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectVehicle')} /></SelectTrigger>
                <SelectContent>{vehicles.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.brand} {v.model} — {v.plate}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-2"><Label>{t('type')}</Label><Input value={form.type} onChange={e => set('type', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('date')}</Label><Input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('cost')}</Label><Input type="number" value={form.cost} onChange={e => set('cost', e.target.value)} className="search-input" /></div>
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
            <div className="space-y-1.5 col-span-2"><Label>{t('provider')}</Label><Input value={form.provider ?? ''} onChange={e => set('provider', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2"><Label>{t('nextDueDate')}</Label><Input type="date" value={form.next_due_date ?? ''} onChange={e => set('next_due_date', e.target.value)} className="search-input" /></div>
          </div>
          <Button className="w-full mt-4" onClick={handleSave} disabled={createMaintenance.isPending || updateMaintenance.isPending}>
            {createMaintenance.isPending || updateMaintenance.isPending ? t('saving') : t('save')}
          </Button>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-destructive" />{t('confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>{deleteTarget?.vehicle_name} — {deleteTarget?.type}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteTarget && deleteMaintenance.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })} className="bg-destructive hover:bg-destructive/90">{t('delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


