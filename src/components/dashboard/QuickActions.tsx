import { motion } from 'framer-motion';
import { Plus, Car, FileText, CalendarPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';

export default function QuickActions() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const actions = [
    { icon: FileText, label: t('newRental'), path: '/rentals', color: 'bg-primary/10 text-primary hover:bg-primary/20' },
    { icon: Car, label: t('addVehicle'), path: '/vehicles', color: 'bg-success/10 text-success hover:bg-success/20' },
    { icon: CalendarPlus, label: t('newReservation'), path: '/reservations', color: 'bg-warning/10 text-warning hover:bg-warning/20' },
  ];

  return (
    <div className="flex gap-3 mb-8">
      {actions.map((action, i) => (
        <motion.button
          key={action.path}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 * i }}
          onClick={() => navigate(action.path)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${action.color}`}
        >
          <action.icon className="w-4 h-4" />
          {action.label}
        </motion.button>
      ))}
    </div>
  );
}
