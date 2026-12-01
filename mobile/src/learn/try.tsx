import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LAST_UPDATED } from '../buildInfo';
import { paperFigures, paperSnapshot } from '../paperAccount';
import { color, mono, sans, sansStrong } from '../theme';
import facts from './facts.json';
import { MixRows, ScenarioPills, StatusList, TabMap, TeachSlider } from './interact';
import { brier, compoundEnd, gainsOnGains, inverseVolShares, moneyNoCents, oneDecimal, recoverPct, typicalDayPct, volTargetInvested } from './math';
import { Cyan, RegisterCard } from './parts';

const note = { ...sans, color: color.muted, fontSize: 14, lineHeight: 20 };
const body = { ...sans, color: color.text, fontSize: 16, lineHeight: 22 };

export function ChapterTry({ n, ideasBlocked }: { n: number; ideasBlocked: boolean }) {
  switch (n) {
    case 1:
      return null;
    case 2:
    case 5:
      return <MoneyCard />;
    case 3:
      return <HoldingPills />;
    case 4:
      return <OrderStrip />;
    case 6:
      return <PhotoCard />;
    case 7:
      return <TabMap ideasBlocked={ideasBlocked} />;
    case 8:
      return <CompoundLab />;
    case 9:
      return <GateLab />;
    case 10:
      return <VolLab />;
    case 11:
      return <AverageLab />;
    case 12:
      return <TestGrid />;
    case 13:
      return <OverlapLab />;
    case 14:
      return (
        <View style={{ gap: 10 }}>
          <MixRows />
          <DriftPills />
        </View>
      );
    case 15:
      return <ProofPills />;
    case 16:
      return <FixedPicture />;
    case 17:
      return (
        <RegisterCard kind="madeup">
          <Text style={body}>Made-up: a $200 premium can go to $0.</Text>
        </RegisterCard>
      );
    case 18:
      return <CryptoFacts />;
    case 19:
    case 26:
      return <VenueList />;
    case 21:
      return <Jars />;
    case 22:
      return <Underwriting />;
    case 23:
      return <StrategySteps />;
    case 24:
      return <SignalBar />;
    case 25:
      return <ThesisPills />;
    case 27:
      return <BrierLab />;
    case 28:
      return <HardList />;
    case 29:
      return <IdeasLive blocked={ideasBlocked} />;
    case 30:
      return <MixRows />;
    case 32:
      return <AgentMap />;
    case 33:
      return <StrategistMap />;
    case 34:
      return <AssetMap />;
    default:
      return null;
  }
}

function MoneyCard() {
  return (
    <RegisterCard kind="real">
      <Text style={note}>Equity</Text>
      <Text style={styles.big}>{paperFigures.equity}</Text>
      <Text style={styles.line}>Cash {paperFigures.cash}</Text>
      <Text style={styles.line}>Buying power {paperFigures.buyingPower}</Text>
      <Text style={styles.line}>Portfolio value {paperFigures.portfolioValue}</Text>
      <Text style={note}>
        Positions {paperSnapshot.positions.length}. Open orders {paperSnapshot.open_order_count}. Closed orders{' '}
        {paperSnapshot.closed_order_count}.
      </Text>
    </RegisterCard>
  );
}

function PhotoCard() {
  return (
    <RegisterCard kind="real">
      <Text style={styles.line}>Checked {paperFigures.checkedAt}</Text>
      <Text style={styles.line}>Last updated {LAST_UPDATED}</Text>
      <Text style={note}>
        Max margin multiplier {paperSnapshot.configurations.max_margin_multiplier}.{' '}
        {paperSnapshot.configurations.no_shorting ? 'No shorting.' : 'Shorting is on.'} Options level{' '}
        {paperSnapshot.configurations.max_options_trading_level}.{' '}
        {paperSnapshot.configurations.fractional_trading ? 'Fractional trading on.' : 'Fractional trading off.'}
      </Text>
    </RegisterCard>
  );
}

