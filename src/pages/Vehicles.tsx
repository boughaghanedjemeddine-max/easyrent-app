import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Car, Fuel, Calendar, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/lib/i18n';
import { useVehicles, useCreateVehicle, useUpdateVehicle, useDeleteVehicle } from '@/hooks/useVehicles';
import type { VehicleRow } from '@/electron.d';

type VehicleForm = Omit<VehicleRow, 'id'>;
const defaultForm = (): VehicleForm => ({
  brand: '', model: '', year: new Date().getFullYear(), plate: '', category: 'economy',
  status: 'available', daily_rate: 0, mileage: 0, fuel_type: 'gasoline',
  insurance_expiry: '', color: '', transmission: 'manual', notes: '',
});

export default function Vehicles() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleRow | null>(null);
  const [form, setForm] = useState<VehicleForm>(defaultForm());
  const { t, currency, dir } = useI18n();

  const { data: vehicles = [], isLoading } = useVehicles();
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();

  const filtered = vehicles.filter((v) => {
    const matchSearch = `${v.brand} ${v.model} ${v.plate}`.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || v.status === filter;
    return matchSearch && matchFilter;
  });

  const statusFilters = ['all', 'available', 'rented', 'maintenance'] as const;

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setDialogOpen(true); };
  const openEdit = (v: VehicleRow) => { setEditing(v); setForm({ brand: v.brand, model: v.model, year: v.year, plate: v.plate, category: v.category, status: v.status, daily_rate: v.daily_rate, mileage: v.mileage, fuel_type: v.fuel_type, insurance_expiry: v.insurance_expiry, color: v.color ?? '', transmission: v.transmission ?? '', notes: v.notes ?? '' }); setDialogOpen(true); };
  const set = (k: keyof VehicleForm, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    const payload = { ...form, daily_rate: Number(form.daily_rate), year: Number(form.year), mileage: Number(form.mileage) };
    if (editing) {
      updateVehicle.mutate({ id: editing.id, ...payload }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createVehicle.mutate(payload as Parameters<typeof createVehicle.mutate>[0], { onSuccess: () => setDialogOpen(false) });
    }
  };

  const handleDelete = () => {
    if (deleteTarget) deleteVehicle.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('vehiclesTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{vehicles.length} {t('vehiclesInFleet')}</p>
        </div>
        <Button className="gap-2" onClick={openAdd}><Plus className="w-4 h-4" /> {t('addVehicle')}</Button>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder={t('searchVehicles')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 search-input" />
        </div>
        <div className="flex gap-2">
          {statusFilters.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>
              {t(f as any)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((vehicle, i) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} index={i} onEdit={openEdit} onDelete={setDeleteTarget} />
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? t('editVehicle') : t('addNewVehicle')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5"><Label>{t('brand')}</Label><Input value={form.brand} onChange={e => set('brand', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('model')}</Label><Input value={form.model} onChange={e => set('model', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('year')}</Label><Input type="number" value={form.year} onChange={e => set('year', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('licensePlate')}</Label><Input value={form.plate} onChange={e => set('plate', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('category')}</Label>
              <Select value={form.category} onValueChange={v => set('category', v)}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['economy','compact','sedan','suv','luxury','van','truck'].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t('dailyRate')}</Label><Input type="number" value={form.daily_rate} onChange={e => set('daily_rate', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('fuelType')}</Label>
              <Select value={form.fuel_type} onValueChange={v => set('fuel_type', v)}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['gasoline','diesel','electric','hybrid'].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t('transmission')}</Label>
              <Select value={form.transmission ?? 'manual'} onValueChange={v => set('transmission', v)}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual</SelectItem>
                  <SelectItem value="automatic">Automatic</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t('color')}</Label><Input value={form.color ?? ''} onChange={e => set('color', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('mileage')}</Label><Input type="number" value={form.mileage} onChange={e => set('mileage', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2"><Label>{t('insExp')}</Label><Input type="date" value={form.insurance_expiry ?? ''} onChange={e => set('insurance_expiry', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2"><Label>{t('notes')}</Label><Input value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} className="search-input" /></div>
          </div>
          <Button className="w-full mt-4" onClick={handleSave} disabled={createVehicle.isPending || updateVehicle.isPending}>
            {createVehicle.isPending || updateVehicle.isPending ? t('saving') : t('saveVehicle')}
          </Button>
          {(createVehicle.isError || updateVehicle.isError) && (
            <p className="text-destructive text-sm mt-2 text-center">{String((createVehicle.error ?? updateVehicle.error) as Error)}</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-destructive" />{t('confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteVehicleConfirm')} <strong>{deleteTarget?.brand} {deleteTarget?.model}</strong>?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">{t('delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function VehicleCard({ vehicle, index, onEdit, onDelete }: { vehicle: VehicleRow; index: number; onEdit: (v: VehicleRow) => void; onDelete: (v: VehicleRow) => void }) {
  const { t, currency } = useI18n();
  const statusClass = vehicle.status === 'available' ? 'status-available' : vehicle.status === 'rented' ? 'status-rented' : 'status-maintenance';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: index * 0.05 }} className="glass-card-hover p-5 group">
      <div className="flex items-start justify-between mb-4">
        <div className="p-2.5 rounded-xl bg-primary/10"><Car className="w-6 h-6 text-primary" /></div>
        <div className="flex items-center gap-1">
          <span className={statusClass}>{t(vehicle.status as any)}</span>
          <button onClick={() => onEdit(vehicle)} className="ml-2 p-1.5 rounded-lg hover:bg-muted/60 opacity-0 group-hover:opacity-100 transition-all"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
          <button onClick={() => onDelete(vehicle)} className="p-1.5 rounded-lg hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
        </div>
      </div>
      <h3 className="font-semibold text-foreground">{vehicle.brand} {vehicle.model}</h3>
      <p className="text-sm text-muted-foreground mb-3">{vehicle.plate} · {vehicle.year}</p>
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Fuel className="w-3.5 h-3.5" /> {vehicle.fuel_type}</div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Calendar className="w-3.5 h-3.5" /> {t('insExp')}: {vehicle.insurance_expiry}</div>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-border/30">
        <span className="text-xs text-muted-foreground uppercase font-medium">{vehicle.category}</span>
        <span className="text-lg font-bold text-foreground">{currency(vehicle.daily_rate)}<span className="text-xs text-muted-foreground font-normal">{t('perDay')}</span></span>
      </div>
    </motion.div>
  );
}

