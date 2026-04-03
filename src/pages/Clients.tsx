import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Ban, Mail, Phone, Pencil, Trash2, ShieldOff, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/lib/i18n';
import { useClients, useCreateClient, useUpdateClient, useDeleteClient, useToggleBlacklist } from '@/hooks/useClients';
import type { ClientRow } from '@/electron.d';

type ClientForm = Omit<ClientRow, 'id' | 'total_rentals' | 'join_date'>;
const defaultForm = (): ClientForm => ({ name: '', phone: '', email: '', license_no: '', license_expiry: '', national_id: '', address: '', blacklisted: 0, blacklist_reason: '' });

export default function Clients() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [blacklistTarget, setBlacklistTarget] = useState<ClientRow | null>(null);
  const [blacklistReason, setBlacklistReason] = useState('');
  const [form, setForm] = useState<ClientForm>(defaultForm());
  const { t, dir } = useI18n();

  const { data: clients = [], isLoading } = useClients();
  const createClient = useCreateClient();
  const updateClient = useUpdateClient();
  const deleteClient = useDeleteClient();
  const toggleBlacklist = useToggleBlacklist();

  const filtered = clients.filter((c) =>
    `${c.name} ${c.email ?? ''} ${c.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditing(null); setForm(defaultForm()); setDialogOpen(true); };
  const openEdit = (c: ClientRow) => { setEditing(c); setForm({ name: c.name, phone: c.phone, email: c.email ?? '', license_no: c.license_no, license_expiry: c.license_expiry, national_id: c.national_id ?? '', address: c.address ?? '', blacklisted: c.blacklisted, blacklist_reason: c.blacklist_reason ?? '' }); setDialogOpen(true); };
  const set = (k: keyof ClientForm, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (editing) {
      updateClient.mutate({ id: editing.id, ...form }, { onSuccess: () => setDialogOpen(false) });
    } else {
      createClient.mutate(form as Parameters<typeof createClient.mutate>[0], { onSuccess: () => setDialogOpen(false) });
    }
  };

  const handleDelete = () => {
    if (deleteTarget) deleteClient.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const handleToggleBlacklist = () => {
    if (blacklistTarget) {
      toggleBlacklist.mutate({ id: blacklistTarget.id, blacklisted: !blacklistTarget.blacklisted, reason: blacklistTarget.blacklisted ? '' : blacklistReason }, { onSuccess: () => { setBlacklistTarget(null); setBlacklistReason(''); } });
    }
  };

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('clientsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{clients.length} {t('registeredClients')}</p>
        </div>
        <Button className="gap-2" onClick={openAdd}><Plus className="w-4 h-4" /> {t('addClient')}</Button>
      </div>

      <div className="relative max-w-sm mb-6">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder={t('searchClients')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 search-input" />
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('name')}</th>
                <th>{t('contact')}</th>
                <th>{t('license')}</th>
                <th>{t('rentals')}</th>
                <th>{t('joined')}</th>
                <th>{t('status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client, i) => (
                <motion.tr key={client.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                  <td className="font-medium text-foreground">{client.name}</td>
                  <td>
                    <div className="space-y-1">
                      {client.email && <div className="flex items-center gap-1.5 text-muted-foreground"><Mail className="w-3 h-3" />{client.email}</div>}
                      <div className="flex items-center gap-1.5 text-muted-foreground"><Phone className="w-3 h-3" />{client.phone}</div>
                    </div>
                  </td>
                  <td className="font-mono text-xs text-muted-foreground">{client.license_no}</td>
                  <td className="text-foreground font-medium">{client.total_rentals}</td>
                  <td className="text-muted-foreground">{client.join_date}</td>
                  <td>
                    {client.blacklisted ? (
                      <span className="status-overdue flex items-center gap-1"><Ban className="w-3 h-3" /> {t('blacklisted')}</span>
                    ) : (
                      <span className="status-available">{t('active')}</span>
                    )}
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(client)} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
                      <button onClick={() => { setBlacklistTarget(client); setBlacklistReason(''); }} className="p-1.5 rounded-lg hover:bg-warning/10 transition-colors" title={client.blacklisted ? t('unblacklist') : t('blacklist')}><ShieldOff className="w-3.5 h-3.5 text-warning" /></button>
                      <button onClick={() => setDeleteTarget(client)} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? t('editClient') : t('addNewClient')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="space-y-1.5 col-span-2"><Label>{t('fullName')}</Label><Input value={form.name} onChange={e => set('name', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('phone')}</Label><Input value={form.phone} onChange={e => set('phone', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('email')}</Label><Input value={form.email ?? ''} onChange={e => set('email', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('licenseNumber')}</Label><Input value={form.license_no} onChange={e => set('license_no', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('licenseExpiry')}</Label><Input type="date" value={form.license_expiry} onChange={e => set('license_expiry', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5"><Label>{t('nationalId')}</Label><Input value={form.national_id ?? ''} onChange={e => set('national_id', e.target.value)} className="search-input" /></div>
            <div className="space-y-1.5 col-span-2"><Label>{t('address')}</Label><Input value={form.address ?? ''} onChange={e => set('address', e.target.value)} className="search-input" /></div>
          </div>
          <Button className="w-full mt-4" onClick={handleSave} disabled={createClient.isPending || updateClient.isPending}>
            {createClient.isPending || updateClient.isPending ? t('saving') : t('saveClient')}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Blacklist Dialog */}
      <Dialog open={!!blacklistTarget} onOpenChange={(o) => !o && setBlacklistTarget(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader><DialogTitle>{blacklistTarget?.blacklisted ? t('unblacklist') : t('blacklist')}: {blacklistTarget?.name}</DialogTitle></DialogHeader>
          {!blacklistTarget?.blacklisted && (
            <div className="space-y-1.5 mt-4">
              <Label>{t('reason')}</Label>
              <Textarea value={blacklistReason} onChange={e => setBlacklistReason(e.target.value)} className="search-input" rows={3} />
            </div>
          )}
          <Button className="w-full mt-4" variant={blacklistTarget?.blacklisted ? 'outline' : 'destructive'} onClick={handleToggleBlacklist} disabled={toggleBlacklist.isPending}>
            {blacklistTarget?.blacklisted ? t('unblacklist') : t('blacklist')}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-destructive" />{t('confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteClientConfirm')} <strong>{deleteTarget?.name}</strong>?</AlertDialogDescription>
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

