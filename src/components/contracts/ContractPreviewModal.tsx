import { useState } from 'react';
import type { RentalRow } from '@/electron.d';
import { generateFrenchContractHTML, generateArabicContractHTML, getContractDefaults } from '@/lib/contract-generator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, Download, Eye, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useSettings } from '@/hooks/useAnalytics';
import { toast } from 'sonner';

interface Props {
  rental: RentalRow;
  open: boolean;
  onClose: () => void;
}

type Lang = 'fr' | 'ar';

export default function ContractPreviewModal({ rental, open, onClose }: Props) {
  const [lang, setLang] = useState<Lang>('fr');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const { t, currency } = useI18n();
  const { data: settings } = useSettings();

  const defaults = getContractDefaults(settings);

  const contractNo = rental.contract_no ?? String(rental.id);
  const safeName = rental.client_name?.replace(/\s+/g, '_') ?? 'client';

  // ── HTML preview (both langs) ───────────────────────────────────────────────
  const getHtml = (l: Lang) =>
    l === 'fr'
      ? generateFrenchContractHTML({ rental, ...defaults })
      : generateArabicContractHTML({ rental, ...defaults });

  const handlePreview = () => {
    const html = getHtml(lang);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
  };

  // ── Download via Electron printToPDF (both langs) ───────────────────────────
  const handleDownload = async () => {
    if (!window.electronAPI?.pdf) {
      toast.error('PDF generation not available');
      return;
    }
    setDownloading(true);
    try {
      const html = getHtml(lang);
      const filename =
        lang === 'fr'
          ? `contrat_${contractNo}_${safeName}.pdf`
          : `aqd_${contractNo}_${safeName}.pdf`;
      const result = await window.electronAPI.pdf.generateFromHtml(html, filename);
      if (result.success) {
        toast.success(
          lang === 'fr'
            ? `Contrat enregistré : ${result.path}`
            : `تم حفظ العقد في: ${result.path}`
        );
      } else {
        toast.error(result.error ?? 'Échec de la génération du PDF');
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleClose = () => {
    if (previewUrl) { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            {t('generateContractTitle')} — {rental.client_name}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 flex-1 overflow-hidden">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              [t('vehicle'), rental.vehicle_name],
              [t('period'), `${rental.start_date} → ${rental.end_date}`],
              [t('total'), currency(rental.total_amount)],
              [t('status'), t(rental.status as any)],
            ].map(([label, value]) => (
              <div key={label} className="bg-muted/30 rounded-lg p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-medium text-foreground mt-0.5 capitalize">{value}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{t('template')}:</span>
            <div className="flex gap-2">
              <button onClick={() => { setLang('fr'); setPreviewUrl(null); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${lang === 'fr' ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>
                🇫🇷 {t('french')}
              </button>
              <button onClick={() => { setLang('ar'); setPreviewUrl(null); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${lang === 'ar' ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:text-foreground'}`}>
                🇩🇿 {t('arabic')}
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={handlePreview} variant="outline" className="gap-2 border-border">
              <Eye className="w-4 h-4" /> {t('preview')}
            </Button>
            <Button onClick={handleDownload} disabled={downloading} className="gap-2">
              <Download className="w-4 h-4" />
              {downloading ? 'جارٍ الإنشاء...' : t('downloadPdf')}
            </Button>
          </div>

          {previewUrl && (
            <div className="flex-1 min-h-[400px] rounded-lg overflow-hidden border border-border relative">
              <button onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}
                className="absolute top-2 right-2 z-10 p-1.5 rounded-md bg-card/90 hover:bg-muted transition-colors">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
              <iframe
                src={previewUrl}
                className="w-full h-full min-h-[400px]"
                title="Contract Preview"
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
