import jsPDF from 'jspdf';
import type { RentalRow, AppSettings } from '@/electron.d';

interface ContractData {
  rental: RentalRow;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  currencySymbol?: string;
}

function getDayCount(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

export function generateFrenchContract(data: ContractData): jsPDF {
  const { rental, companyName, companyAddress, companyPhone, currencySymbol = 'DA' } = data;
  const doc = new jsPDF();
  const days = getDayCount(rental.start_date, rental.end_date);
  const dailyRate = days > 0 ? Math.round(rental.total_amount / days) : rental.total_amount;
  const w = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(20, 30, 48);
  doc.rect(0, 0, w, 40, 'F');
  doc.setFillColor(56, 152, 236);
  doc.rect(0, 38, w, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(companyName, 20, 22);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${companyAddress}  |  ${companyPhone}`, 20, 32);

  // Title
  doc.setTextColor(20, 30, 48);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('CONTRAT DE LOCATION DE VÉHICULE', w / 2, 58, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(`Contrat N°: ${rental.contract_no ?? rental.id}`, w / 2, 66, { align: 'center' });
  doc.text(`Date d'émission: ${new Date().toLocaleDateString('fr-FR')}`, w / 2, 72, { align: 'center' });

  let y = 86;
  const sectionTitle = (title: string) => {
    doc.setFillColor(240, 244, 248);
    doc.roundedRect(14, y - 5, w - 28, 8, 1, 1, 'F');
    doc.setTextColor(20, 30, 48);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 20, y);
    y += 10;
  };

  const field = (label: string, value: string) => {
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(label, 24, y);
    doc.setTextColor(20, 30, 48);
    doc.setFont('helvetica', 'bold');
    doc.text(value, 80, y);
    y += 7;
  };

  // Locataire
  sectionTitle('INFORMATIONS DU LOCATAIRE');
  field('Nom complet:', rental.client_name);
  field('N° Client:', String(rental.client_id));
  y += 4;

  // Véhicule
  sectionTitle('INFORMATIONS DU VÉHICULE');
  field('Véhicule:', rental.vehicle_name);
  field('Immatriculation:', rental.vehicle_plate ?? '');
  y += 4;

  // Location
  sectionTitle('DÉTAILS DE LA LOCATION');
  field('Date de début:', new Date(rental.start_date).toLocaleDateString('fr-FR'));
  field('Date de fin:', new Date(rental.end_date).toLocaleDateString('fr-FR'));
  field('Durée:', `${days} jour(s)`);
  field('Tarif journalier:', `${dailyRate} ${currencySymbol}`);
  field('Montant total:', `${rental.total_amount} ${currencySymbol}`);
  field('Montant payé:', `${rental.paid_amount} ${currencySymbol}`);
  field('Mode de paiement:', rental.payment_method === 'cash' ? 'Espèces' : rental.payment_method === 'card' ? 'Carte bancaire' : 'Virement');
  y += 4;

  // Conditions
  sectionTitle('CONDITIONS GÉNÉRALES');
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const conditions = [
    '1. Le locataire s\'engage à restituer le véhicule à la date convenue dans le même état que lors de la prise en charge.',
    '2. En cas de retard de restitution, une pénalité de 50% du tarif journalier sera appliquée par jour de retard.',
    '3. Le locataire est responsable de tout dommage causé au véhicule pendant la période de location.',
    '4. Le carburant n\'est pas inclus. Le véhicule doit être restitué avec le même niveau de carburant.',
    '5. Le sous-location du véhicule est strictement interdite.',
    '6. Le locataire doit présenter un permis de conduire valide lors de la prise en charge du véhicule.',
    '7. L\'assurance de base est incluse. Toute franchise reste à la charge du locataire.',
  ];
  conditions.forEach((c) => {
    doc.text(c, 24, y, { maxWidth: w - 48 });
    y += 8;
  });

  y += 8;

  // Signatures
  doc.setFillColor(240, 244, 248);
  doc.roundedRect(14, y - 5, w - 28, 8, 1, 1, 'F');
  doc.setTextColor(20, 30, 48);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('SIGNATURES', 20, y);
  y += 14;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('Le Loueur:', 24, y);
  doc.line(24, y + 16, 90, y + 16);
  doc.text('Le Locataire:', w / 2 + 10, y);
  doc.line(w / 2 + 10, y + 16, w - 20, y + 16);

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(20, 30, 48);
  doc.rect(0, pageH - 12, w, 12, 'F');
  doc.setTextColor(150, 160, 175);
  doc.setFontSize(7);
  doc.text(`${companyName} — Document généré électroniquement.`, w / 2, pageH - 5, { align: 'center' });

  return doc;
}

// NOTE: generateArabicContract (jsPDF) was removed.
// Arabic contracts use generateArabicContractHTML() + Electron printToPDF
// for full RTL / Arabic shaping support via Chromium.

/**
 * Produces an HTML string for the French contract.
 * Uses Electron's webContents.printToPDF() via the pdf.generateFromHtml IPC call
 * so French accented characters (é, è, ê, à, ç, ô, û...) render perfectly.
 */
export function generateFrenchContractHTML(data: ContractData): string {
  const { rental, companyName, companyAddress, companyPhone, currencySymbol = 'DA' } = data;
  const days = getDayCount(rental.start_date, rental.end_date);
  const dailyRate = days > 0 ? Math.round(rental.total_amount / days) : rental.total_amount;

  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

  const paymentLabel =
    rental.payment_method === 'cash' ? 'Espèces' :
    rental.payment_method === 'card' ? 'Carte bancaire' : 'Virement bancaire';

  const field = (label: string, value: string | number) =>
    `<tr><td class="label">${label}</td><td class="value">${value}</td></tr>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=794">
<title>Contrat de Location</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 13px;
    color: #1a2030;
    background: #fff;
  }
  .header {
    background: #14202f;
    color: #fff;
    padding: 22px 32px 16px;
    position: relative;
  }
  .header-bar { position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background: #3898ec; }
  .header h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  .header p  { font-size: 11px; color: #a0aec0; }
  .title-block {
    text-align: center;
    padding: 18px 32px 10px;
    border-bottom: 1px solid #e2e8f0;
  }
  .title-block h2 { font-size: 18px; font-weight: 700; color: #14202f; text-transform: uppercase; }
  .title-block .meta { font-size: 11px; color: #64748b; margin-top: 5px; }
  .content { padding: 18px 32px; }
  .section { margin-bottom: 16px; }
  .section-title {
    background: #f0f4f8;
    color: #14202f;
    font-weight: 700;
    font-size: 13px;
    padding: 6px 12px;
    border-radius: 4px;
    margin-bottom: 8px;
  }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 5px 12px; vertical-align: top; }
  td.label { color: #64748b; width: 45%; font-weight: 500; }
  td.value { color: #14202f; font-weight: 600; }
  .conditions { font-size: 11px; color: #374151; line-height: 1.9; padding-right: 4px; }
  .conditions li { margin-bottom: 2px; }
  .signatures {
    display: flex;
    justify-content: space-between;
    margin-top: 30px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
  }
  .sig-box { width: 45%; }
  .sig-box .sig-label { font-size: 11px; color: #64748b; margin-bottom: 40px; }
  .sig-box .sig-line { border-bottom: 1px solid #94a3b8; }
  .footer {
    background: #14202f;
    color: #94a3b8;
    font-size: 10px;
    text-align: center;
    padding: 10px 32px;
    margin-top: 24px;
  }
  @media print {
    .header, .footer, .section-title { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="header">
    <h1>${companyName}</h1>
    <p>${companyAddress} &nbsp;|&nbsp; ${companyPhone}</p>
    <div class="header-bar"></div>
  </div>

  <div class="title-block">
    <h2>Contrat de Location de Véhicule</h2>
    <div class="meta">
      Contrat N° : ${rental.contract_no ?? rental.id}
      &nbsp;&nbsp;|&nbsp;&nbsp;
      Date d'émission : ${new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
  </div>

  <div class="content">
    <div class="section">
      <div class="section-title">Informations du Locataire</div>
      <table>
        ${field('Nom complet :', rental.client_name ?? '')}
        ${field('N° Client :', rental.client_id)}
      </table>
    </div>

    <div class="section">
      <div class="section-title">Informations du Véhicule</div>
      <table>
        ${field('Véhicule :', rental.vehicle_name ?? '')}
        ${field('Immatriculation :', rental.vehicle_plate ?? '')}
      </table>
    </div>

    <div class="section">
      <div class="section-title">Détails de la Location</div>
      <table>
        ${field('Date de début :', fmtDate(rental.start_date))}
        ${field('Date de fin :', fmtDate(rental.end_date))}
        ${field('Durée :', `${days} jour(s)`)}
        ${field('Tarif journalier :', `${dailyRate.toLocaleString('fr-FR')} ${currencySymbol}`)}
        ${field('Montant total :', `${rental.total_amount.toLocaleString('fr-FR')} ${currencySymbol}`)}
        ${field('Montant payé :', `${rental.paid_amount.toLocaleString('fr-FR')} ${currencySymbol}`)}
        ${rental.deposit ? field('Caution :', `${rental.deposit.toLocaleString('fr-FR')} ${currencySymbol}`) : ''}
        ${field('Mode de paiement :', paymentLabel)}
      </table>
    </div>

    <div class="section">
      <div class="section-title">Conditions Générales</div>
      <ol class="conditions">
        <li>Le locataire s'engage à restituer le véhicule à la date convenue dans le même état que lors de la prise en charge.</li>
        <li>En cas de retard de restitution, une pénalité de 50 % du tarif journalier sera appliquée par jour de retard.</li>
        <li>Le locataire est responsable de tout dommage causé au véhicule pendant la période de location.</li>
        <li>Le carburant n'est pas inclus. Le véhicule doit être restitué avec le même niveau de carburant.</li>
        <li>La sous-location du véhicule est strictement interdite.</li>
        <li>Le locataire doit présenter un permis de conduire valide lors de la prise en charge du véhicule.</li>
        <li>L'assurance de base est incluse. Toute franchise reste à la charge du locataire.</li>
      </ol>
    </div>

    <div class="signatures">
      <div class="sig-box">
        <div class="sig-label">Signature du Loueur</div>
        <div class="sig-line"></div>
      </div>
      <div class="sig-box">
        <div class="sig-label">Signature du Locataire</div>
        <div class="sig-line"></div>
      </div>
    </div>
  </div>

  <div class="footer">
    ${companyName} — Document généré électroniquement. Ce contrat a valeur juridique.
  </div>
</body>
</html>`;
}

export function getContractDefaults(settings?: Partial<AppSettings>) {
  return {
    companyName: settings?.company_name ?? 'EasyRent',
    companyAddress: settings?.company_address ?? 'الجزائر',
    companyPhone: settings?.company_phone ?? '+213 00 00 00 00',
    currencySymbol: settings?.currency_symbol ?? 'د.ج',
  };
}

/**
 * Produces an HTML string for the Arabic contract.
 * Uses Electron's webContents.printToPDF() via the pdf.generateFromHtml IPC call
 * so it renders with Chromium — full Arabic/RTL support, no font embedding needed.
 */
export function generateArabicContractHTML(data: ContractData): string {
  const { rental, companyName, companyAddress, companyPhone, currencySymbol = 'د.ج' } = data;
  const days = getDayCount(rental.start_date, rental.end_date);
  const dailyRate = days > 0 ? Math.round(rental.total_amount / days) : rental.total_amount;

  const fmt = (d: string) => new Date(d).toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });

  const field = (label: string, value: string | number) =>
    `<tr><td class="label">${label}</td><td class="value">${value}</td></tr>`;

  const paymentLabel = rental.payment_method === 'cash' ? 'نقداً' :
                       rental.payment_method === 'card' ? 'بطاقة بنكية' : 'تحويل بنكي';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=794">
