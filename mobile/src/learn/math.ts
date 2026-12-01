/** Made-up formulas. Inputs are teaching numbers, not market data. */

export function compoundEnd(ratePct: number, years: number): number {
  return 1000 * (1 + ratePct / 100) ** years;
}

export function gainsOnGains(ratePct: number, years: number): number {
  const end = compoundEnd(ratePct, years);
  const simple = 1000 * (ratePct / 100) * years;
  return end - 1000 - simple;
}

export function recoverPct(lossPct: number): number {
  return (1 / (1 - lossPct / 100) - 1) * 100;
}

export function typicalDayPct(yearlyPct: number): number {
  return yearlyPct / Math.sqrt(252);
}

export function inverseVolShares(vols: number[]): number[] {
  const inv = vols.map((vol) => 1 / vol);
  const sum = inv.reduce((total, value) => total + value, 0);
  return inv.map((value) => (value / sum) * 100);
}

/** Share of the mix kept invested. Never above 100. Target vol is 8. */
export function volTargetInvested(swingPct: number): number {
  if (swingPct <= 0) return 100;
  return Math.min(100, (8 / swingPct) * 100);
}

export function brier(guessPct: number, happened: boolean): number {
  const p = guessPct / 100;
  const outcome = happened ? 1 : 0;
  return (p - outcome) ** 2;
}

export function moneyNoCents(amount: number): string {
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '');
  return `$${grouped}`;
}

export function oneDecimal(value: number): string {
  return value.toFixed(1);
}

export function twoDecimal(value: number): string {
  return value.toFixed(2);
}
