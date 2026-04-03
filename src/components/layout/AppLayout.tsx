import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Search, User, Sun, Moon, Globe, LogOut } from 'lucide-react';
import { useI18n, Locale } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useEffect } from 'react';
import NotificationDropdown from '@/components/notifications/NotificationDropdown';
import { useAuth } from '@/contexts/AuthContext';

const localeLabels: Record<Locale, string> = { ar: 'عربي', en: 'EN', fr: 'FR' };
const localeOrder: Locale[] = ['ar', 'en', 'fr'];

export default function AppLayout() {
  const { t, locale, setLocale, dir } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  useEffect(() => {
    document.documentElement.setAttribute('dir', dir);
  }, [dir]);

  const nextLocale = () => {
    const idx = localeOrder.indexOf(locale);
    setLocale(localeOrder[(idx + 1) % localeOrder.length]);
  };

  return (
    <div className={`flex min-h-screen bg-background ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
      <Sidebar />
      <div className={`flex-1 ${dir === 'rtl' ? 'mr-[260px]' : 'ml-[260px]'}`}>
        {/* Top bar */}
        <header className="h-16 border-b border-border/50 flex items-center justify-between px-8 bg-background/80 backdrop-blur-md sticky top-0 z-30">
          <div className={`flex items-center gap-3 flex-1 max-w-md ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none w-full"
              dir={dir}
            />
          </div>
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted/50 transition-colors" title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
              {theme === 'dark' ? <Sun className="w-5 h-5 text-muted-foreground" /> : <Moon className="w-5 h-5 text-muted-foreground" />}
            </button>
            {/* Language toggle */}
            <button onClick={nextLocale} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-muted/50 transition-colors text-sm font-medium text-muted-foreground">
              <Globe className="w-4 h-4" />
              {localeLabels[locale]}
            </button>
            <NotificationDropdown />
            <div className={`flex items-center gap-3 ${dir === 'rtl' ? 'pr-4 border-r' : 'pl-4 border-l'} border-border/50`}>
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-foreground">{user?.username ?? t('admin')}</p>
                <p className="text-xs text-muted-foreground">{user?.role === 'admin' ? t('manager') : 'Staff'}</p>
              </div>
              <button
                onClick={logout}
                title="تسجيل الخروج"
                className="p-2 rounded-lg hover:bg-red-500/10 hover:text-red-400 transition-colors text-muted-foreground"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
        {/* Content */}
        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
