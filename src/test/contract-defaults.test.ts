import { describe, it, expect } from 'vitest';
import { getContractDefaults } from '@/lib/contract-generator';

describe('getContractDefaults', () => {
  it('returns hardcoded defaults when no settings are supplied', () => {
    const d = getContractDefaults();
    expect(d.companyName).toBe('EasyRent');
    expect(d.companyAddress).toBe('الجزائر');
    expect(d.companyPhone).toBe('+213 00 00 00 00');
    expect(d.currencySymbol).toBe('د.ج');
  });

  it('returns hardcoded defaults when settings object is empty', () => {
    const d = getContractDefaults({});
    expect(d.companyName).toBe('EasyRent');
    expect(d.currencySymbol).toBe('د.ج');
  });

  it('overrides company name from settings', () => {
    const d = getContractDefaults({ company_name: 'AutoLoc Oran' });
    expect(d.companyName).toBe('AutoLoc Oran');
  });

  it('overrides currency symbol from settings', () => {
    const d = getContractDefaults({ currency_symbol: 'EUR' });
    expect(d.currencySymbol).toBe('EUR');
  });

  it('overrides all four defaults together', () => {
    const d = getContractDefaults({
      company_name: 'El-Riad Cars',
      company_address: '12 Rue Ben Badis, Alger',
      company_phone: '+213 21 00 00 00',
      currency_symbol: 'DZD',
    });
    expect(d.companyName).toBe('El-Riad Cars');
    expect(d.companyAddress).toBe('12 Rue Ben Badis, Alger');
    expect(d.companyPhone).toBe('+213 21 00 00 00');
    expect(d.currencySymbol).toBe('DZD');
  });

  it('keeps defaults for fields that are not overridden', () => {
    const d = getContractDefaults({ company_name: 'Karim Autos' });
    expect(d.companyAddress).toBe('الجزائر');
    expect(d.companyPhone).toBe('+213 00 00 00 00');
    expect(d.currencySymbol).toBe('د.ج');
  });
});
