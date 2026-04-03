import { describe, it, expect } from 'vitest';
import {
  computeRentalDays,
  computeTotalAmount,
  computeLateFee,
  isOverdue,
  formatContractNo,
  computeUtilizationPct,
  computeCollectionRate,
} from '@/lib/business-rules';

// ─── computeRentalDays ────────────────────────────────────────────────────────
describe('computeRentalDays', () => {
  it('returns 1 for a same-day rental', () => {
    expect(computeRentalDays('2025-01-10', '2025-01-10')).toBe(1);
  });

  it('returns 3 for a 3-day rental', () => {
    expect(computeRentalDays('2025-01-01', '2025-01-04')).toBe(3);
  });

  it('returns 7 for a weekly rental', () => {
    expect(computeRentalDays('2025-03-01', '2025-03-08')).toBe(7);
  });

  it('handles month boundary correctly (Jan→Feb)', () => {
    expect(computeRentalDays('2025-01-30', '2025-02-02')).toBe(3);
  });

  it('minimum is 1 even if end < start (data entry error)', () => {
    expect(computeRentalDays('2025-05-10', '2025-05-05')).toBe(1);
  });
});

// ─── computeTotalAmount ───────────────────────────────────────────────────────
describe('computeTotalAmount', () => {
  it('multiplies daily rate by number of days', () => {
    expect(computeTotalAmount(100, '2025-01-01', '2025-01-04')).toBe(300);
  });

  it('charges at least 1 day minimum', () => {
    expect(computeTotalAmount(200, '2025-01-01', '2025-01-01')).toBe(200);
  });

  it('handles fractional daily rates', () => {
    expect(computeTotalAmount(99.5, '2025-01-01', '2025-01-03')).toBeCloseTo(199);
  });
});

// ─── computeLateFee ───────────────────────────────────────────────────────────
describe('computeLateFee', () => {
  it('returns 0 when returned on time', () => {
    expect(computeLateFee('2025-01-10', '2025-01-10', 100)).toBe(0);
  });

  it('returns 0 when returned early', () => {
    expect(computeLateFee('2025-01-10', '2025-01-08', 100)).toBe(0);
  });

  it('calculates 1-day overdue at 1.5× daily rate', () => {
    expect(computeLateFee('2025-01-10', '2025-01-11', 100)).toBe(150);
  });

  it('calculates 3-day overdue at 1.5× daily rate', () => {
    expect(computeLateFee('2025-01-10', '2025-01-13', 200)).toBe(900);
  });

  it('respects custom multiplier (2× per day)', () => {
    expect(computeLateFee('2025-01-10', '2025-01-12', 100, 2)).toBe(400);
  });
});

// ─── isOverdue ────────────────────────────────────────────────────────────────
describe('isOverdue', () => {
  it('returns true when end date is in the past and status is active', () => {
    expect(isOverdue('2020-01-01', 'active', '2025-06-01')).toBe(true);
  });

  it('returns false for completed rentals even if end date is past', () => {
    expect(isOverdue('2020-01-01', 'completed', '2025-06-01')).toBe(false);
  });

  it('returns false when end date is today', () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(isOverdue(today, 'active', today)).toBe(false);
  });

  it('returns false for cancelled rentals', () => {
    expect(isOverdue('2020-01-01', 'cancelled', '2025-06-01')).toBe(false);
  });

  it('returns false for future end dates', () => {
    expect(isOverdue('2099-12-31', 'active', '2025-06-01')).toBe(false);
  });
});

// ─── formatContractNo ─────────────────────────────────────────────────────────
describe('formatContractNo', () => {
  it('pads sequence to 4 digits', () => {
    expect(formatContractNo(2025, 1)).toBe('LOC-2025-0001');
  });

  it('handles double-digit sequence', () => {
    expect(formatContractNo(2025, 42)).toBe('LOC-2025-0042');
  });

  it('handles sequence at boundary (9999)', () => {
    expect(formatContractNo(2025, 9999)).toBe('LOC-2025-9999');
  });

  it('uses provided year', () => {
    expect(formatContractNo(2026, 1)).toBe('LOC-2026-0001');
  });
});

// ─── computeUtilizationPct ────────────────────────────────────────────────────
describe('computeUtilizationPct', () => {
  it('returns 0 when no vehicles', () => {
    expect(computeUtilizationPct(0, 0, 0)).toBe(0);
  });

  it('returns 50% for half the fleet active', () => {
    expect(computeUtilizationPct(5, 0, 10)).toBe(50);
  });

  it('includes overdue rentals in numerator', () => {
    expect(computeUtilizationPct(3, 2, 10)).toBe(50);
  });

  it('returns 100% when all vehicles are rented', () => {
    expect(computeUtilizationPct(8, 2, 10)).toBe(100);
  });

  it('rounds to nearest integer', () => {
    expect(computeUtilizationPct(1, 0, 3)).toBe(33);
  });
});

// ─── computeCollectionRate ────────────────────────────────────────────────────
describe('computeCollectionRate', () => {
  it('returns 0 when total is 0', () => {
    expect(computeCollectionRate(0, 0)).toBe(0);
  });

  it('returns 100 when fully paid', () => {
    expect(computeCollectionRate(1000, 1000)).toBe(100);
  });

  it('returns 50 when half is paid', () => {
    expect(computeCollectionRate(500, 1000)).toBe(50);
  });

  it('rounds down correctly', () => {
    expect(computeCollectionRate(333, 1000)).toBe(33);
  });

  it('returns 75 for ¾ paid', () => {
    expect(computeCollectionRate(750, 1000)).toBe(75);
  });
});
