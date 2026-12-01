import report from './data/backtest.json';

export type WealthPoint = { year: number; value: number };

/**
 * Year-end wealth of the walk-forward, scaled from a $100,000 simulation start.
 * This is a past-price study. It is not the Alpaca paper account.
 */
const SIMULATION_START = 100_000;

export function simulationWealth(book: 'A' | 'SPY'): WealthPoint[] {
  const rows = report.books[book].yearly;
  let value = SIMULATION_START;
  return rows.map((row) => {
    value *= 1 + row.return;
    return { year: row.year, value };
  });
}

export const simulationWealthA = simulationWealth('A');
export const simulationWealthSpy = simulationWealth('SPY');
