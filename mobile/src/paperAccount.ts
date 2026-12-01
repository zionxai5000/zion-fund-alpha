import snapshotJson from './data/alpaca-paper-snapshot.json';

/** Alpaca paper snapshot. Every figure on the phone is read from this file. */
export type PaperSnapshot = {
  source: string;
  not_live: boolean;
  account_number: string;
  status: string;
  currency: string;
  cash: number;
  equity: number;
  buying_power: number;
  portfolio_value: number;
  positions: unknown[];
  orders: unknown[];
  open_order_count: number;
  closed_order_count: number;
  configurations: {
    max_margin_multiplier: string;
    no_shorting: boolean;
    max_options_trading_level: number;
    fractional_trading: boolean;
    suspend_trade: boolean;
  };
  account: {
    shorting_enabled: boolean;
    multiplier: string;
    options_trading_level: number;
    trading_blocked: boolean;
    account_blocked: boolean;
  };
  note: string;
};

export const paperSnapshot = snapshotJson as PaperSnapshot;

export function usd(value: number): string {
  const negative = value < 0;
  const [whole, frac] = Math.abs(value).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${frac}`;
}

const checked = paperSnapshot.source.match(/checked from ZionX at (.+)$/);
if (!checked) {
  throw new Error('Paper snapshot is missing the check time.');
}
if (paperSnapshot.not_live !== true) {
  throw new Error('Refusing to show a snapshot that is not paper.');
}

export const paperCheckedAt = checked[1];

/**
 * Literals so the static export contains the formatted figures.
 * They are checked against the snapshot below and again by finalize_web_export.py.
 */
export const paperFigures = {
  accountNumber: 'PA36BJNCD',
  status: 'ACTIVE',
  cash: '$100,000.00',
  equity: '$100,000.00',
  buyingPower: '$100,000.00',
  portfolioValue: '$100,000.00',
  checkedAt: '2026-11-30 4:49 PM CT',
} as const;

function same(label: string, shown: string, actual: string) {
  if (shown !== actual) {
    throw new Error(`${label} on the page does not match the paper snapshot`);
  }
}

same('account', paperFigures.accountNumber, paperSnapshot.account_number);
same('status', paperFigures.status, paperSnapshot.status);
same('cash', paperFigures.cash, usd(paperSnapshot.cash));
same('equity', paperFigures.equity, usd(paperSnapshot.equity));
same('buying power', paperFigures.buyingPower, usd(paperSnapshot.buying_power));
same('portfolio value', paperFigures.portfolioValue, usd(paperSnapshot.portfolio_value));
same('checked', paperFigures.checkedAt, paperCheckedAt);
