export type GlossaryEntry = {
  id: string;
  term: string;
  sentence: string;
  chapter: number | null;
  aliases: string[];
};

export const glossary: GlossaryEntry[] = [
  { id: "asset", term: "asset class", sentence: "An asset class is a type of thing you can own, like company shares, government bonds, or gold.", chapter: 34, aliases: ["asset class", "bonds", "gold"] },
  { id: "backtest", term: "backtest", sentence: "A backtest runs a rule on old prices to see what it would have done.", chapter: 15, aliases: ["backtest", "old prices"] },
  { id: "brier", term: "Brier score", sentence: "A Brier score grades a guess. 0 is perfect. 0.25 is what always guessing 50% would score.", chapter: 27, aliases: ["brier", "brier score", "guess"] },
  { id: "buying", term: "buying power", sentence: "Buying power is how much the account is allowed to spend.", chapter: 5, aliases: ["buying power"] },
  { id: "call", term: "call", sentence: "A call is a right to buy at a set price until a set date.", chapter: 17, aliases: ["call"] },
  { id: "put", term: "put", sentence: "A put is a right to sell at a set price until a set date.", chapter: 17, aliases: ["put"] },
  { id: "cash", term: "cash", sentence: "Cash is how much is sitting unspent.", chapter: 5, aliases: ["cash", "unspent"] },
  { id: "compound", term: "compounding", sentence: "Compounding is the extra growth you get because a gain starts earning too.", chapter: 8, aliases: ["compounding", "compound"] },
  { id: "diversification", term: "diversification", sentence: "Diversification is owning things that do not all fall together.", chapter: 13, aliases: ["diversification", "diversify"] },
  { id: "drawdown", term: "drawdown", sentence: "A drawdown is how far the account has fallen from its high point.", chapter: 9, aliases: ["drawdown", "fall", "decline"] },
  { id: "equity", term: "equity", sentence: "Equity is what everything in the account is worth together.", chapter: 5, aliases: ["equity"] },
  { id: "etf", term: "ETF", sentence: "An ETF is one purchase that holds many companies, so one bad company hurts less.", chapter: 3, aliases: ["etf", "basket"] },
  { id: "expiry", term: "expiry", sentence: "Expiry is the last day an option ticket lasts.", chapter: 17, aliases: ["expiry", "expiration"] },
  { id: "explore", term: "explore sleeve", sentence: "The explore sleeve is the small jar for learning. The bound holds only at or under 2.35% of the account from 2007, or 2.16% from 2005.", chapter: 21, aliases: ["explore", "explore sleeve"] },
  { id: "fill", term: "fill", sentence: "A fill is the moment the market matches your ask with a seller.", chapter: 4, aliases: ["fill", "filled"] },
  { id: "halt", term: "halt", sentence: "A halt is the deepest brake. The app says flatten to T-bills and suspend the book. The book says go to cash and halt until you review. Both wordings stand.", chapter: 9, aliases: ["halt", "brake"] },
  { id: "hard", term: "hard stop", sentence: "A hard stop is a move a program never makes on its own. A person has to say yes, in words, every time.", chapter: 28, aliases: ["hard stop", "hard stops"] },
  { id: "insample", term: "in-sample", sentence: "In-sample means the headline was picked on the same past it was scored on.", chapter: 30, aliases: ["in-sample", "in sample"] },
  { id: "inverse", term: "inverse-vol", sentence: "Inverse-vol gives a calmer fund a larger base share.", chapter: 10, aliases: ["inverse-vol", "inverse vol"] },
  { id: "kill", term: "kill switch", sentence: "The kill switch is a local control. On means no new signature. It does not turn on live trading, and it is not a hard stop.", chapter: null, aliases: ["kill switch"] },
  { id: "leverage", term: "leverage", sentence: "Leverage is borrowing money to buy more, which makes every fall bigger.", chapter: 16, aliases: ["leverage", "borrowing", "borrow"] },
  { id: "live", term: "live", sentence: "Live means real money. Live is off, and this build has no switch for it.", chapter: 2, aliases: ["live", "real money"] },
  { id: "limit", term: "limit order", sentence: "A limit order also says the highest price you will pay.", chapter: 4, aliases: ["limit order", "limit"] },
  { id: "margin", term: "margin", sentence: "Margin is the broker's loan. The multiplier here is 1, so the account does not borrow.", chapter: 16, aliases: ["margin", "loan"] },
  { id: "average", term: "moving average", sentence: "A moving average is the average closing price over a set number of trading days. The plan in Learn uses 210 days.", chapter: 11, aliases: ["moving average", "210-day", "210 day"] },
  { id: "option", term: "option", sentence: "An option is a ticket with the right, not the duty, to buy or sell at a set price until a set date.", chapter: 17, aliases: ["option", "options"] },
  { id: "order", term: "order", sentence: "An order is the ask to buy or sell, before the market matches it.", chapter: 4, aliases: ["order"] },
  { id: "overlap", term: "overlap", sentence: "Overlap is the shared part when one fund already holds most of what another holds.", chapter: 13, aliases: ["overlap"] },
  { id: "paper", term: "paper trading", sentence: "Paper trading is a practice account. It looks real, and it cannot spend real money.", chapter: 2, aliases: ["paper", "paper trading", "practice"] },
  { id: "peak", term: "peak", sentence: "The peak is the highest the account has been.", chapter: 9, aliases: ["peak", "high point"] },
  { id: "position", term: "position", sentence: "A position is what you own after an order is filled.", chapter: 4, aliases: ["position", "shares held"] },
  { id: "prediction", term: "prediction market", sentence: "A prediction market is a place where people buy a yes or a no on a future event. None is opened here.", chapter: 19, aliases: ["prediction market", "prediction markets"] },
  { id: "premium", term: "premium", sentence: "The premium is the price of an option ticket. It can go all the way to zero.", chapter: 17, aliases: ["premium"] },
  { id: "rebalance", term: "rebalance", sentence: "Rebalancing is trading back to the planned shares.", chapter: 14, aliases: ["rebalance", "rebalancing"] },
  { id: "return", term: "return", sentence: "Return is the gain divided by what you started with. A return is shown with its worst drop.", chapter: 8, aliases: ["return", "cagr"] },
  { id: "sharpe", term: "Sharpe ratio", sentence: "A Sharpe ratio is how much return you got for each unit of swing. Higher is better.", chapter: 15, aliases: ["sharpe", "sharpe ratio"] },
  { id: "shorting", term: "shorting", sentence: "Shorting is betting a price will fall by selling shares you borrowed. The loss has no limit. It stays off.", chapter: 16, aliases: ["shorting", "short"] },
  { id: "sleeve", term: "sleeve", sentence: "A sleeve is one jar of money with one job. Splitting money into jars is allocation.", chapter: 14, aliases: ["sleeve", "allocation", "jars"] },
  { id: "stock", term: "stock", sentence: "A stock is one company's shares, a small slice of one business.", chapter: 3, aliases: ["stock", "shares", "company"] },
  { id: "stress", term: "stress test", sentence: "A stress test is a second, separate check of the numbers.", chapter: 30, aliases: ["stress test"] },
  { id: "tbill", term: "T-bill", sentence: "A T-bill is a short loan to the US government. Here the cash-like fund is SGOV.", chapter: 3, aliases: ["t-bill", "t-bills", "sgov", "treasury"] },
  { id: "thesis", term: "thesis", sentence: "A thesis is a written reason why a company or sector might do well. Names proposed here: 0.", chapter: 25, aliases: ["thesis"] },
  { id: "under", term: "underwriting", sentence: "Underwriting is saying why something should work, what would prove it wrong, and how much it could lose.", chapter: 22, aliases: ["underwriting"] },
  { id: "venue", term: "venue", sentence: "A venue is a place to practice one skill beside the paper account, never inside it.", chapter: 26, aliases: ["venue", "venues"] },
  { id: "vol", term: "volatility", sentence: "Volatility is how much a price swings, stated as a yearly number.", chapter: 10, aliases: ["volatility", "vol", "swing"] },
  { id: "walk", term: "walk-forward", sentence: "Walk-forward means testing on years the choice never saw.", chapter: 30, aliases: ["walk-forward", "walk forward"] },
];

export function findGlossary(phrase: string): GlossaryEntry | undefined {
  const key = phrase.trim().toLowerCase();
  return glossary.find((entry) => entry.term.toLowerCase() === key || entry.aliases.some((alias) => alias === key));
}

export function searchGlossary(query: string): GlossaryEntry[] {
  const key = query.trim().toLowerCase();
  if (!key) return glossary;
  return glossary.filter((entry) => {
    const hay = [entry.term, entry.sentence, ...entry.aliases].join(" ").toLowerCase();
    return hay.includes(key);
  });
}
