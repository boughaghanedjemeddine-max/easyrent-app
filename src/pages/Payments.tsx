import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/lib/i18n';
import { useRentals, useAddPayment } from '@/hooks/useRentals';
import type { RentalRow } from '@/electron.d';

export default function Payments() {
  const { t, currency, dir } = useI18n();
  const [payTarget, setPayTarget] = useState<RentalRow | null>(null);
  const [payForm, setPayForm] = useState({ amount: 0, method: 'cash' });

  const { data: rentals = [], isLoading } = useRentals();
  const addPayment = useAddPayment();

  const totalRevenue = rentals.reduce((s, r) => s + r.paid_amount, 0);
  const outstanding = rentals.reduce((s, r) => s + Math.max(0, r.total_amount - r.paid_amount), 0);
  const collectionRate = (totalRevenue + outstanding) > 0 ? Math.round((totalRevenue / (totalRevenue + outstanding)) * 100) : 0;

  const handleAddPayment = () => {
    if (payTarget) {
      addPayment.mutate({ id: payTarget.id, amount: Number(payForm.amount), method: payForm.method }, { onSuccess: () => setPayTarget(null) });
    }
  };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('paymentsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('paymentsSubtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="kpi-card">
          <p className="text-sm text-muted-foreground">{t('totalCollected')}</p>
          <p className="text-3xl font-bold text-foreground mt-2">{currency(totalRevenue)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="kpi-card">
          <p className="text-sm text-muted-foreground">{t('outstanding')}</p>
          <p className="text-3xl font-bold text-warning mt-2">{currency(outstanding)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="kpi-card">
          <p className="text-sm text-muted-foreground">{t('collectionRate')}</p>
          <p className="text-3xl font-bold text-success mt-2">{collectionRate}%</p>
        </motion.div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card overflow-hidden">
          <div className="p-6 pb-0"><h3 className="text-base font-semibold text-foreground">{t('paymentHistory')}</h3></div>
          <table className="data-table mt-4">
            <thead>
              <tr>
                <th>{t('contract')}</th>
                <th>{t('client')}</th>
                <th>{t('vehicle')}</th>
                <th>{t('total')}</th>
                <th>{t('paid')}</th>
                <th>{t('balance')}</th>
                <th>{t('method')}</th>
                <th>{t('status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rentals.map((r) => {
                const balance = Math.max(0, r.total_amount - r.paid_amount);
                return (
                  <tr key={r.id}>
                    <td className="font-mono text-xs text-muted-foreground">{r.contract_no ?? `#${r.id}`}</td>
                    <td className="font-medium text-foreground">{r.client_name}</td>
                    <td>{r.vehicle_name}</td>
                    <td className="font-medium text-foreground">{currency(r.total_amount)}</td>
                    <td className="text-success font-medium">{currency(r.paid_amount)}</td>
                    <td className={balance > 0 ? 'text-warning font-medium' : 'text-muted-foreground'}>{balance > 0 ? currency(balance) : '—'}</td>
                    <td className="text-muted-foreground">{t(r.payment_method as any)}</td>
                    <td>
                      <span className={balance > 0 ? 'status-maintenance' : 'status-available'}>
                        {balance > 0 ? t('partial') : t('paid')}
                      </span>
                    </td>
                    <td>
                      {balance > 0 && (
                        <button onClick={() => { setPayTarget(r); setPayForm({ amount: balance, method: r.payment_method }); }} className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors" title={t('recordPayment')}>
                          <Plus className="w-4 h-4 text-primary" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      )}

      <Dialog open={!!payTarget} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader><DialogTitle>{t('recordPayment')}: {payTarget?.client_name}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-4 mt-4">
            <div className="space-y-1.5"><Label>{t('amount')}</Label><Input type="number" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: Number(e.target.value) }))} className="search-input" /></div>
            <div className="space-y-1.5">
              <Label>{t('paymentMethod')}</Label>
              <Select value={payForm.method} onValueChange={v => setPayForm(f => ({ ...f, method: v }))}>
                <SelectTrigger className="search-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t('cash')}</SelectItem>
                  <SelectItem value="card">{t('card')}</SelectItem>
                  <SelectItem value="transfer">{t('transfer')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button className="w-full mt-4" onClick={handleAddPayment} disabled={addPayment.isPending}>
            {addPayment.isPending ? t('saving') : t('recordPayment')}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}


