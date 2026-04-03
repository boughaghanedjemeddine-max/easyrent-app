import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, AlertTriangle, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2, Calendar, Car, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/lib/i18n';
import { useReservations, useCreateReservation, useCancelReservation, useCheckAvailability } from '@/hooks/useReservations';
import { useVehicles } from '@/hooks/useVehicles';
import { useClients } from '@/hooks/useClients';
import { useRentals } from '@/hooks/useRentals';

const STATUS_COLOR: Record<string, string> = {
  confirmed:  'bg-emerald-600 text-white',
  pending:    'bg-amber-500 text-white',
  cancelled:  'bg-red-600/80 text-white',
  converted:  'bg-blue-600 text-white',
};
const RENTAL_COLOR = 'bg-teal-600 text-white';

const STATUS_CELL_BORDER: Record<string, string> = {
  confirmed: 'border-emerald-500/60',
  pending:   'border-amber-500/60',
  cancelled: 'border-red-500/40',
  converted: 'border-blue-500/60',
};

// 0 = Sun ... 6 = Sat. Returns 0-based index where Mon = 0
function mondayOffset(date: Date) {
  return (date.getDay() + 6) % 7;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

const MONTH_NAMES_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTH_NAMES_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

export default function Reservations() {
  const { t, dir, locale } = useI18n();

  // Calendar navigation
  const today = new Date();
  const [calYear,  setCalYear]  = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth()); // 0-based

  // Selected day for detail panel
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  // Form state
  const emptyForm = { client_id: '', vehicle_id: '', start_date: '', end_date: '', deposit: '', notes: '' };
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [avail, setAvail] = useState<{ available: boolean; conflict?: string } | null>(null);
  const [availChecking, setAvailChecking] = useState(false);

  const set = (k: keyof typeof emptyForm, v: string) => setForm(f => ({ ...f, [k]: v }));

  const { data: reservations = [], isLoading } = useReservations();
  const { data: vehicles = [] }  = useVehicles();
  const { data: clients = [] }   = useClients();
  const { data: rentals = [] }   = useRentals();
  const createReservation        = useCreateReservation();
  const cancelReservation        = useCancelReservation();
  const checkAvailability        = useCheckAvailability();

  const [cancelTarget, setCancelTarget] = useState<{ id: number; client_name?: string } | null>(null);

  // Check availability whenever vehicle + both dates are set
  useEffect(() => {
    if (!form.vehicle_id || !form.start_date || !form.end_date) { setAvail(null); return; }
    if (form.end_date <= form.start_date) { setAvail(null); return; }
    let cancelled = false;
    setAvailChecking(true);
    checkAvailability(form.vehicle_id, form.start_date, form.end_date)
      .then(r => { if (!cancelled) setAvail(r); })
      .catch(() => { if (!cancelled) setAvail(null); })
      .finally(() => { if (!cancelled) setAvailChecking(false); });
    return () => { cancelled = true; };
  }, [form.vehicle_id, form.start_date, form.end_date]);

  // Month navigation
  const prevMonth = () => { if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); } else setCalMonth(m => m - 1); };
  const nextMonth = () => { if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); } else setCalMonth(m => m + 1); };

  // Build calendar cells
  const totalDays = daysInMonth(calYear, calMonth);
  const firstOffset = mondayOffset(new Date(calYear, calMonth, 1));
  const cells: (Date | null)[] = [
    ...Array(firstOffset).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => new Date(calYear, calMonth, i + 1)),
  ];
  // Pad end to complete last row
  while (cells.length % 7 !== 0) cells.push(null);

  // Fix: use local date string to avoid UTC timezone shift
  const dayStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const getEventsForDay = (day: Date) => {
    const ds = dayStr(day);
    const res = reservations.filter(r => r.status !== 'cancelled' && ds >= r.start_date && ds <= r.end_date);
    const ren = rentals.filter(r => r.status === 'active' && ds >= r.start_date && ds <= r.end_date);
    return { res, ren };
  };

  const handleCreate = () => {
    createReservation.mutate(
      { ...form, deposit: form.deposit ? Number(form.deposit) : 0 } as Parameters<typeof createReservation.mutate>[0],
      {
        onSuccess: () => {
          setDialogOpen(false);
          setForm(emptyForm);
          setAvail(null);
        },
      }
    );
  };

  const DAY_HEADERS = locale === 'ar'
    ? ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map((_, i, a) => a[(i + 1) % 7])
    : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  const monthLabel = locale === 'ar'
    ? `${MONTH_NAMES_AR[calMonth]} ${calYear}`
    : `${MONTH_NAMES_EN[calMonth]} ${calYear}`;

  const todayStr = dayStr(today);

  return (
    <div dir={dir}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('reservationsTitle')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('calendarView')} · {reservations.filter(r => r.status !== 'cancelled').length} {t('reservations')}
          </p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4" /> {t('newReservation')}
        </Button>
      </div>

      {/* Calendar */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors">
            {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <span className="text-base font-semibold">{monthLabel}</span>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors">
            {dir === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 mb-3 text-[11px]">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> {t('confirmed')}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500 inline-block" /> {t('pending')}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-600 inline-block" /> {t('converted')}</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-teal-600 inline-block" /> {t('activeRentals')}</span>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAY_HEADERS.map((d, i) => (
            <div key={i} className="text-center text-[11px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, i) => {
            if (!day) return <div key={i} className="min-h-[110px] rounded-xl" />;
            const { res, ren } = getEventsForDay(day);
            const ds = dayStr(day);
            const isToday = ds === todayStr;
            const isSelected = selectedDay ? dayStr(selectedDay) === ds : false;
            const isOtherMonth = day.getMonth() !== calMonth;
            const totalEvents = res.length + ren.length;
            const hasEvents = totalEvents > 0;

            // dominant border when has events
            const firstResStatus = res[0]?.status;
            const eventBorder = hasEvents
              ? (firstResStatus ? STATUS_CELL_BORDER[firstResStatus] : 'border-teal-500/60')
              : '';

            return (
              <div
                key={i}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`min-h-[110px] rounded-xl border-2 p-2 cursor-pointer transition-all select-none flex flex-col ${
                  isSelected
                    ? 'border-primary bg-primary/15 ring-2 ring-primary/50'
                    : isToday
                    ? 'border-primary/70 bg-primary/8'
                    : isOtherMonth
                    ? 'border-border/10 opacity-25 pointer-events-none'
                    : hasEvents
                    ? `${eventBorder} bg-muted/10 hover:bg-muted/20`
                    : 'border-border/20 hover:border-primary/30 hover:bg-muted/10'
                }`}
              >
                {/* Day number row */}
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-sm font-bold leading-none ${
                    isSelected ? 'text-primary' : isToday ? 'text-primary' : 'text-foreground/80'
                  }`}>
                    {day.getDate()}
                  </span>
                  {totalEvents > 0 && (
                    <span className="text-[10px] font-bold bg-primary text-primary-foreground rounded-full w-4 h-4 flex items-center justify-center leading-none">
                      {totalEvents}
                    </span>
                  )}
                </div>

                {/* Event bars — solid colored, easy to see */}
                <div className="flex flex-col gap-0.5 flex-1">
                  {res.slice(0, 3).map(r => (
                    <div
                      key={r.id}
                      className={`text-[10px] px-1.5 py-[3px] rounded font-semibold truncate ${
                        STATUS_COLOR[r.status] ?? 'bg-slate-600 text-white'
                      }`}
                      title={`${r.client_name} — ${r.vehicle_name}`}
                    >
                      {r.vehicle_name || r.client_name}
                    </div>
                  ))}
                  {ren.slice(0, Math.max(0, 3 - res.length)).map(r => (
                    <div
                      key={`rental-${r.id}`}
                      className={`text-[10px] px-1.5 py-[3px] rounded font-semibold truncate ${RENTAL_COLOR}`}
                      title={`${r.client_name} — ${r.vehicle_name}`}
                    >
                      {r.vehicle_name || r.client_name}
                    </div>
                  ))}
                  {totalEvents > 3 && (
                    <div className="text-[9px] text-primary font-semibold px-1 mt-0.5">
                      +{totalEvents - 3}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Day detail panel */}
        <AnimatePresence>
          {selectedDay && (() => {
            const { res, ren } = getEventsForDay(selectedDay);
            const fmtDate = (d: string) => new Date(d).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' });
            return (
              <motion.div
                key="day-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-sm">
                      {selectedDay.toLocaleDateString(locale === 'ar' ? 'ar-DZ' : locale === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <button onClick={() => setSelectedDay(null)} className="p-1 rounded-lg hover:bg-muted/40 transition-colors">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>

                {res.length === 0 && ren.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {locale === 'ar' ? 'لا توجد حجوزات في هذا اليوم' : locale === 'fr' ? 'Aucune réservation ce jour' : 'No reservations on this day'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {res.map(r => {
                      const cardBg =
                        r.status === 'confirmed' ? 'bg-emerald-600/15 border-emerald-500/40' :
                        r.status === 'pending'   ? 'bg-amber-500/15 border-amber-500/40' :
                        r.status === 'converted' ? 'bg-blue-600/15 border-blue-500/40' :
                        'bg-red-600/10 border-red-500/30';
                      const badgeBg =
                        r.status === 'confirmed' ? 'bg-emerald-600 text-white' :
                        r.status === 'pending'   ? 'bg-amber-500 text-white' :
                        r.status === 'converted' ? 'bg-blue-600 text-white' :
                        'bg-red-600 text-white';
                      return (
                        <div key={r.id} className={`rounded-lg border p-3 ${cardBg}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 mb-1">
                                <Car className="w-3.5 h-3.5 shrink-0 text-foreground/70" />
                                <span className="text-xs font-bold truncate text-foreground">{r.vehicle_name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 mb-1">
                                <User className="w-3.5 h-3.5 shrink-0 text-foreground/50" />
                                <span className="text-xs truncate text-foreground/80">{r.client_name}</span>
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-1">
                                {fmtDate(r.start_date)} → {fmtDate(r.end_date)}
                              </div>
                            </div>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${badgeBg}`}>
                              {t(r.status as any)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {ren.map(r => (
                      <div key={`rental-${r.id}`} className="rounded-lg border border-teal-500/40 bg-teal-600/15 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Car className="w-3.5 h-3.5 shrink-0 text-foreground/70" />
                              <span className="text-xs font-bold truncate text-foreground">{r.vehicle_name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <User className="w-3.5 h-3.5 shrink-0 text-foreground/50" />
                              <span className="text-xs truncate text-foreground/80">{r.client_name}</span>
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-1">
                              {fmtDate(r.start_date)} → {fmtDate(r.end_date)}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 bg-teal-600 text-white">
                            {locale === 'ar' ? 'إيجار' : locale === 'fr' ? 'Location' : 'Rental'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </motion.div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-10 text-muted-foreground">{t('loading')}</div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card overflow-hidden mt-5">
          <div className="p-6 pb-0"><h3 className="text-base font-semibold">{t('upcomingReservations')}</h3></div>
          <table className="data-table mt-4">
            <thead>
              <tr>
                <th>{t('client')}</th>
                <th>{t('vehicle')}</th>
                <th>{t('start')}</th>
                <th>{t('end')}</th>
                <th>{t('deposit')}</th>
                <th>{t('status')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reservations.map(r => (
                <tr key={r.id}>
                  <td className="font-medium text-foreground">{r.client_name}</td>
                  <td>{r.vehicle_name}</td>
                  <td className="text-muted-foreground">{r.start_date}</td>
                  <td className="text-muted-foreground">{r.end_date}</td>
                  <td className="text-muted-foreground">{(r as any).deposit ?? '—'}</td>
                  <td>
                    <span className={`status-badge ${
                      r.status === 'confirmed' ? 'bg-success/15 text-success' :
                      r.status === 'pending'   ? 'bg-warning/15 text-warning' :
                      r.status === 'converted' ? 'bg-blue-500/15 text-blue-400' :
                      'bg-destructive/15 text-destructive'
                    }`}>
                      {t(r.status as any)}
                    </span>
                  </td>
                  <td>
                    {r.status !== 'cancelled' && r.status !== 'converted' && (
                      <button
                        onClick={() => setCancelTarget({ id: r.id, client_name: r.client_name })}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors"
                        title={t('cancel')}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={!!cancelTarget} onOpenChange={open => { if (!open) setCancelTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmCancelTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget?.client_name
                ? `${t('confirmCancelBody')} — ${cancelTarget.client_name}`
                : t('confirmCancelBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCancelTarget(null)}>{t('no')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={() => { if (cancelTarget) { cancelReservation.mutate(cancelTarget.id); setCancelTarget(null); } }}
            >
              {t('yesCancel')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={open => { setDialogOpen(open); if (!open) { setForm(emptyForm); setAvail(null); } }}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader><DialogTitle>{t('newReservation')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {/* Client */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('client')}</Label>
              <Select value={form.client_id} onValueChange={v => set('client_id', v)}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectClient')} /></SelectTrigger>
                <SelectContent>
                  {clients.filter(c => !c.blacklisted).map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Vehicle */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('vehicle')}</Label>
              <Select value={form.vehicle_id} onValueChange={v => set('vehicle_id', v)}>
                <SelectTrigger className="search-input"><SelectValue placeholder={t('selectVehicle')} /></SelectTrigger>
                <SelectContent>
                  {vehicles.filter(v => v.status === 'available' || v.status === 'reserved').map(v => (
                    <SelectItem key={v.id} value={String(v.id)}>{v.brand} {v.model} — {v.plate}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Dates */}
            <div className="space-y-1.5">
              <Label>{t('start')}</Label>
              <Input type="date" value={form.start_date} onChange={e => set('start_date', e.target.value)} className="search-input" />
            </div>
            <div className="space-y-1.5">
              <Label>{t('end')}</Label>
              <Input type="date" value={form.end_date} onChange={e => set('end_date', e.target.value)} className="search-input" />
            </div>
            {/* Availability indicator */}
            {(availChecking || avail) && (
              <div className="col-span-2">
                {availChecking ? (
                  <p className="text-xs text-muted-foreground animate-pulse">جاري التحقق من التوفر…</p>
                ) : avail?.available ? (
                  <p className="flex items-center gap-1.5 text-xs text-success"><CheckCircle2 className="w-3.5 h-3.5" /> المركبة متاحة في هذه الفترة</p>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {avail?.conflict === 'rental' ? 'المركبة مؤجرة في هذه الفترة' : 'المركبة محجوزة في هذه الفترة'}
                  </p>
                )}
              </div>
            )}
            {/* Deposit */}
            <div className="space-y-1.5">
              <Label>{t('deposit')}</Label>
              <Input type="number" min="0" value={form.deposit} onChange={e => set('deposit', e.target.value)} className="search-input" placeholder="0" />
            </div>
            {/* Notes */}
            <div className="space-y-1.5 col-span-2">
              <Label>{t('notes')}</Label>
              <Textarea value={form.notes} onChange={e => set('notes', e.target.value)} className="search-input resize-none" rows={2} />
            </div>
          </div>
          <Button
            className="w-full mt-4"
            onClick={handleCreate}
            disabled={createReservation.isPending || availChecking || (avail !== null && !avail.available)}
          >
            {createReservation.isPending ? t('saving') : t('save')}
          </Button>
          {createReservation.isError && (
            <p className="text-destructive text-sm mt-2 text-center">{String(createReservation.error)}</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
