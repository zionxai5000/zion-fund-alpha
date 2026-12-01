import { ScrollView, Text, View } from 'react-native';

import { PracticeChart } from '../../components/PracticeChart';
import { Body, Card, Eyebrow, Muted, Screen, SimulationBanner, Title } from '../../components/ui';
import report from '../../data/backtest.json';
import { ChapterLink, LearnTerm } from '../../learn/sheet';
import { averageSheet, drawdownSheet, returnSheet, sharpeSheet, volSheet } from '../../learn/terms';
import { paperFigures } from '../../paperAccount';
import { color, mono, monoBold, sans } from '../../theme';

function pct(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${(value * 100).toFixed(1)}%`;
}

const books = [
  ['A', 'Strategy A'],
  ['B', 'Strategy B'],
  ['SPY', 'SPY'],
] as const;

export default function ResultsScreen() {
  const window = report.window;
  const spy = report.books.SPY;
  const strategyA = report.books.A;
  return (
    <Screen>
      <SimulationBanner />
      <Text style={{ ...sans, color: color.text, fontSize: 17, lineHeight: 24 }}>
        This page is Strategy A. The plan in Learn is Strategy C, a different rule.
      </Text>
      <Eyebrow>Results vs SPY</Eyebrow>
      <Title>Past-price simulation</Title>
      <Muted>
        This walk-forward is a past-price simulation. It is not the record of Alpaca paper account{' '}
        {paperFigures.accountNumber}.
      </Muted>
      <Card>
        <PracticeChart />
      </Card>
      <Muted>
        {window.evaluation_start} to {window.evaluation_end} · {window.years.toFixed(2)} years ·{' '}
        {report.cost_bps_per_side} bps per side. Public adjusted closes. Same dividend treatment on every book.
      </Muted>
      <Card>
        <Muted>Last completed month-end in this simulation · {report.latest_strategy_a.signal_date}</Muted>
        <Body style={{ marginTop: 8 }}>
          SPY closed at {report.latest_strategy_a.close.toFixed(2)}. Its{' '}
          <LearnTerm sheet={averageSheet}>200-day average</LearnTerm> was {report.latest_strategy_a.sma_200.toFixed(2)}.
          Strategy A would have held {report.latest_strategy_a.symbol}.
          That signal is not an order on the paper account.
        </Body>
      </Card>
      <Card>
        <Text style={{ ...mono, color: color.text, fontSize: 16, lineHeight: 24 }}>
          SPY buy-and-hold returned {pct(spy.total_return).replace('+', '')}. Strategy A returned{' '}
          {pct(strategyA.total_return).replace('+', '')}. The deepest decline was {pct(strategyA.max_drawdown)} for A
          and {pct(spy.max_drawdown)} for SPY.
        </Text>
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={{ flexDirection: 'row', paddingBottom: 8 }}>
            <Text style={[head, { width: 88 }]}> </Text>
            {books.map(([key, label]) => (
              <Text key={key} style={[head, { width: 92 }]}>
                {label}
              </Text>
            ))}
          </View>
          {(
            [
              ['Total', 'total_return'],
              ['CAGR', 'cagr'],
              ['Max DD', 'max_drawdown'],
              ['Vol', 'volatility'],
              ['Sharpe', 'sharpe_rf0'],
            ] as const
          ).map(([label, field]) => (
            <View key={field} style={{ flexDirection: 'row', paddingVertical: 6 }}>
              <Text style={[cell, { width: 88, color: color.cyan }]}>{columnLabel(label)}</Text>
              {books.map(([key]) => {
                const value = report.books[key][field];
                const text = field === 'sharpe_rf0' ? value.toFixed(2) : pct(value);
                const tone = field === 'max_drawdown' || value < 0 ? color.loss : color.text;
                return (
                  <Text key={key} style={[cell, { width: 92, color: tone }]}>
                    {text}
                  </Text>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <Card>
        <Muted>Year by year. 2008 starts in June. 2026 ends with the last session in the file.</Muted>
        {report.books.SPY.yearly.map((row) => {
          const a = report.books.A.yearly.find((item) => item.year === row.year)?.return ?? 0;
          const b = report.books.B.yearly.find((item) => item.year === row.year)?.return ?? 0;
          return (
            <View key={row.year} style={{ flexDirection: 'row', marginTop: 8 }}>
              <Text style={[cell, { width: 52, color: color.text }]}>{row.year}</Text>
              <Text style={[cell, { flex: 1, color: a >= 0 ? color.green : color.loss }]}>A {pct(a)}</Text>
              <Text style={[cell, { flex: 1, color: b >= 0 ? color.cyan : color.loss }]}>B {pct(b)}</Text>
              <Text style={[cell, { flex: 1, color: row.return >= 0 ? color.text : color.loss }]}>
                SPY {pct(row.return)}
              </Text>
            </View>
          );
        })}
      </Card>
      <Muted>
        At 5 bps per side, Strategy A total return was {pct(report.books_5bps.A.total_return).replace('+', '')} and
        SPY was {pct(report.books_5bps.SPY.total_return).replace('+', '')}. Past prices are a simulation, not the
        record of paper account {paperFigures.accountNumber}.
      </Muted>
      <Text style={{ ...sans, color: color.muted, fontSize: 15, lineHeight: 22 }}>
        No guess has been scored yet. The first scoring date is Dec 31, 2026. <ChapterLink n={27} label="Chapter 27" />
      </Text>
    </Screen>
  );
}

function columnLabel(label: string) {
  if (label === 'Total' || label === 'CAGR') return <LearnTerm sheet={returnSheet}>{label}</LearnTerm>;
  if (label === 'Max DD') return <LearnTerm sheet={drawdownSheet}>{label}</LearnTerm>;
  if (label === 'Vol') return <LearnTerm sheet={volSheet}>{label}</LearnTerm>;
  if (label === 'Sharpe') return <LearnTerm sheet={sharpeSheet}>{label}</LearnTerm>;
  return label;
}

const head = { ...mono, color: color.cyan, fontSize: 12 };
const cell = { ...monoBold, fontSize: 14 };