function HoldingPills() {
  return (
    <ScenarioPills
      label="Made-up one-day move"
      pills={[
        {
          id: 'one',
          label: 'One company',
          register: 'madeup',
          body: <Text style={body}>Made-up: one company −8%.</Text>,
        },
        {
          id: 'basket',
          label: 'A basket',
          register: 'madeup',
          body: (
            <Text style={body}>
              Made-up: a basket of 500, where that one company is a small part. The basket moves less than the one company.
            </Text>
          ),
        },
        {
          id: 'cash',
          label: 'Cash that waits',
          register: 'madeup',
          body: <Text style={body}>Made-up: cash that waits barely moves. No ticker prices are used here.</Text>,
        },
      ]}
    />
  );
}

function OrderStrip() {
  const steps = [
    {
      name: 'Ask',
      text: `An order would wait on Ideas. Open orders ${paperSnapshot.open_order_count}. Nothing is waiting to sign.`,
    },
    {
      name: 'Match',
      text: `A fill is the match. Closed orders ${paperSnapshot.closed_order_count}. Nothing has filled in this snapshot.`,
    },
    {
      name: 'Own',
      text: `A position is what you hold. Positions ${paperSnapshot.positions.length}. Cash is the whole account.`,
    },
  ] as const;
  const [step, setStep] = useState(0);
  return (
    <RegisterCard kind="real">
      <View style={styles.row}>
        {steps.map((item, index) => (
          <Pressable key={item.name} onPress={() => setStep(index)} accessibilityRole="button">
            <Text style={[styles.step, step === index ? styles.stepOn : null]}>
              {index === 0 ? 'Ask' : index === 1 ? 'Match' : 'Own'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={body}>{steps[step].text}</Text>
    </RegisterCard>
  );
}

function CompoundLab() {
  return (
    <View style={{ gap: 10 }}>
      <TeachSlider
        label="Made-up rate on $1,000, for 10 years"
        min={0}
        max={12}
        step={1}
        formula="$1,000 × (1 + rate) ^ years"
        result={(rate) => {
          const end = compoundEnd(rate, 10);
          const extra = gainsOnGains(rate, 10);
          return `${moneyNoCents(end)} after 10 years at ${rate}%. Of which, gains on gains ${moneyNoCents(extra)}.`;
        }}
      />
      <RateYears />
      <ScenarioPills
        label="Made-up path back"
        pills={[
          {
            id: 'ten',
            label: 'Made-up: lose 10%',
            register: 'madeup',
            body: <Text style={body}>Made-up: lose 10%, then need +{oneDecimal(recoverPct(10))}% to get back.</Text>,
          },
          {
            id: 'half',
            label: 'Made-up: lose 50%',
            register: 'madeup',
            body: <Text style={body}>Made-up: lose 50%, then need +{oneDecimal(recoverPct(50))}% to get back.</Text>,
          },
        ]}
      />
    </View>
  );
}

function RateYears() {
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(10);
  const end = compoundEnd(rate, years);
  const extra = gainsOnGains(rate, years);
  return (
    <RegisterCard kind="madeup">
      <Text style={body}>Rate and years, still made up. Formula: $1,000 × (1 + rate) ^ years.</Text>
      <View style={styles.row}>
        {[0, 5, 10, 12].map((item) => (
          <Pressable key={item} onPress={() => setRate(item)} accessibilityRole="button">
            <Text style={styles.step}>{item}%</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        {[1, 2, 10, 30].map((item) => (
          <Pressable key={item} onPress={() => setYears(item)} accessibilityRole="button">
            <Text style={[styles.step, years === item ? styles.stepOn : null]}>{item} yr</Text>
          </Pressable>
        ))}
      </View>
      <Cyan>
        {moneyNoCents(end)} after {String(years)} years at {String(rate)}%. Gains on gains {moneyNoCents(extra)}.
      </Cyan>
    </RegisterCard>
  );
}

function GateLab() {
  return (
    <View style={{ gap: 10 }}>
      <ScenarioPills
        label="Made-up brakes"
        pills={[
          {
            id: 'a',
            label: 'Made-up: down 1.5% today',
            register: 'madeup',
            body: <Text style={body}>Buying continues.</Text>,
          },
          {
            id: 'b',
            label: 'Made-up: down 2.5% today',
            register: 'madeup',
            body: <Text style={body}>No new buys.</Text>,
          },
          {
            id: 'c',
            label: 'Made-up: down 4.5% this week',
            register: 'madeup',
            body: <Text style={body}>Pause.</Text>,
          },
          {
            id: 'd',
            label: 'Made-up: down 10% from the high point',
            register: 'madeup',
            body: (
              <Text style={body}>
                App rule: flatten to T-bills and suspend the book. The book also says go to cash and halt. Not resolved here.
              </Text>
            ),
          },
        ]}
      />
      <GateSlider />
    </View>
  );
}

function GateSlider() {
  const [fall, setFall] = useState(0);
  const message =
    fall <= -10
      ? 'App rule: flatten to T-bills and suspend the book. The book also says go to cash and halt. Not resolved here.'
      : fall <= -4
        ? 'This made-up fall is past 4%. On a week, that is the pause. This slider is a fall from the high point, not a week.'
        : fall <= -2
          ? 'This made-up fall is past 2%. On a day, new buys stop. This slider is a fall from the high point, not a day.'
          : 'No brake on this made-up fall.';
  return (
    <RegisterCard kind="madeup">
      <Text style={body}>Made-up fall from the high point. The brake lines are fixed. They are not draggable.</Text>
      <Text style={styles.big}>{fall.toFixed(1)}%</Text>
      <View style={styles.track}>
        {[-2, -4, -10].map((mark) => (
          <View key={mark} style={[styles.mark, { left: `${((0 - mark) / 12) * 100}%` }]} />
        ))}
        <View style={[styles.knob, { left: `${((0 - fall) / 12) * 100}%` }]} />
      </View>
      <View style={styles.row}>
        {[0, -1.5, -2.5, -4.5, -10, -12].map((item) => (
          <Pressable key={item} onPress={() => setFall(item)} accessibilityRole="button">
            <Text style={styles.step}>{item}%</Text>
          </Pressable>
        ))}
      </View>
      <Text style={body}>{message}</Text>
    </RegisterCard>
  );
}

function VolLab() {
  const shares = inverseVolShares([0.1, 0.15, 0.2]);
  return (
    <View style={{ gap: 10 }}>
      <TeachSlider
        label="Yearly swing, made up, 5% to 50%"
        min={5}
        max={50}
        step={1}
        formula="about X% on a typical day = yearly ÷ √252. Approximate."
        result={(yearly) => `About ${typicalDayPct(yearly).toFixed(2)}% on a typical day.`}
      />
      <RegisterCard kind="signal">
        <Text style={body}>
          At a 19.9% yearly swing, the same formula is about {typicalDayPct(19.9).toFixed(2)}%. That 19.9% is SPY's Nov 30,
          2026 figure, used only as a check.
        </Text>
      </RegisterCard>
      <ScenarioPills
        label="Nov 30, 2026 volatility"
        pills={['IEF 6.3%', 'SPY 19.9%', 'GLD 25.9%', 'QQQ 31.0%'].map((label) => ({
          id: label,
          label,
          register: 'signal' as const,
          body: <Text style={body}>{label} at the Nov 30, 2026 close. A reading, not an order.</Text>,
        }))}
      />
      <Text style={note}>
        Made-up check, not on the slider's account: three funds at 10%, 15%, and 20% would share{' '}
        {shares.map((share) => `${share.toFixed(1)}%`).join(' / ')} under inverse-vol.
      </Text>
    </View>
  );
}

function AverageLab() {
  const rows = facts.nov30.rows;
  const [close, setClose] = useState(732);
  const line = 729;
  return (
    <View style={{ gap: 10 }}>
      <ScenarioPills
        label="Nov 30, 2026 close and 210-day average"
        pills={rows.map((row) => ({
          id: row.ticker,
          label: row.ticker,
          register: 'signal' as const,
          body: (
            <Text style={body}>
              {row.ticker} close {row.close}. 210-day average {row.sma}. {row.above}. A signal, not an order.
            </Text>
          ),
        }))}
      />
      <RegisterCard kind="madeup">
        <Text style={body}>
          Made-up SPY close, from 720 to 745, against the real 729.00 line held still. Made-up. In real life the average
          moves too.
        </Text>
        <Text style={styles.big}>{close.toFixed(0)}</Text>
        <View style={styles.row}>
          {[720, 729, 733, 745].map((item) => (
            <Pressable key={item} onPress={() => setClose(item)} accessibilityRole="button">
              <Text style={[styles.step, close === item ? styles.stepOn : null]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={body}>{close > line ? 'Above the line.' : close < line ? 'Below the line.' : 'On the line.'}</Text>
      </RegisterCard>
    </View>
  );
}

function TestGrid() {
  const [ticker, setTicker] = useState(facts.nov30.rows[0].ticker);
  const row = facts.nov30.rows.find((item) => item.ticker === ticker) ?? facts.nov30.rows[0];
  return (
    <RegisterCard kind="signal">
      <Text style={body}>12-month T-bill {facts.nov30.tbill12}. Tap a fund. These are test inputs, not the account's return.</Text>
      <View style={styles.row}>
        {facts.nov30.rows.map((item) => (
          <Pressable key={item.ticker} onPress={() => setTicker(item.ticker)} accessibilityRole="button">
            <Text style={[styles.step, ticker === item.ticker ? styles.stepOn : null]}>{item.ticker}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={body}>Average test: {row.above === 'no' ? 'below the line' : row.above}.</Text>
      <Text style={body}>
        T-bill test: 12-month {row.ret12}, {row.beats === 'yes' ? 'beats T-bills' : 'does not beat T-bills'}.
      </Text>
      <Text style={body}>{row.eligible === 'yes' ? 'Both tests pass.' : 'A failed test sends the slot to SGOV.'}</Text>
    </RegisterCard>
  );
}

function OverlapLab() {
  return (
    <ScenarioPills
      label="Measured overlap"
      pills={[
        {
          id: 'xle',
          label: 'XLE',
          register: 'signal',
          body: (
            <Text style={body}>
              {facts.overlap.xleWeightInSpyNames} of XLE's weight is in SPY names. Those names are {facts.overlap.xleOfSpy} of
              SPY. Holdings as of {facts.overlap.asOf}.
            </Text>
          ),
        },
        {
          id: 'kie',
          label: 'KIE',
          register: 'signal',
          body: (
            <Text style={body}>
              {facts.overlap.kieInSpyCount} of KIE's stocks are in SPY, {facts.overlap.kieWeightInSpyNames} of its weight.
              {facts.overlap.kieOutside} is outside SPY.
            </Text>
          ),
        },
        {
          id: 'ita',
          label: 'ITA',
          register: 'signal',
          body: <Text style={body}>Not measured.</Text>,
        },
        {
          id: 'qqq',
          label: 'QQQ',
          register: 'signal',
          body: <Text style={body}>Not measured.</Text>,
        },
      ]}
    />
  );
}

function DriftPills() {
  const [id, setId] = useState(facts.drift2007.points[0].label);
  const point = facts.drift2007.points.find((item) => item.label === id) ?? facts.drift2007.points[0];
  return (
    <RegisterCard kind="proposed">
      <Text style={body}>Drift of floor+explore / Strategy C / EW4, from 2007, no reset. Not a trade.</Text>
      <View style={styles.row}>
        {facts.drift2007.points.map((item) => (
          <Pressable key={item.label} onPress={() => setId(item.label)} accessibilityRole="button">
            <Text style={[styles.step, id === item.label ? styles.stepOn : null]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <Cyan>{point.shares}</Cyan>
    </RegisterCard>
  );
}

function ProofPills() {
  return (
    <ScenarioPills
      label="Three kinds of proof"
      pills={[
        {
          id: 'backtest',
          label: 'Backtest',
          register: 'sim',
          period: facts.strategyC.period,
          body: (
            <Text style={body}>
              Strategy C, 7 ETFs: {facts.strategyC.cagr} a year, worst drop {facts.strategyC.maxDrawdown}, Sharpe{' '}
              {facts.strategyC.sharpe}.
            </Text>
          ),
        },
        {
          id: 'paper',
          label: 'Paper',
          register: 'real',
          body: (
            <Text style={body}>
              Fills in this snapshot: {paperSnapshot.closed_order_count}. Positions {paperSnapshot.positions.length}.
            </Text>
          ),
        },
        {
          id: 'live',
          label: 'Live',
          register: 'real',
          body: <Text style={body}>Off. No switch exists in this build.</Text>,
        },
      ]}
    />
  );
}

function FixedPicture() {
  return (
    <RegisterCard kind="madeup">
      <Text style={body}>Made-up. This account cannot borrow.</Text>
      <Text style={body}>No borrowing, a 10% fall = −10%.</Text>
      <Text style={body}>Twice the money with half borrowed, the same fall = −20% before interest.</Text>
    </RegisterCard>
  );
}

function CryptoFacts() {
  return (
    <RegisterCard kind="signal" period={facts.crypto.asOf}>
      {facts.crypto.rows.map((row) => (
        <Text key={row.pair} style={body}>
          {row.pair} last {row.last}. 210-day average {row.sma}. 63-day vol {row.vol}. Passes: {row.passes}.
        </Text>
      ))}
    </RegisterCard>
  );
}

function VenueList() {
  return (
    <RegisterCard kind="proposed">
      <Text style={body}>0 accounts opened. 0 wallets.</Text>
      <Text style={note}>Kalshi demo: not opened. At most 10 positions, 5% of the mock balance. Needs the account owner's yes.</Text>
      <Text style={note}>Polymarket: shadow log only. No wallet. Max $100 per hypothetical bet. Not this account.</Text>
      <Text style={note}>Interactive Brokers: do not open.</Text>
    </RegisterCard>
  );
}

function Jars() {
  const jars = [
    ['Preserve', `Floor ${facts.design2Start.floor} plus Strategy C ${facts.design2Start.c}. The money that must not be timed away.`],
    ['Grow', `EW4 ${facts.design2Start.ew4}, ${facts.design2Start.insideEw4}. It stays invested when Strategy C steps aside.`],
    [
      'Explore',
      `Starting illustration ${facts.design2Start.explore} ${facts.design2Start.exploreDollars}, in SGOV until a named experiment. The bound holds only at or under ${facts.exploreBound.holdsAt}.`,
    ],
  ] as const;
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View style={{ gap: 8 }}>
      {jars.map(([name, line]) => (
        <Pressable key={name} onPress={() => setOpen(open === name ? null : name)} accessibilityRole="button">
          <RegisterCard kind="proposed">
            <Text style={styles.step}>{name}</Text>
            <Text style={body}>{open === name ? line : 'Tap for the full line.'}</Text>
          </RegisterCard>
        </Pressable>
      ))}
    </View>
  );
}

function Underwriting() {
  return (
    <ScenarioPills
      label="How much evidence"
      pills={[
        {
          id: 'tested',
          label: 'Tested rule',
          register: 'sim',
          period: facts.strategyC.period,
          body: (
            <Text style={body}>
              Why: a written rule on old prices. What would prove it wrong: the paper record, or a deeper fall. How much it
              could lose: worst drop {facts.strategyC.maxDrawdown}, beside {facts.strategyC.cagr} a year.
            </Text>
          ),
        },
        {
          id: 'untimed',
          label: 'Untimed mix',
          register: 'proposed',
          body: (
            <Text style={body}>
              EW4 needs the account owner's yes. Its own later-years test was not run. In 2008, {facts.ew4Cost.year2008}. In
              2022, {facts.ew4Cost.year2022}.
            </Text>
          ),
        },
        {
          id: 'reason',
          label: 'Reasoned view',
          register: 'proposed',
          body: <Text style={body}>No sleeve now. Why, disproof, and loss: blank. Names proposed: 0.</Text>,
        },
        {
          id: 'none',
          label: 'No edge yet',
          register: 'proposed',
          body: (
            <Text style={body}>
              Explore. The bound holds only at or under {facts.exploreBound.holdsAt}. A fixed dollar label is not that bound.
            </Text>
          ),
        },
      ]}
    />
  );
}

function StrategySteps() {
  const steps = [
    'Menu: SPY, QQQ, IWM, EFA, IEF, TLT, GLD.',
    'Test 1, the 210-day average: only SPY was above it at the Nov 30, 2026 close.',
    'Test 2, the T-bill: SPY passed. QQQ, IWM, and EFA beat T-bills and failed the average. IEF, TLT, and GLD failed both.',
    `Share of the C sleeve: SPY ${facts.nov30.sleeveSpy}, SGOV ${facts.nov30.sleeveSgov}. SPY alone was ${facts.vol.spyAlone} against an ${facts.vol.target} target, so nothing was scaled up.`,
  ];
  const [step, setStep] = useState(0);
  const [swing, setSwing] = useState(8);
  const invested = volTargetInvested(swing);
  const shares = inverseVolShares([0.1, 0.15, 0.2]);
  return (
    <View style={{ gap: 10 }}>
      <RegisterCard kind="signal">
        <View style={styles.row}>
          {['Menu', 'Test 1', 'Test 2', 'Share'].map((label, index) => (
            <Pressable key={label} onPress={() => setStep(index)} accessibilityRole="button">
              <Text style={[styles.step, step === index ? styles.stepOn : null]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={body}>{steps[step]}</Text>
      </RegisterCard>
      <RegisterCard kind="madeup">
        <Text style={body}>
          Made-up funds swinging 10% / 15% / 20% get {shares.map((share) => `${share.toFixed(1)}%`).join(' / ')}. Formula:
          each 1/vol ÷ the sum.
        </Text>
      </RegisterCard>
      <RegisterCard kind="madeup">
        <Text style={body}>Made-up mix swing from 4% to 16%, against the 8% target. Invested = 8 ÷ swing, and never above 100%.</Text>
        <View style={styles.row}>
          {[4, 8, 10, 16].map((item) => (
            <Pressable key={item} onPress={() => setSwing(item)} accessibilityRole="button">
              <Text style={[styles.step, swing === item ? styles.stepOn : null]}>{item}%</Text>
            </Pressable>
          ))}
        </View>
        <Text style={body}>
          At {swing}%, {invested.toFixed(0)}% invested
          {invested < 100 ? ` and ${(100 - invested).toFixed(0)}% in SGOV` : ''}. Never above 100%.
        </Text>
      </RegisterCard>
    </View>
  );
}

function SignalBar() {
  return (
    <RegisterCard kind="signal">
      <Text style={body}>Shares of the C sleeve, not dollars, not orders.</Text>
      <View style={styles.bar}>
        <View style={{ flex: 10.56, backgroundColor: color.cyan }} />
        <View style={{ flex: 89.44, backgroundColor: color.muted }} />
      </View>
      <Text style={styles.line}>SPY {facts.nov30.sleeveSpy}</Text>
      <Text style={styles.line}>SGOV {facts.nov30.sleeveSgov}</Text>
    </RegisterCard>
  );
}

function ThesisPills() {
  return (
    <ScenarioPills
      label="Names"
      pills={[
        {
          id: 'private',
          label: 'Private',
          register: 'proposed',
          body: <Text style={body}>Private companies have no shares to buy here. Names proposed: 0.</Text>,
        },
        {
          id: 'listed',
          label: 'Listed',
          register: 'proposed',
          body: (
            <Text style={body}>
              XLE, KIE, and XMTR passed the Nov 30 trend tests. Old dollar cells are not live. Names proposed: 0.
            </Text>
          ),
        },
      ]}
    />
  );
}

function BrierLab() {
  const [guess, setGuess] = useState(50);
  const [happened, setHappened] = useState(true);
  return (
    <RegisterCard kind="madeup">
      <Text style={body}>Made-up guess. Formula: (guess − outcome)². This is one guess, not a running average.</Text>
      <View style={styles.row}>
        {[0, 25, 50, 75, 100].map((item) => (
          <Pressable key={item} onPress={() => setGuess(item)} accessibilityRole="button">
            <Text style={[styles.step, guess === item ? styles.stepOn : null]}>{item}%</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Pressable onPress={() => setHappened(true)} accessibilityRole="button">
          <Text style={[styles.step, happened ? styles.stepOn : null]}>It happened</Text>
        </Pressable>
        <Pressable onPress={() => setHappened(false)} accessibilityRole="button">
          <Text style={[styles.step, !happened ? styles.stepOn : null]}>It didn't</Text>
        </Pressable>
      </View>
      <Cyan>{brier(guess, happened).toFixed(2)}</Cyan>
      <Text style={note}>0 is perfect. 0.25 is what always guessing 50% would score on a yes-or-no event.</Text>
    </RegisterCard>
  );
}

function HardList() {
  const lines = [
    'No real-money trade.',
    'No opening or funding of any account.',
    'No spend.',
    'No leverage, options, margin, or shorting.',
    'No change to caps or the −2 / −4 / −10 gates.',
    'No new instrument or rule, including EW4.',
    'Moving sleeve money: three wordings in the book, not resolved here.',
  ];
  return (
    <RegisterCard kind="proposed">
      {lines.map((line) => (
        <Text key={line} style={body}>
          {line}
        </Text>
      ))}
      <Text style={note}>No switch. No request. The kill switch is not in this list.</Text>
    </RegisterCard>
  );
}

function IdeasLive({ blocked }: { blocked: boolean }) {
  return (
    <RegisterCard kind="real">
      <Text style={body}>
        {blocked
          ? 'Ideas has something waiting. This chapter does not describe it and does not sign it.'
          : 'Nothing is waiting to sign. Open orders 0. Design 2 is not adopted. Placing this tutorial in the app is not a trade approval.'}
      </Text>
    </RegisterCard>
  );
}

function AgentMap() {
  return (
    <StatusList
      filters={['All', 'Demonstrated', 'In place', 'Proposed', 'Not yet demonstrated']}
      rows={[
        { title: 'Pull prices and reproduce a signal', status: 'Demonstrated', detail: 'The Oct 30 example reproduced. The Nov 30 signal was cross-checked. BOOK §11a.' },
        { title: 'Re-run the backtest code', status: 'Demonstrated', detail: 'BOOK §11a.' },
        { title: 'Listed versus private', status: 'Demonstrated', detail: 'BOOK §3a.' },
        { title: 'Measure overlap', status: 'Demonstrated', detail: 'SPY sector files as of Nov 27, 2026. QQQ weights and ITA are blank. BOOK §3d.' },
        { title: 'Derive an allocation', status: 'Demonstrated', detail: 'As a proposal, chosen on the same 2007–2026 past it reports. BOOK §11a.' },
        { title: 'Read the paper dashboard', status: 'Demonstrated', detail: 'The snapshot was read earlier. No keys, so it cannot be read automatically. BOOK §11a.' },
        { title: 'Place paper orders', status: 'Not yet demonstrated', detail: 'No keys. No paper fill.' },
        { title: 'Learning loop', status: 'Proposed', detail: 'No scored prediction yet. First scoring date Dec 31, 2026. BOOK §6.' },
        { title: 'Daily learning routine', status: 'In place', detail: 'Weekdays at 8 AM CT. The addendum says the leads file named in the book was not found. ADD §6.' },
        { title: 'Partner critique', status: 'In place', detail: 'Seraphim critiques. No orders, no keys, not an approval. BOOK §5.' },
        { title: 'Proof of getting better', status: 'Not yet demonstrated', detail: 'Only the paper record against dated guesses would count. BOOK §11a.' },
      ]}
    />
  );
}

function StrategistMap() {
  const d2 = facts.mixes[3].from2007;
  return (
    <StatusList
      filters={['All', 'Demonstrated', 'In place', 'Proposed', 'Not yet demonstrated', 'Sketch only']}
      rows={[
        { title: 'Old 75 / 20 / 5 split', status: 'Sketch only', detail: 'Not the working split. Not placed. Not adopted. BOOK §2g.' },
        { title: 'Design 2', status: 'Proposed', detail: `Needs the account owner. Not placed. From 2007: ${d2.cagr} a year, worst drop ${d2.dd}. In-sample. ADD §1.` },
        { title: 'EW4 grow sleeve', status: 'Proposed', detail: 'Needs the account owner. A new rule using funds already in the menu. Its own later-years test was not run. ADD §7.' },
        { title: 'Explore bound', status: 'Proposed', detail: `The bound holds only at or under ${facts.exploreBound.holdsAt}. ADD §4.` },
        { title: 'Size by underwriting', status: 'In place', detail: 'Tested rule, then reasoned view, then no edge. BOOK §2a.' },
        { title: 'Strategy C rules', status: 'In place', detail: `Backtest ${facts.strategyC.period}: ${facts.strategyC.cagr} a year, worst drop ${facts.strategyC.maxDrawdown}. Not paper, not live. BOOK §2b.` },
        { title: 'Overlap check', status: 'Demonstrated', detail: 'Demonstrated for SPY. QQQ weights and ITA blank. No name proposed. BOOK §3d.' },
        { title: 'Beat SPY on paper', status: 'Not yet demonstrated', detail: 'No trades yet. BOOK §11b.' },
        { title: 'An edge from recursion', status: 'Not yet demonstrated', detail: 'Not claimed. BOOK §11b.' },
      ]}
    />
  );
}

function AssetMap() {
  return (
    <StatusList
      filters={['All', 'Available', 'Closed', 'Unverified']}
      rows={[
        {
          title: 'US stocks and ETFs',
          status: 'Available',
          detail: `This paper account ${paperFigures.accountNumber}. Fractional ${paperSnapshot.configurations.fractional_trading ? 'on' : 'off'}. Margin multiplier ${paperSnapshot.configurations.max_margin_multiplier}. ${paperSnapshot.configurations.no_shorting ? 'Shorting off.' : 'Shorting is on.'}`,
        },
        { title: 'Crypto', status: 'Closed', detail: 'Alpaca paper could pretend-trade it. This app\'s rules say no crypto.' },
        { title: 'Options', status: 'Closed', detail: `Supported by the broker. This account is level ${paperSnapshot.configurations.max_options_trading_level}.` },
        { title: 'Bonds, gold, foreign stocks via ETFs', status: 'Available', detail: 'IEF, TLT, GLD, and EFA are the path named in the book. BOOK §11c.' },
        { title: 'Interactive Brokers', status: 'Closed', detail: 'Do not open.' },
        { title: 'Kalshi demo', status: 'Closed', detail: 'Not opened. Beside the paper account.' },
        { title: 'Polymarket', status: 'Closed', detail: 'Shadow log of public prices. No wallet.' },
        { title: 'Private companies', status: 'Closed', detail: 'Not available.' },
        { title: 'OTC listings', status: 'Unverified', detail: 'Not a candidate. BOOK §3a.' },
        { title: 'Managed futures such as DBMF', status: 'Closed', detail: 'Needs the account owner\'s explicit yes. BOOK §11c.' },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  big: { ...mono, color: color.cyan, fontSize: 28, lineHeight: 34 },
  line: { ...mono, color: color.cyan, fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  step: { ...sansStrong, color: color.text, fontSize: 14 },
  stepOn: { color: color.cyan },
  track: { height: 22, justifyContent: 'center', backgroundColor: '#1A232A', borderRadius: 6 },
  mark: { position: 'absolute', width: 2, top: 0, bottom: 0, backgroundColor: color.text },
  knob: {
    position: 'absolute',
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: 8,
    backgroundColor: color.cyan,
  },
  bar: { flexDirection: 'row', height: 18, borderRadius: 6, overflow: 'hidden' },
});
