import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import { UpdaterNotification } from "@/components/updater/UpdaterNotification";
import { DemoBanner } from "@/components/DemoBanner";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Vehicles from "./pages/Vehicles";
import Clients from "./pages/Clients";
import Rentals from "./pages/Rentals";
import Reservations from "./pages/Reservations";
import Payments from "./pages/Payments";
import Maintenance from "./pages/Maintenance";import OperationalCosts from './pages/OperationalCosts';import Analytics from "./pages/Analytics";
import Financial from "./pages/Financial";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import ActivationPage from "./pages/Activation";
import { Loader2 } from "lucide-react";
import { useState, useEffect, type ReactNode } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/** License gate — shows activation screen until a valid key is entered. */
function LicenseGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'not_activated' | 'wrong_machine'>('loading');

  useEffect(() => {
    const api = (window as any).electronAPI;
    // If running in browser (no Electron API), skip activation
    if (!api?.license) { setStatus('ok'); return; }
    const fn = api.license.status ?? api.license.check;
    fn().then((res: string | boolean) => {
      if (res === true)             setStatus('ok');
      else if (res === false)       setStatus('not_activated');
      else                          setStatus(res as any);
    });
  }, []);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  if (status === 'wrong_machine') {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-8 gap-6" dir="rtl">
        <div className="w-16 h-16 rounded-2xl bg-red-600/20 border border-red-600/40 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        </div>
        <div className="text-center max-w-sm">
          <h2 className="text-xl font-bold text-white mb-2">ترخيص غير صالح على هذا الجهاز</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            هذا المفتاح مُفعَّل على حاسوب آخر.<br />
            كل ترخيص مرتبط بجهاز واحد فقط.<br />
            أرسل رقم تعريف جهازك الجديد إلى THRONE للحصول على مفتاح جديد.
          </p>
        </div>
      </div>
    );
  }

  if (status !== 'ok') {
    return <ActivationPage onActivated={() => setStatus('ok')} />;
  }

  return <>{children}</>;
}

/** Renders login page, a boot spinner, or the full app depending on auth state. */
function AuthGate() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/rentals" element={<Rentals />} />
        <Route path="/reservations" element={<Reservations />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/maintenance" element={<OperationalCosts />} />
        <Route path="/operational-costs" element={<OperationalCosts />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/financial" element={<Financial />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <UpdaterNotification />
      <LicenseGate>
        <HashRouter>
          <AuthProvider>
            <AuthGate />
          </AuthProvider>
        </HashRouter>
      </LicenseGate>
      <DemoBanner />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
