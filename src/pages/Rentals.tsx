import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, FileText, RotateCcw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import ContractPreviewModal from '@/components/contracts/ContractPreviewModal';
import { useI18n } from '@/lib/i18n';
import { useRentals, useCreateRental, useReturnVehicle } from '@/hooks/useRentals';
import { useVehicles } from '@/hooks/useVehicles';
import { useClients } from '@/hooks/useClients';
import type { RentalRow } from '@/electron.d';

type RentalForm = { client_id: string; vehicle_id: string; start_date: string; end_date: string; daily_rate: number; total_amount: number; deposit: number; payment_method: string; mileage_out: number; fuel_out: string; notes: string };
const defaultForm = (): RentalForm => ({ client_id: '', vehicle_id: '', start_date: '', end_date: '', daily_rate: 0, total_amount: 0, deposit: 0, payment_method: 'cash', mileage_out: 0, fuel_out: 'full', notes: '' });

export default function Rentals() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [contractRental, setContractRental] = useState<RentalRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [returnTarget, setReturnTarget] = useState<RentalRow | null>(null);
  const [returnForm, setReturnForm] = useState({ mileage_in: 0, fuel_in: 'full', actual_return: new Date().toISOString().slice(0, 10), paid_amount: 0 });
  const [form, setForm] = useState<RentalForm>(defaultForm());
  const { t, currency, dir } = useI18n();

  const { data: rentals = [], isLoading } = useRentals();
  const { data: vehicles = [] } = useVehicles();
  const { data: clients = [] } = useClients();
  const createRental = useCreateRental();
  const returnVehicle = useReturnVehicle();

  const availableVehicles = vehicles.filter(v => v.status === 'available');
  const activeClients = clients.filter(c => !c.blacklisted);

  const filtered = rentals.filter((r) => {
    const matchSearch = `${r.client_name} ${r.vehicle_name}`.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const set = (k: keyof RentalForm, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  // Auto-compute total when dates/vehicle changes
  const computeTotal = (vid: string, sd: string, ed: string) => {
    const v = vehicles.find(x => x.id === vid);
    if (!v || !sd || !ed) return 0;
    const days = Math.ceil((new Date(ed).getTime() - new Date(sd).getTime()) / 86400000);
    return days > 0 ? days * v.daily_rate : 0;
  };

  const handleVehicleChange = (vid: string) => {
    const v = vehicles.find(x => x.id === vid);
    setForm(f => ({ ...f, vehicle_id: vid, daily_rate: v?.daily_rate ?? 0, total_amount: computeTotal(vid, f.start_date, f.end_date) }));
  };
  const handleDateChange = (k: 'start_date' | 'end_date', v: string) => {
    setForm(f => {
      const updated = { ...f, [k]: v };
      return { ...updated, total_amount: computeTotal(updated.vehicle_id, updated.start_date, updated.end_date) };
    });
  };

  const handleCreate = () => {
    createRental.mutate(form as Parameters<typeof createRental.mutate>[0], { onSuccess: () => { setDialogOpen(false); setForm(defaultForm()); } });
  };

  const handleReturn = () => {
    if (returnTarget) {
      returnVehicle.mutate({
        id: returnTarget.id,
        actual_return: returnForm.actual_return,
        mileage_in: Number(returnForm.mileage_in),
        fuel_in: returnForm.fuel_in,
        paid_amount: Number(returnForm.paid_amount),
      }, { onSuccess: () => setReturnTarget(null) });
    }
  };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('rentalsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{rentals.length} {t('totalRentals')}</p>
        </div>
        <Button className="gap-2" onClick={() => { setForm(defaultForm()); setDialogOpen(true); }}><Plus className="w-4 h-4" /> {t('newRental')}</Button>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder={t('searchRentals')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 search-input" />
        </div>
        <div className="flex gap-2">
          {(['all', 'active', 'completed', 'overdue'] as const).map((f) => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${statusFilter === f ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>
              {t(f as any)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('contract')}</th>
                <th>{t('client')}</th>
                <th>{t('vehicle')}</th>
                <th>{t('start')}</th>
                <th>{t('end')}</th>
                <th>{t('status')}</th>
                <th>{t('total')}</th>
                <th>{t('paid')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <motion.tr key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <td className="font-mono text-xs text-muted-foreground">{r.contract_no ?? `#${r.id}`}</td>
                  <td className="font-medium text-foreground">{r.client_name}</td>
                  <td>{r.vehicle_name}</td>
                  <td className="text-muted-foreground">{r.start_date}</td>
                  <td className="text-muted-foreground">{r.end_date}</td>
                  <td>
                    <span className={r.status === 'active' ? 'status-rented' : r.status === 'overdue' ? 'status-overdue' : 'status-available'}>
                      {t(r.status as any)}
                    </span>
                  </td>
                  <td className="font-medium text-foreground">{currency(r.total_amount)}</td>
                  <td className={r.paid_amount < r.total_amount ? 'text-warning font-medium' : 'text-success font-medium'}>{currency(r.paid_amount)}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setContractRental(r)} className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors" title={t('generateContract')}><FileText className="w-4 h-4 text-muted-foreground hover:text-primary" /></button>
                      {r.status === 'active' || r.status === 'overdue' ? (
              <button onClick={() => { setReturnTarget(r); setReturnForm({ mileage_in: r.mileage_out ?? 0, fuel_in: 'full', actual_return: new Date().toISOString().slice(0, 10), paid_amount: Math.max(0, r.total_amount - r.paid_amount) }); }}  className="p-1.5 rounded-lg hover:bg-warning/10 transition-colors" title={t('returnVehicle')}><RotateCcw className="w-4 h-4 text-warning" /></button>
                      ) : null}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      {/* Create Rental Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader><DialogTitle>{t('createRental')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5 col-span-2">
              <Label>{t('client')}</Label>
              <Select value={form.client_id} onValueChange={v => set('client_id', v)}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectClient')} /></SelectTrigger>
                <SelectContent>{activeClients.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>{t('vehicle')}</Label>
              <Select value={form.vehicle_id} onValueChange={handleVehicleChange}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectVehicle')} /></SelectTrigger>
                <SelectContent>{availableVehicles.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.brand} {v.model} — {v.plate}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t('start')}</Label><Input type="date" value={form.start_date} onChange={e => handleDateChange('start_date', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('end')}</Label><Input type="date" value={form.end_date} onChange={e => handleDateChange('end_date', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('totalAmount')}</Label><Input type="number" value={form.total_amount} onChange={e => set('total_amount', Number(e.target.value))} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('deposit')}</Label><Input type="number" value={form.deposit} onChange={e => set('deposit', Number(e.target.value))} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2">
              <Label>{t('paymentMethod')}</Label>
              <Select value={form.payment_method} onValueChange={v => set('payment_method', v)}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t('cash')}</SelectItem>
                  <SelectItem value="card">{t('card')}</SelectItem>
                  <SelectItem value="transfer">{t('transfer')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button className="w-full mt-4" onClick={handleCreate} disabled={createRental.isPending}>
            {createRental.isPending ? t('saving') : t('createRental')}
          </Button>
          {createRental.isError && <p className="text-destructive text-sm mt-2 text-center">{String(createRental.error)}</p>}
        </DialogContent>
      </Dialog>

      {/* Return Vehicle Dialog */}
      <Dialog open={!!returnTarget} onOpenChange={(o) => !o && setReturnTarget(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-warning" />{t('returnVehicle')}: {returnTarget?.vehicle_name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5"><Label>{t('actualReturn')}</Label><Input type="date" value={returnForm.actual_return} onChange={e => setReturnForm(f => ({ ...f, actual_return: e.target.value }))} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('mileageIn')}</Label><Input type="number" value={returnForm.mileage_in} onChange={e => setReturnForm(f => ({ ...f, mileage_in: Number(e.target.value) }))} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2">
              <Label>{t('fuelIn')}</Label>
              <Select value={returnForm.fuel_in} onValueChange={v => setReturnForm(f => ({ ...f, fuel_in: v }))}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['empty','quarter','half','three_quarter','full'].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 col-span-2"><Label>{t('amountDue')}</Label><Input type="number" value={returnForm.paid_amount} onChange={e => setReturnForm(f => ({ ...f, paid_amount: Number(e.target.value) }))} className="search-input" /></div>
          </div>
          <Button className="w-full mt-4" onClick={handleReturn} disabled={returnVehicle.isPending}>
            {returnVehicle.isPending ? t('saving') : t('confirmReturn')}
          </Button>
        </DialogContent>
      </Dialog>

      {contractRental && (
        <ContractPreviewModal rental={contractRental} open={!!contractRental} onClose={() => setContractRental(null)} />
      )}
    </div>
  );
}


