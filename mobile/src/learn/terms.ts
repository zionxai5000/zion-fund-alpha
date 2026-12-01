import { LAST_UPDATED } from "../buildInfo";
import { paperFigures, paperSnapshot, usd } from "../paperAccount";
import type { SheetContent } from "./sheet";

function accountLine(): string {
  return `On this paper account: equity ${paperFigures.equity}, cash ${paperFigures.cash}, buying power ${paperFigures.buyingPower}, portfolio value ${paperFigures.portfolioValue}. Checked ${paperFigures.checkedAt}.`;
}

export function paperSheet(): SheetContent {
  return {
    title: "What is paper?",
    body: [
      "This is a practice account at Alpaca. It uses pretend money. It cannot spend real money, and real savings are not in it.",
      "Live trading is locked. This build has no switch for live trading.",
    ],
    word: "paper trading",
    live: `${paperFigures.accountNumber} is ${paperFigures.status}. ${accountLine()}`,
    chapter: 2,
  };
}

export function realMoneySheet(): SheetContent {
  return {
    title: "Is this real money?",
    body: ["No real money is in this account. The banner says so because the page is public and easy to misread."],
    word: "paper trading",
    live: accountLine(),
    chapter: 2,
  };
}

export function checkedSheet(): SheetContent {
  return {
    title: "What does checked mean?",
    body: [
      "This page is a photo of the account, not a live camera. It shows the account as it was at the check time, and it does not refresh on its own.",
    ],
    word: "snapshot",
    live: `Checked ${paperFigures.checkedAt}.`,
    chapter: 6,
  };
}

export function updatedSheet(): SheetContent {
  return {
    title: "What does Last updated mean?",
    body: ["Last updated is when this page was built. It is not the market's last trade, and it is not the account check time."],
    word: "snapshot",
    live: `Last updated ${LAST_UPDATED}. Checked ${paperFigures.checkedAt}.`,
    chapter: 6,
  };
}

export function equitySheet(): SheetContent {
  return {
    title: "What is equity?",
    body: ["Equity is what everything in the account is worth together. Right now it matches cash, because nothing has been bought."],
    word: "equity",
    live: `Equity ${paperFigures.equity}. ${accountLine()}`,
    chapter: 5,
  };
}

export function cashSheet(): SheetContent {
  return {
    title: "What is cash?",
    body: ["Cash is how much is sitting unspent. Nothing has been bought, so cash is the whole account."],
    word: "cash",
    live: `Cash ${paperFigures.cash}.`,
    chapter: 5,
  };
}

export function buyingPowerSheet(): SheetContent {
  return {
    title: "What is buying power?",
    body: [
      "Buying power is how much the account is allowed to spend. It equals cash because the max margin multiplier is 1. The account does not borrow.",
    ],
    word: "buying power",
    live: `Buying power ${paperFigures.buyingPower}. Max margin multiplier ${paperSnapshot.configurations.max_margin_multiplier}.`,
    chapter: 5,
  };
}

export function portfolioSheet(): SheetContent {
  return {
    title: "What is portfolio value?",
    body: ["Portfolio value is another reading of what the account holds. Today it matches equity, cash, and buying power."],
    word: "portfolio value",
    live: `Portfolio value ${paperFigures.portfolioValue}.`,
    chapter: 5,
  };
}

export function marginSheet(): SheetContent {
  return {
    title: "What is the margin multiplier?",
    body: [
      "Margin is the broker's loan. A multiplier of 1 means the account does not borrow. Borrowing stays off until the account owner says yes in words.",
    ],
    word: "margin",
    live: `Max margin multiplier ${paperSnapshot.configurations.max_margin_multiplier}.`,
    chapter: 16,
  };
}

export function shortingSheet(): SheetContent {
  return {
    title: "What is shorting?",
    body: [
      "Shorting is a bet that a price will fall, made by selling borrowed shares. The loss has no fixed limit. Shorting stays off.",
    ],
    word: "shorting",
    live: paperSnapshot.configurations.no_shorting ? "No shorting." : "Shorting is on.",
    chapter: 16,
  };
}

export function optionsSheet(): SheetContent {
  return {
    title: "What is options level 0?",
    body: [
      "An option is a ticket with a right, not a duty, to buy or sell at a set price until a set date. Level 0 means that ticket is not available on this account.",
    ],
    word: "option",
    live: `Options level ${paperSnapshot.configurations.max_options_trading_level}.`,
    chapter: 17,
  };
}

export function fractionalSheet(): SheetContent {
  return {
    title: "What is fractional trading?",
    body: ["Fractional trading means an order can be for part of a share. It does not turn on live trading, margin, shorting, or options."],
    word: "fractional trading",
    live: paperSnapshot.configurations.fractional_trading ? "Fractional trading on." : "Fractional trading off.",
    chapter: 34,
  };
}

export function simulationSheet(): SheetContent {
  return {
    title: "What is this page?",
    body: [
      "This page is a past-price simulation of Strategy A. It is not the record of the paper account.",
      "The plan in Learn is Strategy C, a different rule. This sheet does not list Strategy C's results.",
    ],
    word: "backtest",
    chapter: 15,
  };
}

