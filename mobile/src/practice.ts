import report from './data/backtest.json';

/** Public closes from the same Yahoo file as the walk-forward. Not a broker print. */
export const PRACTICE_NOTE =
  'Practice data. No broker account. Prices are public closes from the backtest file.';

const START_CASH = 100_000;
const SPY_FILL = 752.1;
const SPY_MARK = 728.32;
const BIL_FILL = 91.64;
const BIL_MARK = 91.67;
const BIL_QTY = 80;

export const practiceSpyQty = Math.round((90_000 / SPY_FILL) * 1000) / 1000;

const spyCost = practiceSpyQty * SPY_FILL;
const bilCost = BIL_QTY * BIL_FILL;

export const practiceCash = Math.round((START_CASH - spyCost - bilCost) * 100) / 100;

export const practiceHoldings = [
  {
    symbol: 'SPY',
    qty: practiceSpyQty,
    avgCost: SPY_FILL,
    mark: SPY_MARK,
    markDate: '2026-11-27',
  },
  {
    symbol: 'BIL',
    qty: BIL_QTY,
    avgCost: BIL_FILL,
    mark: BIL_MARK,
    markDate: '2026-11-27',
  },
] as const;

export const practiceEquity =
  practiceCash +
  practiceHoldings.reduce((sum, row) => sum + row.qty * row.mark, 0);

export const practiceFills = [
  {
    id: 'practice-bil-sep',
    date: '2026-09-30',
    symbol: 'BIL',
    side: 'buy' as const,
    qty: BIL_QTY,
    price: BIL_FILL,
    note: 'Practice fill at the September month-end public close.',
  },
  {
    id: 'practice-spy-nov',
    date: '2026-11-02',
    symbol: 'SPY',
    side: 'buy' as const,
    qty: practiceSpyQty,
    price: SPY_FILL,
    note: 'Practice fill the session after the October month-end, when the signal was SPY.',
  },
];

const spyBuyQty = Math.round(((BIL_QTY * BIL_MARK) / SPY_MARK) * 1000) / 1000;

export const practiceIdeas = [
  {
    id: 'practice-sell-bil',
    strategy: 'A',
    status: 'pending' as const,
    symbol: 'BIL',
    side: 'sell' as const,
    qty: BIL_QTY,
    limit: BIL_MARK,
    rationale:
      'October month-end signal is SPY (close 755.72 vs 200-day average 728.85). This practice ticket sells the leftover T-bill sleeve. Limit is the 2026-11-27 public close, not a live quote.',
    expiresAt: '2026-12-01T21:00:00.000Z',
  },
  {
    id: 'practice-buy-spy',
    strategy: 'A',
    status: 'pending' as const,
    symbol: 'SPY',
    side: 'buy' as const,
    qty: spyBuyQty,
    limit: SPY_MARK,
    rationale:
      'Practice companion to the BIL sale. Buys SPY with those proceeds so the book matches the month-end target. This phone cannot send either ticket.',
    expiresAt: '2026-12-01T21:00:00.000Z',
  },
];

export type WealthPoint = { year: number; value: number };

/** Year-end wealth scaled to a $100,000 start, from the published yearly returns. */
export function practiceWealth(book: 'A' | 'SPY'): WealthPoint[] {
  const rows = report.books[book].yearly;
  let value = START_CASH;
  return rows.map((row) => {
    value *= 1 + row.return;
    return { year: row.year, value };
  });
}

export const practiceWealthA = practiceWealth('A');
export const practiceWealthSpy = practiceWealth('SPY');
