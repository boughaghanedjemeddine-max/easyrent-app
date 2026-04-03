/**
 * Pure business-logic helpers that mirror the calculations in electron/db/ services.
 * These functions have no external dependencies so they can be unit-tested in any environment.
 */

/** Compute number of rental days (minimum 1) */
export function computeRentalDays(startDate: string, endDate: string): number {
  const ms = new Date(endDate).getTime() - new Date(startDate).getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

/** Compute total rental amount */
export function computeTotalAmount(dailyRate: number, startDate: string, endDate: string): number {
  return dailyRate * computeRentalDays(startDate, endDate);
}

/** Compute late fee based on overdue days × rate (default 1.5× daily rate) */
export function computeLateFee(
  endDate: string,
  actualReturn: string,
  dailyRate: number,
  multiplier = 1.5,
): number {
  const overdueDays = Math.max(
    0,
    Math.ceil(
      (new Date(actualReturn).getTime() - new Date(endDate).getTime()) / 86_400_000,
    ),
  );
  return overdueDays > 0 ? Math.round(overdueDays * dailyRate * multiplier) : 0;
}

/** Determine if a rental is overdue */
export function isOverdue(endDate: string, status: string, today?: string): boolean {
  if (status === 'completed' || status === 'cancelled') return false;
  const t = today ?? new Date().toISOString().slice(0, 10);
  return endDate < t;
}

/** Format a contract number */
export function formatContractNo(year: number, sequence: number): string {
  return `LOC-${year}-${String(sequence).padStart(4, '0')}`;
}

/** Compute fleet utilization percentage */
export function computeUtilizationPct(
  activeRentals: number,
  overdueRentals: number,
  totalVehicles: number,
): number {
  if (totalVehicles === 0) return 0;
  return Math.round(((activeRentals + overdueRentals) / totalVehicles) * 100);
}

/** Compute collection rate percentage */
export function computeCollectionRate(paidAmount: number, totalAmount: number): number {
  if (totalAmount === 0) return 0;
  return Math.round((paidAmount / totalAmount) * 100);
}