export function averageSheet(): SheetContent {
  return {
    title: "Which average is this?",
    body: ["This page's rule uses 200 days. The plan in Learn uses 210. Open chapter 11."],
    word: "moving average",
    chapter: 11,
  };
}

export function volSheet(): SheetContent {
  return {
    title: "What is Vol?",
    body: [
      "Vol is how much the past-price path swung, stated as a yearly number. On this page the figures are Strategy A, Strategy B, and SPY.",
      "The plan in Learn measures a different rule. Those figures stay in Learn.",
    ],
    word: "volatility",
    chapter: 10,
  };
}

export function sharpeSheet(): SheetContent {
  return {
    title: "What is Sharpe?",
    body: ["Sharpe is how much return you got for each unit of swing. Higher is better. On this page it sits beside each worst drop."],
    word: "Sharpe ratio",
    chapter: 15,
  };
}

export function drawdownSheet(): SheetContent {
  return {
    title: "What is Max DD?",
    body: ["Max DD is the worst fall from a high point on this past-price path. A return on this page is shown beside that fall."],
    word: "drawdown",
    chapter: 9,
  };
}

export function returnSheet(): SheetContent {
  return {
    title: "What is this return?",
    body: ["Return is the gain divided by what the path started with. On this page it is a past-price simulation, and the worst drop is in the same table."],
    word: "return",
    chapter: 8,
  };
}

export function lockedSheet(): SheetContent {
  return {
    title: "Why is live trading off?",
    body: [
      "Live means real money. This build has no switch for live trading. A real-money move is a hard stop: only the account owner can allow it, in words, every time. No button in Learn changes that.",
    ],
    word: "hard stop",
    chapter: 28,
  };
}

export function keysSheet(): SheetContent {
  return {
    title: "Where are the API keys?",
    body: [
      "The API keys are not stored on this phone or in this public page. The runner refuses to send an order without them. Nothing here is running an order.",
    ],
    word: "paper trading",
    live: `Open orders ${paperSnapshot.open_order_count}. Closed orders ${paperSnapshot.closed_order_count}.`,
    chapter: 31,
  };
}

export function killSheet(): SheetContent {
  return {
    title: "What is the kill switch?",
    body: [
      "It is a local control on this device. On means no new signature. It does not turn on live trading.",
      "It is not a hard stop. A hard stop is a move only the account owner can allow in words. This sheet does not flip the switch.",
    ],
    word: "kill switch",
    chapter: 28,
  };
}

function dayWeekMath(): string {
  const equity = paperSnapshot.equity;
  return `On equity of ${paperFigures.equity} (checked ${paperFigures.checkedAt}), 2% is ${usd(equity * 0.02)}. 4% is ${usd(equity * 0.04)}.`;
}

export function ruleSheet(index: number): SheetContent {
  if (index === 0) {
    return {
      title: "What are the day and week brakes?",
      body: [
        "Down 2% on the day: no new buys. Down 4% on the week: pause.",
        dayWeekMath(),
        "The −10% brake is a different rule and is not given a dollar line here.",
      ],
      word: "drawdown",
      chapter: 9,
    };
  }
  if (index === 1) {
    return {
      title: "What does the −10% rule say?",
      body: [
        "The app's armed rule moves the account to T-bills and pauses the book. The book also says go to cash and halt until you review. Both wordings stand. This page does not pick one.",
        "No dollar line is shown for −10%. This page does not assume the peak.",
      ],
      word: "halt",
      chapter: 9,
    };
  }
  if (index === 2) {
    return {
      title: "Why six orders?",
      body: ["Six orders a day, then stop: a cap so a mistake can't repeat all day."],
      word: "order",
      chapter: 9,
    };
  }
  if (index === 3) {
    return {
      title: "Why block an old quote?",
      body: ["A quote is a price. Older than 15 minutes is too stale to trust, so the order is blocked."],
      word: "order",
      chapter: 9,
    };
  }
  if (index === 4) {
    return {
      title: "What if the broker rejects an order?",
      body: ["Three rejections from the broker stop the program that sends orders, so a person looks."],
      word: "order",
      chapter: 9,
    };
  }
  return {
    title: "What stays off?",
    body: [
      "No averaging down. Leverage, shorting, and margin stay off. Options stay at level 0. The armed rules say no crypto.",
      "Those locks are chapters 16, 17, and 18. The word crypto on the line opens chapter 18.",
    ],
    word: "hard stop",
    chapter: 16,
  };
}

export function cryptoSheet(): SheetContent {
  return {
    title: "Does this app trade crypto?",
    body: [
      "Crypto is digital money, like Bitcoin. Alpaca's practice account could pretend-trade it. This app's rules say no crypto.",
      "That stays true until the account owner approves one specific experiment. Nothing here places one.",
    ],
    word: "paper trading",
    chapter: 18,
  };
}
