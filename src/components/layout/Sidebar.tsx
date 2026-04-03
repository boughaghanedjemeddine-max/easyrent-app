import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Car, Users, FileText, CalendarDays, 
  CreditCard, Wrench, BarChart3, ChevronLeft, ChevronRight, Wallet, Settings, DollarSign, LogOut
} from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useI18n, TranslationKey } from '@/lib/i18n';
import { useAuth } from '@/contexts/AuthContext';

const navItems: { path: string; icon: typeof LayoutDashboard; labelKey: TranslationKey }[] = [
  { path: '/', icon: LayoutDashboard, labelKey: 'navDashboard' },
  { path: '/vehicles', icon: Car, labelKey: 'navVehicles' },
  { path: '/clients', icon: Users, labelKey: 'navClients' },
  { path: '/rentals', icon: FileText, labelKey: 'navRentals' },
  { path: '/reservations', icon: CalendarDays, labelKey: 'navReservations' },
  { path: '/payments', icon: CreditCard, labelKey: 'navPayments' },
  { path: '/maintenance', icon: Wrench, labelKey: 'navOperationalCosts' },
  { path: '/analytics', icon: BarChart3, labelKey: 'navAnalytics' },
  { path: '/financial', icon: Wallet, labelKey: 'navFinancial' },
  { path: '/settings', icon: Settings, labelKey: 'navSettings' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { t, dir } = useI18n();
  const { user, logout } = useAuth();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className={`h-screen bg-sidebar border-sidebar-border flex flex-col fixed top-0 z-40 ${dir === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'}`}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-sidebar-border">
        <img src="/icon.png" alt="EasyRent" className="w-9 h-9 rounded-lg flex-shrink-0 object-contain" />
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              className={`${dir === 'rtl' ? 'mr-3' : 'ml-3'} overflow-hidden whitespace-nowrap`}
            >
              <h1 className="text-base font-bold text-foreground tracking-tight">EasyRent</h1>
              <p className="text-[10px] text-muted-foreground -mt-0.5">{t('appSubtitle')}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={isActive ? 'nav-item-active' : 'nav-item'}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    {t(item.labelKey)}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
          );
        })}
      </nav>

      {/* User info + Logout */}
      <div className="px-3 py-2 border-t border-sidebar-border">
        <div className={`flex items-center gap-2 p-2 rounded-lg bg-muted/40 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 text-xs font-bold text-primary uppercase">
            {user?.username?.[0] ?? 'U'}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 overflow-hidden min-w-0"
              >
                <p className="text-xs font-medium text-foreground truncate">{user?.username}</p>
                <p className="text-[10px] text-muted-foreground">{user?.role === 'admin' ? 'مشرف' : 'موظف'}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            onClick={logout}
            title="تسجيل الخروج"
            className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0 p-1 rounded"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Version / About — shown at bottom of sidebar */}
      <div className={`px-3 pb-1 ${collapsed ? 'hidden' : ''}`}>
        <button
          onClick={() => (window as any).electronAPI?.showAbout?.()}
          className="w-full text-center text-xs text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors py-1 rounded leading-relaxed"
        >
          EasyRent v1.0.0
          <br />
          <span className="text-muted-foreground/25">developed by THRONE</span>
        </button>
      </div>

      {/* Collapse toggle */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="nav-item w-full justify-center"
        >
          {dir === 'rtl'
            ? (collapsed ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />)
            : (collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />)
          }
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                {t('collapse')}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
