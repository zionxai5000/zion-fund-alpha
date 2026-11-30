import { Text, View } from 'react-native';

import { Body, Card, Eyebrow, Muted, NumberText, PracticeBanner, Screen, Title } from '../../components/ui';
import { practiceCash, practiceEquity, practiceFills, practiceHoldings } from '../../practice';
import { color, mono, monoBold, sansStrong } from '../../theme';

function money(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export default function PositionsScreen() {
  return (
    <Screen>
      <PracticeBanner />
      <Eyebrow>Positions</Eyebrow>
      <Title>Practice book</Title>
      <Muted>Marked at the 2026-11-27 public close. Unrealized is versus the practice fill, not a live quote.</Muted>
      {practiceHoldings.map((row) => {
        const unrealized = (row.mark - row.avgCost) * row.qty;
        return (
          <Card key={row.symbol}>
            <Text style={{ ...sansStrong, color: color.cyan, fontSize: 13, letterSpacing: 1 }}>PRACTICE</Text>
            <Body style={{ fontSize: 28, marginTop: 6 }}>{row.symbol}</Body>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
              <View>
                <Muted>Quantity</Muted>
                <NumberText>{row.qty.toLocaleString('en-US', { maximumFractionDigits: 3 })}</NumberText>
              </View>
              <View>
                <Muted>Avg cost</Muted>
                <NumberText>{money(row.avgCost)}</NumberText>
              </View>
              <View>
                <Muted>Mark</Muted>
                <NumberText>{money(row.mark)}</NumberText>
              </View>
            </View>
            <Muted>Unrealized</Muted>
            <Text style={{ ...monoBold, color: unrealized >= 0 ? color.green : color.loss, fontSize: 22 }}>
              {money(unrealized)}
            </Text>
          </Card>
        );
      })}
      <Card>
        <Muted>Practice cash</Muted>
        <NumberText>{money(practiceCash)}</NumberText>
        <Muted>Practice equity</Muted>
        <NumberText>{money(practiceEquity)}</NumberText>
      </Card>
      <Card>
        <Body>Recent practice fills</Body>
        {practiceFills.map((fill) => (
          <View key={fill.id} style={{ marginTop: 12 }}>
            <Text style={{ ...mono, color: color.text, fontSize: 16 }}>
              {fill.date} · {fill.side} {fill.qty.toLocaleString('en-US')} {fill.symbol} @ {money(fill.price)}
            </Text>
            <Muted>{fill.note}</Muted>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
