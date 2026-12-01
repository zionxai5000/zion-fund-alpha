import facts from "./facts.json";

export type Question = {
  prompt: string;
  choices: [string, string, string];
  correct: 0 | 1 | 2;
  why: string;
};

export type Chapter = {
  n: number;
  part: 1 | 2;
  title: string;
  pinned?: "paper" | "proposed" | "margin" | "options" | "crypto" | "venues" | "signal" | "hard" | "approve";
  plain: string[];
  full: string[];
  sources: string[];
  blanks?: string[];
  summary: string;
  questions?: [Question, Question];
};

const c = facts.strategyC;
const a = facts.strategyABook;
const d2 = facts.design2Start;
const ex = facts.exploreBound;
const n30 = facts.nov30;

function ask(
  prompt: string,
  choices: [string, string, string],
  correct: 0 | 1 | 2,
  why: string,
): Question {
  return { prompt, choices, correct, why };
}

export const chapters: Chapter[] = [
  {
    n: 1,
    part: 1,
    title: "How to use",
    plain: [
      "This is a practice account. It uses pretend money so you can learn how investing works before any real dollar is at stake.",
      "You can read every chapter in order, or tap any underlined number in the app to learn just that one.",
    ],
    full: [
      "Depth is one choice: New to investing, or I know the basics. It only changes which layer starts open. The facts stay the same.",
      "Sources are tagged App for this page, Book for the Nov 30 paper book, Addendum for the stress-test corrections, and Made-up for a formula on screen.",
      "Progress is a quiet count of chapters opened. It unlocks nothing.",
    ],
    sources: ["APP", "SPEC section 1"],
    summary: "Read in order, or tap an underlined word. Depth only changes what starts open.",
  },
  {
    n: 2,
    part: 1,
    title: "Paper, not live",
    pinned: "paper",
    plain: [
      "Think of a flight simulator. Everything looks real, but the plane never leaves the ground.",
      "This app shows a practice account at a company called Alpaca. It cannot spend real money, and real savings are never in it.",
      "This is called *paper trading*. The real thing is called *live*, and live is off.",
    ],
    full: [
      "Live trading is locked. This build has no switch for live trading.",
      "No API keys are stored on this phone or in this public page. The runner refuses to send an order without them.",
      "Every real-money move needs the account owner's explicit yes in chat.",
    ],
    sources: ["APP", "BOOK status line", "REPO README"],
    summary: "Paper only. Live is off. Nothing has been placed.",
    questions: [
      ask("Can this app spend real money?", ["Yes, if a chapter is finished", "No. Live is off, and this is pretend money", "Only from the Results page"], 1, "Paper looks real and never leaves the ground. Live trading has no switch in this build."),
      ask("What has been placed on this account?", ["A basket of funds", "Nothing", "A practice sale from an older guide"], 1, "The snapshot has no positions and no orders."),
    ],
  },
  {
    n: 3,
    part: 1,
    title: "Three kinds of holding",
    plain: [
      "There are three simple things you can own here. One company's shares: a small slice of one business. A basket: one purchase that holds many companies, so one bad company hurts less. And cash that earns a little interest while it waits.",
      "These are called a *stock*, an *ETF*, and *T-bill*. Here the cash-like fund is called SGOV.",
    ],
    full: [
      "The plan in Learn, Strategy C, picks from 7 ETFs. Any slot that fails its tests waits in SGOV.",
      "No single stock is approved by name. None are proposed.",
    ],
    sources: ["BOOK section 0", "BOOK section 3"],
    summary: "A stock is one company. An ETF is a basket. SGOV is the cash-like T-bill fund.",
    questions: [
      ask("Why would a basket hurt less than one company on a bad day?", ["Because one company is a small part of the basket", "Because a basket cannot fall", "Because cash and a basket are the same thing"], 0, "One bad company is only a slice of a basket. The basket can still fall."),
      ask("Where does a failing slot wait in the plan?", ["In a single stock", "In SGOV, the T-bill fund", "In a borrowed loan"], 1, "Strategy C sends a failing slot to SGOV."),
    ],
  },
  {
    n: 4,
    part: 1,
    title: "Order to position",
    plain: [
      "Buying happens in three steps. First you ask to buy. Then the market matches your ask with a seller. Then you own it.",
      "These are called the *order*, the *fill*, and the *position*. A *limit order* also says the highest price you will pay.",
    ],
    full: [
      "Ideas is where an order idea would wait as a ticket. The account owner signs it on the device. The runner can send it only to Alpaca paper.",
      "Today the snapshot has no orders, no fills, and no positions. This chapter draws no sample ticket, because a drawn ticket could be mistaken for a real one.",
    ],
    sources: ["APP", "REPO README"],
    summary: "Ask, then match, then own. Today all three are empty.",
    questions: [
      ask("What do you own before an order is matched?", ["The position", "Nothing from that order yet", "The fill"], 1, "The order is only the ask. The position comes after the fill."),
      ask("What does a limit add to an order?", ["The highest price you will pay", "A promise the market will fill it", "Permission to borrow"], 0, "A limit says the highest price. It does not force a fill."),
    ],
  },
  {
    n: 5,
    part: 1,
    title: "Three numbers",
    plain: [
      "Three numbers sit at the top. What everything is worth together. How much is sitting unspent. How much the account is allowed to spend.",
      "These are called *equity*, *cash*, and *buying power*. Right now they are all the same, because nothing has been bought and the account does not borrow.",
    ],
    full: [
      "Equity equals cash plus holdings. Buying power equals cash because the max margin multiplier is 1.",
      "Portfolio value is shown too. Today it matches the other three.",
    ],
    sources: ["APP"],
    summary: "Equity, cash, and buying power match today because nothing has been bought and the account does not borrow.",
    questions: [
      ask("Why can buying power equal cash?", ["Because the account does not borrow", "Because borrowing is required", "Because a position is already open"], 0, "The margin multiplier is 1, so spending power is the unspent cash."),
      ask("What is equity when the account holds something?", ["Cash only", "Cash plus holdings", "The high point of the account"], 1, "Equity is the whole account: unspent cash plus what is held."),
    ],
  },
  {
    n: 6,
    part: 1,
    title: "Account today",
    plain: [
      "This page is a photo, not a live camera. It shows the account as it was when it was last checked, and it does not refresh on its own.",
    ],
    full: [
      "The check time and the page's Last updated time are read from the app. A time printed in an older guide is not copied here.",
      "The photo also shows the paper configuration: margin, shorting, options, and fractional trading. API keys are not in the photo.",
    ],
    sources: ["APP"],
    summary: "The account card is a snapshot. It does not refresh on its own.",
    questions: [
      ask("Does this page update itself while you look at it?", ["Yes, every minute", "No. It is a photo from the last check", "Only when a chapter is finished"], 1, "Checked and Last updated are two clock readings. Neither is a live camera."),
      ask("Which time should you trust for the account figures?", ["The check time on the snapshot", "A time remembered from an old guide", "The year on a backtest"], 0, "The figures belong to the check time printed from the snapshot file."),
    ],
  },
  {
    n: 7,
    part: 1,
    title: "How to read the app",
    plain: [
      "Read the app top to bottom: the banner that says paper, the money, the locks, the safety rules, and the time it was checked.",
    ],
    full: [
      "Today holds the banner, the money, the configuration, and the armed rules.",
      "Ideas is where a ticket would wait. Positions is what is held. Results is a past-price simulation of a different rule. Settings holds the lock.",
      "There is no spotlight tour. Tap a tab name below, then tap the dotted underlines on that screen.",
    ],
    sources: ["APP"],
    summary: "Banner, money, locks, rules, then the time. Five tabs, and no tour.",
    questions: [
      ask("What should you read first on Today?", ["The paper banner", "A score", "A button that sends an order"], 0, "The banner says this is paper and not real money, before the numbers."),
      ask("What does Results show?", ["The paper account's fills", "A past-price simulation", "A ticket waiting to sign"], 1, "Results is old prices, not this paper account."),
    ],
  },
  {
    n: 8,
    part: 1,
    title: "Made-up compound example",
    plain: [
      "If $1,000 grows by $100, it grew 10%. If next year it grows 10% again, it grows by $110, because the first year's gain is now earning too.",
      "That extra $10 is called *compounding*. The *return* is the gain divided by what you started with.",
    ],
    full: [
      "The same math is on the slider, and the formula is printed under it. It is made up. It is not a forecast.",
      "This account has no paper return yet, because nothing has traded. A return is not shown without its worst drop beside it.",
    ],
    sources: ["SPEC chapter 8", "APP"],
    summary: "Compounding is growth on earlier growth. The $1,000 slider is made up.",
    questions: [
      ask("Why is the second year's dollar gain bigger if the percent stays the same?", ["Because the first gain is now earning too", "Because the account borrowed", "Because a backtest promised it"], 0, "That extra piece is compounding. The slider uses a made-up rate, not this account."),
      ask("After a loss, what does it take to get back to the start?", ["The same percent, in reverse", "A larger percent than the loss", "Nothing, losses rewind themselves"], 1, "A 10% loss needs about 11.1% to get back. A 50% loss needs 100%. Both are made-up arithmetic."),
    ],
  },
  {
    n: 9,
    part: 1,
    title: "Daily and weekly gates",
    plain: [
      "The highest the account has ever been is its high point. How far it has fallen from there is the fall. Deep falls are hard to sit through and slow to win back, so the account has brakes.",
      "Down 2% in a day: no new buys. Down 4% in a week: pause. Down 10% from the high point: the app's armed rule moves the account to T-bills and pauses the book until the account owner looks. The book also says go to cash and halt. Both wordings stand. This chapter does not pick one.",
      "The high point is called the *peak*, and the fall is called a *drawdown*. The deep brake is called a *halt*.",
    ],
    full: [
      `Strategy C's own backtest, ${c.period}, returned ${c.cagr} a year with a worst drop of ${c.maxDrawdown}.`,
      `In that same backtest from 2007, days down 2% or more and weeks down 4% or more were ${facts.gatesFrom2007.design2} for Design 2, ${facts.gatesFrom2007.strategyC} for 100% Strategy C, and ${facts.gatesFrom2007.spy} for SPY.`,
      "Changing a gate needs the account owner's explicit yes in chat.",
      facts.blanks[0],
    ],
    sources: ["APP Rules armed", "BOOK section 2b", "BOOK section 2d", "BOOK section 2f", "ADD section 7"],
    blanks: [facts.blanks[0]],
    summary: "Brakes at 2% a day, 4% a week, and 10% from the high point. The app and the book word the 10% brake differently, and both stand.",
    questions: [
      ask("If the account fell from its highest point by 10%, what happens?", ["The app rule flattens to T-bills and suspends the book. The book says go to cash and halt. Both stand", "New buys continue", "The app picks one wording and drops the other"], 0, "The two wordings are both taught. Neither one is deleted here."),
      ask("A made-up day is down 2.5%. What do the day brakes do?", ["No new buys", "Nothing", "Move everything to T-bills"], 0, "Down 2% on the day stops new buys. The 10% brake is about the fall from the high point."),
    ],
  },
  {
    n: 10,
    part: 1,
    title: "Volatility",
    plain: [
      "Some prices sway gently, some jump around. How much a price swings, stated as a yearly number, is called *volatility*.",
      "Bigger swings bring bigger falls, and the −10% brake is a fall rule.",
    ],
    full: [
      `Measured over the last ${facts.vol.window}. At the ${n30.asOf}: SPY ${facts.vol.nov30[0].vol}, QQQ ${facts.vol.nov30[1].vol}, IWM ${facts.vol.nov30[2].vol}, EFA ${facts.vol.nov30[3].vol}, IEF ${facts.vol.nov30[4].vol}, TLT ${facts.vol.nov30[5].vol}, GLD ${facts.vol.nov30[6].vol}.`,
      `Bitcoin ${facts.crypto.rows[0].vol}, ether ${facts.crypto.rows[1].vol}, at ${facts.crypto.asOf}.`,
      `Inverse-vol gives a calmer fund a larger base share. The vol target is ${facts.vol.target}. The rule scales down only, never up. SPY alone was ${facts.vol.spyAlone}, so nothing was scaled.`,
    ],
    sources: ["BOOK section 1", "BOOK section 4a"],
    summary: "Volatility is the yearly swing. Calmer funds get a larger base share, and the mix is never scaled up.",
    questions: [
      ask("What does a larger volatility number mean?", ["The price swings more", "The price cannot fall", "The account has borrowed"], 0, "Volatility is the size of the swing. It is not a promise of gain."),
      ask("If a mix would swing more than the 8% target, what does the rule do?", ["Makes the mix smaller, never bigger", "Borrows so the mix can be larger", "Ignores the target"], 0, "The target scales down only. SPY alone was already under it, so nothing was scaled that day."),
    ],
  },
  {
    n: 11,
    part: 1,
    title: "210-day average",
    plain: [
      "Take the closing price for each of the last 210 trading days, about ten months, and average them. If today's price is above that line, the price has been rising for a while. If it is below, it has been falling.",
      "This line is called a *moving average*. Here it is the 210-day average.",
    ],
    full: [
      `At the ${n30.asOf}, SPY closed ${n30.rows[0].close} and the 210-day average was ${n30.rows[0].sma}, ${n30.rows[0].above}. QQQ ${n30.rows[1].close} / ${n30.rows[1].sma}. IWM ${n30.rows[2].close} / ${n30.rows[2].sma}. EFA ${n30.rows[3].close} / ${n30.rows[3].sma}. IEF ${n30.rows[4].close} / ${n30.rows[4].sma}. TLT ${n30.rows[5].close} / ${n30.rows[5].sma}. GLD ${n30.rows[6].close} / ${n30.rows[6].sma}.`,
      "The test is checked monthly. The Results page uses 200 days for Strategy A, which is a different rule. This chapter does not put Strategy C's yearly results on that page.",
      `The book's Strategy A, a different run from Results, returned ${a.cagr} a year with a worst drop of ${a.maxDrawdown}, from ${a.period}.`,
    ],
    sources: ["BOOK section 1", "BOOK section 2b", "APP Results"],
    summary: "The plan uses a 210-day average. Results uses 200 days, and that is a different rule.",
    questions: [
      ask("A price above its 210-day average says what, in this plan?", ["It has been rising for a while", "It is safe from a fall", "It must be bought today"], 0, "The line is a long average. Being above it is one test, not an order."),
      ask("How many days does the Results page use?", ["200", "210", "63"], 0, "Results is Strategy A and uses 200 days. The plan in Learn uses 210."),
    ],
  },
  {
    n: 12,
    part: 1,
    title: "Second test vs T-bill",
    plain: [
      "The second question is simple: over the last year, did this fund earn more than leaving the money in safe cash? If not, the risk was not worth it.",
      "Both tests must pass, or that slot waits in T-bills (SGOV).",
    ],
    full: [
      `The 12-month T-bill was ${n30.tbill12}. These are test inputs at the ${n30.asOf}, not the account's return.`,
      "SPY passed both tests. QQQ, IWM, and EFA beat the T-bill and sat below their average, so they failed. IEF, TLT, and GLD failed both.",
    ],
    sources: ["BOOK section 1"],
    summary: "A fund must be above its average and ahead of T-bills. Otherwise the slot waits in SGOV.",
    questions: [
      ask("A fund beat T-bills and sits below its average. What happens to that slot?", ["It waits in SGOV", "It is bought anyway", "It is borrowed against"], 0, "Both tests must pass. One pass is not enough."),
      ask("Which fund passed both tests at the Nov 30, 2026 close?", ["SPY", "Every fund", "None"], 0, "Only SPY was above its 210-day average and ahead of T-bills."),
    ],
  },
  {
    n: 13,
    part: 1,
    title: "Diversification and overlap",
    plain: [
      "Owning ten things that all fall together is like owning one. Owning things that do not fall together is called *diversification*.",
      "When one fund already holds most of what another holds, that shared part is called *overlap*.",
    ],
    full: [
      `Holdings as of ${facts.overlap.asOf}. XLE: ${facts.overlap.xleWeightInSpyNames} of its weight is in SPY names, and those names are ${facts.overlap.xleOfSpy} of SPY. XLI: ${facts.overlap.xliWeightInSpyNames} of its weight is in SPY names, and those names are ${facts.overlap.xliOfSpy} of SPY. XLU: ${facts.overlap.xluWeightInSpyNames} of its weight is in SPY names, and those names are ${facts.overlap.xluOfSpy} of SPY.`,
      `KIE: ${facts.overlap.kieInSpyCount} stocks are in SPY, ${facts.overlap.kieWeightInSpyNames} of KIE's weight, so ${facts.overlap.kieOutside} is outside SPY.`,
      `QQQ weights: ${facts.overlap.qqq}. ITA overlap: ${facts.overlap.ita}. ${facts.overlap.reopen}`,
    ],
    sources: ["BOOK section 3d", "ADD section 7"],
    blanks: [facts.blanks[2]],
    summary: "Overlap is the shared part. QQQ weights and ITA overlap were left blank.",
    questions: [
      ask("If a fund is almost entirely companies you already own, what did you add?", ["More of the same slice", "A fully new set of companies", "Cash"], 0, "That shared part is overlap. XLE's weight is almost all SPY names."),
      ask("What is known about QQQ's overlap weights?", ["They were measured to the percent", "They were left blank", "QQQ holds no stocks"], 1, "The QQQ weight file was refused. ITA's overlap was blank too. Neither was guessed."),
    ],
  },
  {
    n: 14,
    part: 1,
    title: "Allocation and sleeves",
    pinned: "proposed",
    plain: [
      "Splitting money into a few jars, each with one job, is called *allocation*. Each jar is called a *sleeve*. Trading back to the planned shares is called *rebalance*.",
      "Design 2 is a proposal. It is not adopted, and nothing is placed.",
      `The explore slice stays inside the −10% halt only at or under ${ex.holdsAt}.`,
    ],
    full: [
      `Starting split of a $100,000 account, for illustration: floor ${d2.floor} ${d2.floorDollars}, Strategy C ${d2.c} ${d2.cDollars}, EW4 ${d2.ew4} ${d2.ew4Dollars}, explore ${d2.explore} ${d2.exploreDollars}. Inside the grow sleeve, ${d2.insideEw4}, traded back to 25% each month. The sleeves themselves are set once and then drift.`,
      `${d2.driftNote}`,
      `With no reset, from 2007, floor+explore / C / EW4 went from ${facts.drift2007.points[0].shares} at the start to ${facts.drift2007.points[3].shares} by 2026-11-27.`,
      `A January reset back to the start: ${facts.januaryReset.from2007} from 2007, and ${facts.januaryReset.from2005} from 2005. A reset needs the account owner's yes.`,
      `${facts.sketch.name} is ${facts.sketch.status.toLowerCase()}.`,
    ],
    sources: ["BOOK section 0", "BOOK section 2g", "ADD section 3", "ADD section 5", "ADD section 6"],
    summary: "Design 2 is proposed, not adopted. The jars drift unless the account owner agrees to reset them.",
    questions: [
      ask("Has Design 2 been adopted?", ["No. It is only a proposal", "Yes. It is the live account", "Yes, because a chapter described it"], 0, "Proposed means written and not adopted. Nothing was placed."),
      ask("Do the sleeve shares stay at the starting percents by themselves?", ["No. They drift", "Yes. They reset every day", "Yes. The app sends a trade to reset them"], 0, "The sizes are set once. Moving them needs the account owner's yes."),
    ],
  },
  {
    n: 15,
    part: 1,
    title: "Backtest, paper, live",
    plain: [
      "There are three kinds of proof. Running a rule on old prices to see what it would have done is a *backtest*. Running it forward with pretend money is *paper*. Real dollars are *live*.",
      "The past can flatter a rule, especially one picked by looking at that same past. The paper record from here is the real test.",
    ],
    full: [
      `Strategy C, 7 ETFs, ${c.period}: ${c.cagr} a year, worst drop ${c.maxDrawdown}, Sharpe ${c.sharpe}. A backtest, not a promise.`,
      `A 5-ETF variant: ${facts.strategyCFive.cagr} a year, worst drop ${facts.strategyCFive.maxDrawdown}, Sharpe ${facts.strategyCFive.sharpe}. ${facts.strategyCFive.note}`,
      `The book's Strategy A, from ${a.period}: ${a.cagr} a year, worst drop ${a.maxDrawdown}. Results uses another Strategy A run, with its own period, and those figures stay on Results.`,
      "Paper skips dividends, slippage, and queue position in the book's account of its limits. The addendum later left whether Alpaca paper pays dividends unverified. Both notes stand.",
      "Live is not opened.",
      "Sharpe is how much return you got for each unit of swing. Higher is better. In the book it is return above T-bills, divided by volatility.",
    ],
    sources: ["BOOK section 2b", "BOOK after section 11", "BOOK section 7", "ADD section 7", "APP"],
    blanks: [facts.blanks[1]],
    summary: "A backtest is old prices. Paper is pretend money going forward. Live is off.",
    questions: [
      ask("What can a backtest fail to show?", ["That the past flattered a rule", "The names of the five tabs", "That live is off"], 0, "A rule picked on the same past it is scored on can look better than it will be."),
      ask("What is live, in this app?", ["Off. No switch exists", "The Results chart", "The paper snapshot"], 0, "Live is real money. This build cannot turn it on."),
    ],
  },
  {
    n: 16,
    part: 1,
    title: "Leverage, margin, shorting stay off",
    pinned: "margin",
    plain: [
      "Borrowing money to buy more makes every fall bigger, and a fall can cost more than you put in. Betting that a price will fall by selling shares you borrowed has no limit on the loss.",
      "These are called *leverage*, *margin*, and *shorting*. All three stay off.",
    ],
    full: [
      "Never more than 100% invested. A stop order does not cap a gap.",
      "Turning any of these on needs the account owner's explicit yes in chat.",
    ],
    sources: ["APP", "BOOK section 2f", "BOOK section 4b"],
    summary: "No borrowing, no shorting, never more than 100% invested.",
    questions: [
      ask("What does borrowing do to a fall?", ["It makes the fall bigger", "It caps the fall", "It turns the fall into cash"], 0, "Leverage magnifies the move. This account's multiplier is 1."),
      ask("Is shorting available here?", ["No", "Yes, up to the buying power", "Only on Results"], 0, "The paper configuration says no shorting."),
    ],
  },
  {
    n: 17,
    part: 1,
    title: "Options stay off, level 0",
    pinned: "options",
    plain: [
      "An option is a ticket that gives the right, not the duty, to buy or sell at a set price until a set date. The ticket's price can go all the way to zero.",
      "The ticket is called an *option*, its price the *premium*, its last day the *expiry*. A right to buy is a *call*, a right to sell is a *put*.",
    ],
    full: [
      "The only shape ever described as a future proposal would be long calls, long puts, or debit spreads on SPY or QQQ, at least 45 days out, closed 7 days before expiry, never naked selling.",
      "That shape is not asked. Level 0 rises only with the account owner's yes on an exact contract.",
    ],
    sources: ["APP", "BOOK section 4b"],
    summary: "Options are level 0. A ticket's price can go to zero. Nothing here raises the level.",
    questions: [
      ask("What can happen to the price of an option ticket?", ["It can go to zero", "It cannot fall", "It becomes the shares automatically"], 0, "The premium is the ticket's price, and it can expire worthless."),
      ask("What options level is this account on?", ["0", "1", "Whatever a chapter sets"], 0, "Level 0 means options are off. Finishing a chapter does not change it."),
    ],
  },
  {
    n: 18,
    part: 1,
    title: "Crypto possible on paper, not armed",
    pinned: "crypto",
    plain: [
      "Crypto is digital money, like Bitcoin, traded every hour of every day. Alpaca's practice account could pretend-trade it.",
      "This app's rules say no crypto, and that stays true until the account owner approves one specific experiment.",
    ],
    full: [
      `At ${facts.crypto.asOf}, BTC/USD ${facts.crypto.rows[0].last} versus its 210-day average ${facts.crypto.rows[0].sma}, fails. ETH/USD ${facts.crypto.rows[1].last} versus ${facts.crypto.rows[1].sma}, fails. 63-day vol ${facts.crypto.rows[0].vol} and ${facts.crypto.rows[1].vol}, beside SPY ${facts.vol.nov30[0].vol}.`,
      `SOL/USD last was ${facts.crypto.rows[2].last}. Its 210-day average was ${facts.crypto.rows[2].sma}.`,
      "Explore stays in SGOV. There is no try-it button on this chapter.",
    ],
    sources: ["BOOK section 4a", "APP Rules armed"],
    summary: "The broker could pretend-trade crypto. This app's rules say no.",
    questions: [
      ask("Do the armed rules allow crypto?", ["No", "Yes", "Only after a chapter is read"], 0, "Rules armed says no crypto. A dated price is not an approval."),
      ask("Did Bitcoin pass the 210-day test at the cited check?", ["No", "Yes", "It was not priced"], 0, "BTC/USD was below its 210-day average, so it failed."),
    ],
  },
  {
    n: 19,
    part: 1,
    title: "Prediction markets, none opened",
    pinned: "venues",
    plain: [
      "Some sites let people buy a yes or a no on a future event. The price reads like the crowd's guess at how likely it is.",
      "These are called *prediction markets*. Here they would only be used to practice guessing well, scored over time, and never with the paper account's money.",
    ],
    full: [
      `Kalshi demo: mock funds, not opened. It needs the account owner's yes and sign-up. At most ${facts.venues.kalshiPositions} positions, ${facts.venues.kalshiShare} each of the mock balance.`,
      `Polymarket: a shadow log only, no wallet, public prices. A separate ${facts.venues.polymarketNotional} notional, max ${facts.venues.polymarketBet} per hypothetical bet. Not counted in the paper account.`,
      "Interactive Brokers: do not open.",
    ],
    sources: ["BOOK section 4c", "BOOK section 4d", "BOOK section 4e"],
    summary: "No prediction-market account is opened, and none of them uses the paper account's money.",
    questions: [
      ask("How many prediction-market accounts are opened?", ["0", "1", "One per chapter"], 0, "Kalshi is not opened. Polymarket has no wallet. Nothing was funded."),
      ask("Where would a pretend prediction bet be counted?", ["Beside the paper account, never inside it", "Inside the paper equity", "As a stock position"], 0, "Those logs stay outside the paper account."),
    ],
  },
  {
    n: 20,
    part: 2,
    title: "Part two, the strategy",
    pinned: "proposed",
    plain: ["The account owner's money comes first. Then a tested rule. Then a small place to learn."],
    full: [
      "The next chapters name the three jobs, how size follows evidence, and the rule called Strategy C.",
      "Design 2 stays proposed. Nothing in this part places an order.",
    ],
    sources: ["BOOK section 2", "ADD section 8"],
    summary: "Money to protect first, then a tested rule, then a small place to learn. Nothing is placed.",
  },
  {
    n: 21,
    part: 2,
    title: "Three jobs for the money",
    plain: [
      "Before deciding how much goes where, decide what the money is for. Some must not be lost. Some should keep growing even when the careful rule steps aside. A little is for learning.",
      "These jobs are called preserve, grow, and explore.",
      `Explore stays inside the halt only at or under ${ex.holdsAt}, at a bad moment. This chapter does not say a fixed dollar sleeve can be lost without tripping the halt.`,
    ],
    full: [
      `Preserve is the floor ${d2.floor} plus Strategy C ${d2.c}. Grow is EW4 ${d2.ew4} (${d2.insideEw4}). Explore is ${d2.explore}, in SGOV until the account owner approves a specific experiment.`,
      "Design 2 is the largest grow sleeve that still passed both halt rules. Making grow that large was a judgment, not a test result.",
      `A smaller grow also passed: ${facts.smallerGrow.mix}, ${facts.smallerGrow.from2007}, from 2007.`,
      `Bound formula: ${ex.formula}.`,
      `On the T-bill path the backtest used, explore was ${ex.pathWeight2007} of the account at the worst moment from 2007 (${ex.pathDollars2007}) and ${ex.pathWeight2005} from 2005 (${ex.pathDollars2005}). If explore had gone to zero at the worst moment on the T-bill path, the exact drop would have been ${ex.exactDrop2007} from 2007 and ${ex.exactDrop2005} from 2005, versus the formula's ${ex.formulaAtPath2007} and ${ex.formulaAtPath2005}.`,
    ],
    sources: ["BOOK section 2a", "ADD section 1", "ADD section 4"],
    summary: `Preserve, grow, explore. The explore bound holds only at or under ${ex.holdsAt}.`,
    questions: [
      ask("What is the explore jar for?", ["Learning, in a small slice", "The money that must not be timed away", "Borrowing"], 0, "Preserve is the money that must not be lost. Explore is the small learning slice."),
      ask("When does the idea that explore can go to zero hold?", ["Only at or under 2.35% of the account from 2007, or 2.16% from 2005", "For any dollar amount", "It never needs a bound"], 0, "The addendum limits that sentence. A $2,000 label is not, by itself, that bound."),
    ],
  },
  {
    n: 22,
    part: 2,
    title: "Size follows evidence",
    plain: [
      "The more clearly we can say why something should work, what would prove it wrong, and how much it could lose, the more money it may get.",
      "Saying those three things is called *underwriting*.",
    ],
    full: [
      "The order is: tested rule (Strategy C), then an untimed mix (EW4), then a reasoned view, then no edge yet (explore).",
      "EW4 is a new rule. It needs the account owner's yes. It was not walk-forwarded on its own.",
      `What grow cost: in 2008, ${facts.ew4Cost.year2008}. In 2022, ${facts.ew4Cost.year2022}.`,
      "A reasoned view has no sleeve under Design 2. Recursion is not an edge.",
      facts.blanks[3],
    ],
    sources: ["BOOK section 2a", "ADD section 1", "ADD section 7"],
    blanks: [facts.blanks[3]],
    summary: "Size follows how well the reason, the disproof, and the loss are known. Recursion is not an edge.",
    questions: [
      ask("Which kind of idea may get the most money?", ["A tested rule", "A story with no track record", "A guess with no loss limit"], 0, "The tested rule comes before an untimed mix, a reasoned view, and a slice with no edge."),
      ask("Is an untimed mix the same as a finished walk-forward test?", ["No. EW4 alone was not run that way", "Yes", "Only if the slider says so"], 0, "The addendum left EW4's own later-years test unrun. That cell stays blank."),
    ],
  },
  {
    n: 23,
    part: 2,
    title: "Strategy C step by step",
    plain: [
      "Once a month the rule looks at seven baskets. A basket may stay only if it passes both tests from the average and the T-bill chapters.",
      "Calmer baskets get a bigger share. If the whole mix would swing too much, the rule makes it smaller, never bigger. Anything that fails waits in T-bills (SGOV).",
    ],
    full: [
      `The menu is SPY, QQQ, IWM, EFA, IEF, TLT, and GLD. Each is capped at 50%. No leverage. Vol target ${facts.vol.target}, scale down only.`,
      `Backtest ${c.period}: ${c.cagr} a year, worst drop ${c.maxDrawdown}, Sharpe ${c.sharpe}. A backtest, not a promise.`,
      `C was in T-bills at least half the sleeve at ${facts.tbillMonths.atLeastHalf} of month-ends. The mean T-bill share was ${facts.tbillMonths.mean}.`,
    ],
    sources: ["BOOK section 1", "BOOK section 2b", "ADD section 5"],
    summary: `Seven baskets, two tests, calmer gets more, never scaled up. Backtest ${c.cagr} a year, worst drop ${c.maxDrawdown}.`,
    questions: [
      ask("What happens to a basket that fails a test?", ["Its slot waits in SGOV", "It is scaled up", "It is borrowed"], 0, "Failed slots go to the T-bill fund. The mix is never levered up to the vol target."),
      ask("Can the rule invest more than 100% to hit a swing target?", ["No", "Yes", "Only in explore"], 0, "Scale down only, never up, and never more than 100% invested."),
    ],
  },
  {
    n: 24,
    part: 2,
    title: "Nov 30, 2026 signal",
    pinned: "signal",
    plain: [
      "At the Nov 30, 2026 close, only one basket, SPY, passed both tests. So the rule would put a small share in SPY and the rest in T-bills (SGOV).",
      "This is what the rule says. It is not a purchase.",
    ],
    full: [
      `Of the Strategy C sleeve: SPY ${n30.sleeveSpy}, SGOV ${n30.sleeveSgov}. SPY was ${n30.rows[0].above} its 210-day line. A small drop by the Dec 31 signal would move all of C to SGOV.`,
      "The Nov 30 picture is a real month, not the usual month. Dollar illustrations, if any, stay in the proposed card.",
    ],
    sources: ["BOOK section 1", "BOOK section 2e", "ADD section 5"],
    summary: "The Nov 30, 2026 signal was mostly T-bills inside Strategy C. A signal is not an order.",
    questions: [
      ask("Was the Nov 30 signal a purchase?", ["No", "Yes", "Only if this chapter is open"], 0, "A signal says what the rule would do. Nothing was placed."),
      ask("Which basket passed both tests that day?", ["SPY", "All seven", "None"], 0, "Only SPY passed. The rest of that sleeve would wait in SGOV."),
    ],
  },
  {
    n: 25,
    part: 2,
    title: "Thesis names, 0 proposed",
    plain: [
      "A written reason why a company or sector might do well is called a *thesis*. A story can feel convincing and still be wrong, so ideas get the least money until they are tested.",
      "Private companies have no shares to buy here.",
    ],
    full: [
      "Anduril, Saronic, and Hadrian are private. XLE, KIE, and XMTR passed the Nov 30 trend tests. None is proposed.",
      "Old dollar cells for XLE, KIE, and XMTR are not live. Under Design 2 there is no thesis sleeve.",
    ],
    sources: ["BOOK section 3", "ADD section 6"],
    summary: "Names proposed: 0. Private companies are not for sale here. Old dollar cells are not live.",
    questions: [
      ask("How many thesis names are proposed?", ["0", "3", "7"], 0, "Passing a trend test was not a proposal. The old dollar cells are withdrawn."),
      ask("Can a private company be bought in this account?", ["No", "Yes", "Only through SGOV"], 0, "A private company has no shares this account can buy."),
    ],
  },
  {
    n: 26,
    part: 2,
    title: "Practice venues",
    plain: [
      "A *venue* is a place to practice one skill, like guessing well, with pretend or logged money. These sit beside the paper account, never inside it.",
    ],
    full: [
      "Same status as the prediction-market chapter. Interactive Brokers: do not open. Kalshi demo: not opened. Polymarket: shadow log, no wallet.",
    ],
    sources: ["BOOK section 4c", "BOOK section 4d", "BOOK section 4e"],
    summary: "Practice venues sit beside the paper account. None is opened.",
    questions: [
      ask("Does a practice venue use the paper account's money?", ["No. It sits beside it", "Yes", "Only the explore sleeve"], 0, "Kalshi, a shadow log, and a broker that stays closed are not this account."),
      ask("What is the instruction on Interactive Brokers?", ["Do not open", "Open a live account", "Fund it from the paper cash"], 0, "The book says do not open it."),
    ],
  },
  {
    n: 27,
    part: 2,
    title: "Learning loop",
    plain: [
      "Write down what you think will happen, with a date. Later, check what did happen. Keep the lesson.",
      "A score for how good the guesses were is called a *Brier score*. 0 is perfect. 0.25 is what always guessing 50% would score.",
    ],
    full: [
      `The book sets a weekday routine at 8 AM CT, first run ${facts.learning.firstRun}, first scoring ${facts.learning.firstScore}. No scored prediction yet. This page does not claim the first run has or has not happened.`,
      "Zion Alpha leads. Seraphim critiques. Seraphim places no orders, holds no keys, and is not an approval.",
      "The loop never changes caps, gates, leverage, options, shorting, or sleeve sizes by itself.",
    ],
    sources: ["BOOK section 5", "BOOK section 6", "ADD section 6"],
    summary: "Guesses are written, then scored. None has been scored yet. The loop cannot change the locks.",
    questions: [
      ask("What is a perfect Brier score?", ["0", "0.25", "100"], 0, "0 is a perfect single outcome match. 0.25 is a guess that always says 50%."),
      ask("Can the learning loop change the −10% gate by itself?", ["No", "Yes", "Only on Results"], 0, "Caps, gates, leverage, options, shorting, and sleeve sizes stay put unless the account owner says yes."),
    ],
  },
  {
    n: 28,
    part: 2,
    title: "Hard stops",
    pinned: "hard",
    plain: [
      "Some moves are never made by a program on its own. A person has to say yes, in words, every time.",
      "These are called *hard stops*. They exist so a fast mistake cannot reach the money.",
    ],
    full: [
      "The stops: no real-money trade. No opening or funding of any account. No spend. No leverage, options, margin, or shorting. No change to caps or the −2 / −4 / −10 gates. No new instrument or rule, including EW4.",
      `Moving sleeve money is written three ways, and this chapter does not pick one. ${facts.hardStopWordings.section6} ${facts.hardStopWordings.section10} ${facts.hardStopWordings.section11a}`,
      "The kill switch is not a hard stop and is not shown here. This chapter has no switch and no link that changes a setting.",
    ],
    sources: ["BOOK section 10", "BOOK section 6", "BOOK section 11a"],
    summary: "Hard stops need the account owner's explicit yes in chat. No button here changes one.",
    questions: [
      ask("Who can allow a hard stop to move?", ["The account owner, in words, each time", "A finished chapter", "The kill switch"], 0, "A program does not clear a hard stop. The kill switch is a different control and is not this list."),
      ask("How many wordings of moving sleeve money are taught here?", ["Three, and none is chosen as the winner", "One", "None"], 0, "The book says it three ways. This chapter leaves the difference standing."),
    ],
  },
  {
    n: 29,
    part: 2,
    title: "Nothing to approve",
    pinned: "approve",
    plain: [
      "A request is something you would answer yes or no.",
      "Ideas is the source of truth for whether anything is waiting. This chapter does not keep a separate list.",
    ],
    full: [
      "Design 2 is not adopted. Placing this tutorial in the app is not a trade approval.",
      "Do not treat an older guide's list as if it were still waiting.",
    ],
    sources: ["APP Ideas", "ADD section 8"],
    summary: "Nothing in this chapter is a signature. Ideas says whether anything is waiting.",
    questions: [
      ask("Where do you look to see if something is waiting to sign?", ["Ideas", "An old list copied into this chapter", "The mix viewer"], 0, "Ideas is the source of truth. This chapter does not replace it."),
      ask("Does putting this tutorial in the app approve a trade?", ["No", "Yes", "Only Design 2"], 0, "A teaching page is not a signature, and Design 2 is not adopted."),
    ],
  },
  {
    n: 30,
    part: 2,
    title: "Stress test comparators, none adopted",
    plain: [
      "A second, separate check of the numbers is called a *stress test*. It found the headline was picked on the same past it was scored on. That is called *in-sample*.",
      "Testing on years the choice never saw is called *walk-forward*.",
    ],
    full: [
      `From 2007, 100% Strategy C was ${c.cagr} a year with a worst drop of ${c.maxDrawdown}. The rows in the viewer are the mixes that were actually run. None is adopted.`,
      `Rule 3's in-sample pick, tested on ${facts.walkForward.period}: ${facts.walkForward.inSamplePick}. ${facts.walkForward.inSampleNote}`,
      "The check is a critique, not an approval.",
      `Bound formula: ${ex.formula}. If explore had gone to zero at the worst moment on the T-bill path, the exact drop would have been ${ex.exactDrop2007} from 2007 and ${ex.exactDrop2005} from 2005, versus the formula's ${ex.formulaAtPath2007} and ${ex.formulaAtPath2005}.`,
    ],
    sources: ["ADD section 1", "ADD section 2", "ADD section 4"],
    summary: "The comparators are in-sample unless the row says walk-forward. None is adopted.",
    questions: [
      ask("What does in-sample mean?", ["The mix was picked on the same past it was scored on", "The mix was tested on years it never saw", "The mix is adopted"], 0, "Walk-forward is the later-years test. In-sample is the shared past."),
      ask("Did the stress test adopt a mix?", ["No", "Yes, Design 2", "Yes, the highest return"], 0, "Every row stays proposed. A critique is not a yes."),
    ],
  },
  {
    n: 31,
    part: 2,
    title: "Written, not running",
    plain: [
      "Running means a rule acts on the account by itself. Nothing here does. The rules are written down so they can be checked first.",
    ],
    full: [
      "API keys: none on this phone or this public page. Paper orders are whatever the snapshot says, which is none in the current photo.",
      `Scored predictions: 0. First scoring date in the book: ${facts.learning.firstScore}.`,
    ],
    sources: ["APP", "BOOK section 11a", "BOOK section 6"],
    summary: "The rules are written. They are not running, and there are no keys on this page.",
    questions: [
      ask("Is a written rule the same as a rule that is sending orders?", ["No", "Yes", "Only on Results"], 0, "Written means it can be checked. Running would mean it acts by itself. It does not."),
      ask("Where are the API keys?", ["Not on this phone and not on this page", "In Learn", "In the snapshot file as a secret"], 0, "The settings page says the keys are not stored here. The runner refuses without them."),
    ],
  },
  {
    n: 32,
    part: 2,
    title: "Agent capability map",
    plain: [
      "A list of what the helper program has actually shown it can do, and what it has not.",
      "Place paper orders: not yet demonstrated. No keys.",
    ],
    full: [
      "Status words from the book: Demonstrated, In place, Proposed, Not yet demonstrated.",
      "The addendum says the daily-learning leads file named in the book was not found. That row keeps the book's in-place status and adds the correction.",
      "A lead never resizes a bet.",
    ],
    sources: ["BOOK section 11a", "ADD section 6"],
    summary: "Demonstrated, proposed, or not yet. Placing paper orders is not yet demonstrated.",
    questions: [
      ask("Has placing a paper order been demonstrated?", ["No", "Yes", "Only as a backtest"], 0, "No keys, and no paper fill. The backtest is a different row."),
      ask("What is a lead allowed to do to a bet?", ["Nothing. It does not resize one", "Double it", "Send it"], 0, "Leads are notes until a primary source backs them. They do not change size."),
    ],
  },
  {
    n: 33,
    part: 2,
    title: "Strategist map",
    plain: [
      "Each way of investing here, and how far along it is: tested, proposed, or only a sketch. Nothing on it is placed or running.",
    ],
    full: [
      `Design 2: proposed, needs the account owner, not placed. From 2007 it was ${facts.mixes[3].from2007.cagr} a year with a worst drop of ${facts.mixes[3].from2007.dd}, and that pair is in-sample.`,
      `Explore: the bound holds only at or under ${ex.holdsAt}.`,
      facts.blanks[3],
    ],
    sources: ["BOOK section 11b", "ADD section 1", "ADD section 4", "ADD section 7"],
    blanks: [facts.blanks[3]],
    summary: "Design 2 is proposed and in-sample. Nothing on the map is placed.",
    questions: [
      ask("What is Design 2's status?", ["Proposed, not placed", "Adopted", "A finished live record"], 0, "The map says proposed. The return is an in-sample backtest, beside its worst drop."),
      ask("Is the old 75 / 20 / 5 split the working plan?", ["No. It is a sketch only", "Yes", "It is Strategy A"], 0, "The book kept it as a reference and stopped using it as the working split."),
    ],
  },
  {
    n: 34,
    part: 2,
    title: "Asset class map",
    plain: [
      "An *asset class* is a type of thing you can own, like company shares, government bonds, or gold.",
      "This map shows which ones this practice account can reach, and which stay closed.",
    ],
    full: [
      "US-listed stocks and ETFs are available on this paper account. Fractional trading, margin, and shorting are read from the snapshot.",
      "Crypto is possible on Alpaca paper and the app says no crypto. Options are supported by the broker and this account is level 0.",
      "Bonds, gold, and foreign stocks are reached only through funds such as IEF, TLT, GLD, and EFA.",
      "Interactive Brokers: do not open. Kalshi demo: not opened. Polymarket: a shadow log. Private companies: not available. OTC listings: unverified. A managed-futures fund such as DBMF needs the account owner's yes.",
      "The book says paper does not simulate dividends, slippage, or queue position. The addendum left the dividend question unverified.",
    ],
    sources: ["BOOK section 11c", "APP", "ADD section 7"],
    blanks: [facts.blanks[1]],
    summary: "Stocks and ETFs on paper are reachable. Crypto, options, other brokers, and private companies stay closed.",
    questions: [
      ask("How does this account reach gold?", ["Through a fund such as GLD", "By holding bars in the app", "It cannot be named"], 0, "Gold, bonds, and foreign stocks show up here as ETFs, not as a separate account."),
      ask("What is the status of an OTC listing such as the one the book checked?", ["Unverified", "Approved", "Already held"], 0, "The book left Alpaca tradability of that OTC listing unverified. It is not a candidate."),
    ],
  },
];

export function chapterByNumber(n: number): Chapter | undefined {
  return chapters.find((chapter) => chapter.n === n);
}