<title>عقد تأجير سيارة</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
    font-size: 13px;
    color: #1a2030;
    direction: rtl;
    background: #fff;
    padding: 0;
  }
  .header {
    background: #14202f;
    color: #fff;
    padding: 24px 32px 18px;
    position: relative;
  }
  .header-bar {
    position: absolute;
    bottom: 0; right: 0; left: 0;
    height: 3px;
    background: #3898ec;
  }
  .header h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  .header p { font-size: 11px; color: #a0aec0; }
  .title-block {
    text-align: center;
    padding: 20px 32px 8px;
    border-bottom: 1px solid #e2e8f0;
  }
  .title-block h2 { font-size: 18px; font-weight: 700; color: #14202f; }
  .title-block .meta { font-size: 11px; color: #64748b; margin-top: 4px; }
  .content { padding: 20px 32px; }
  .section { margin-bottom: 18px; }
  .section-title {
    background: #f0f4f8;
    color: #14202f;
    font-weight: 700;
    font-size: 13px;
    padding: 6px 12px;
    border-radius: 4px;
    margin-bottom: 8px;
  }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 5px 12px; vertical-align: top; }
  td.label { color: #64748b; width: 45%; font-weight: 500; }
  td.value { color: #14202f; font-weight: 600; }
  .conditions { font-size: 11px; color: #374151; line-height: 1.8; }
  .conditions li { margin-bottom: 4px; }
  .signatures {
    display: flex;
    justify-content: space-between;
    margin-top: 30px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
  }
  .sig-box { width: 45%; }
  .sig-box .sig-label { font-size: 11px; color: #64748b; margin-bottom: 40px; }
  .sig-box .sig-line { border-bottom: 1px solid #94a3b8; }
  .footer {
    background: #14202f;
    color: #94a3b8;
    font-size: 10px;
    text-align: center;
    padding: 10px 32px;
    margin-top: 24px;
  }
  @media print {
    body { padding: 0; }
    .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .footer { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .section-title { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="header">
    <h1>${companyName}</h1>
    <p>${companyAddress} &nbsp;|&nbsp; ${companyPhone}</p>
    <div class="header-bar"></div>
  </div>

  <div class="title-block">
    <h2>عقد تأجير سيارة</h2>
    <div class="meta">
      رقم العقد: ${rental.contract_no ?? rental.id}
      &nbsp;&nbsp;|&nbsp;&nbsp;
      تاريخ الإصدار: ${new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
  </div>

  <div class="content">
    <div class="section">
      <div class="section-title">معلومات المستأجر</div>
      <table>
        ${field('الاسم الكامل', rental.client_name ?? '')}
        ${field('رقم العميل', rental.client_id)}
      </table>
    </div>

    <div class="section">
      <div class="section-title">معلومات السيارة</div>
      <table>
        ${field('السيارة', rental.vehicle_name ?? '')}
        ${field('رقم اللوحة', rental.vehicle_plate ?? '')}
      </table>
    </div>

    <div class="section">
      <div class="section-title">تفاصيل الإيجار</div>
      <table>
        ${field('تاريخ البداية', fmt(rental.start_date))}
        ${field('تاريخ النهاية', fmt(rental.end_date))}
        ${field('المدة', `${days} يوم`)}
        ${field('السعر اليومي', `${dailyRate} ${currencySymbol}`)}
        ${field('المبلغ الإجمالي', `${rental.total_amount.toLocaleString('ar-DZ')} ${currencySymbol}`)}
        ${field('المبلغ المدفوع', `${rental.paid_amount.toLocaleString('ar-DZ')} ${currencySymbol}`)}
        ${rental.deposit ? field('التأمين', `${rental.deposit.toLocaleString('ar-DZ')} ${currencySymbol}`) : ''}
        ${field('طريقة الدفع', paymentLabel)}
      </table>
    </div>

    <div class="section">
      <div class="section-title">الشروط العامة</div>
      <ol class="conditions">
        <li>يلتزم المستأجر بإعادة السيارة في التاريخ المتفق عليه وبنفس الحالة عند الاستلام.</li>
        <li>في حال التأخر عن موعد الإعادة، تُطبَّق غرامة قدرها 50% من السعر اليومي عن كل يوم تأخير.</li>
        <li>يتحمل المستأجر المسؤولية الكاملة عن أي ضرر يلحق بالسيارة خلال مدة الإيجار.</li>
        <li>الوقود غير مشمول في العقد؛ يجب إعادة السيارة بنفس مستوى الوقود عند الاستلام.</li>
        <li>يُمنع إعارة السيارة أو تأجيرها من الباطن لأي طرف آخر.</li>
        <li>يجب تقديم رخصة سياقة سارية المفعول عند استلام السيارة.</li>
        <li>التأمين الأساسي مشمول في العقد. أي تحمّل مالي يبقى على عاتق المستأجر.</li>
      </ol>
    </div>

    <div class="signatures">
      <div class="sig-box">
        <div class="sig-label">توقيع المؤجّر</div>
        <div class="sig-line"></div>
      </div>
      <div class="sig-box">
        <div class="sig-label">توقيع المستأجر</div>
        <div class="sig-line"></div>
      </div>
    </div>
  </div>

  <div class="footer">
    ${companyName} — هذا العقد وُلِّد إلكترونياً وله قيمة قانونية معتمدة.
  </div>
</body>
</html>`;
}
