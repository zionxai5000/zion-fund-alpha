import { ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LAST_UPDATED } from '../buildInfo';
import { LearnTerm } from '../learn/sheet';
import {
  buyingPowerSheet,
  cashSheet,
  checkedSheet,
  equitySheet,
  fractionalSheet,
  marginSheet,
  optionsSheet,
  paperSheet,
  portfolioSheet,
  realMoneySheet,
  shortingSheet,
  simulationSheet,
  updatedSheet,
} from '../learn/terms';
import { paperFigures, paperSnapshot } from '../paperAccount';
import { useTabBarMetrics } from '../tabBar';
import { card, color, display, mono, monoBold, sans, sansStrong } from '../theme';

export function Screen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const bar = useTabBarMetrics();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + 18,
        paddingBottom: Math.max(36, bar.paddingBottom + 16),
        paddingHorizontal: 20,
        gap: 14,
      }}
    >
      {children}
      <Text style={styles.updated}>
        Last updated <LearnTerm sheet={updatedSheet}>{LAST_UPDATED}</LearnTerm>
      </Text>
    </ScrollView>
  );
}

export function PaperBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>
        <LearnTerm sheet={paperSheet}>Alpaca paper</LearnTerm>
        {' · '}
        {paperFigures.accountNumber}
        {' · '}
        <LearnTerm sheet={realMoneySheet}>no real money</LearnTerm>
        {' · '}
        <LearnTerm sheet={checkedSheet}>checked {paperFigures.checkedAt}</LearnTerm>
      </Text>
    </View>
  );
}

export function SimulationBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>
        <LearnTerm sheet={simulationSheet}>Past-price simulation</LearnTerm>
        {' · not this paper account'}
      </Text>
    </View>
  );
}

export function PaperMoneyCard() {
  return (
    <Card>
      <Muted>
        <LearnTerm sheet={equitySheet}>Equity</LearnTerm>
        {' · Alpaca paper '}
        {paperFigures.accountNumber}
      </Muted>
      <Text style={{ ...monoBold, color: color.text, fontSize: 36, lineHeight: 44, marginTop: 4 }}>
        <LearnTerm sheet={equitySheet}>{paperFigures.equity}</LearnTerm>
      </Text>
      <Text style={{ ...mono, color: color.text, fontSize: 15, marginTop: 8 }}>
        <LearnTerm sheet={cashSheet}>Cash {paperFigures.cash}</LearnTerm>
      </Text>
      <Text style={{ ...mono, color: color.text, fontSize: 15, marginTop: 4 }}>
        <LearnTerm sheet={buyingPowerSheet}>Buying power {paperFigures.buyingPower}</LearnTerm>
      </Text>
      <Text style={{ ...mono, color: color.text, fontSize: 15, marginTop: 4 }}>
        <LearnTerm sheet={portfolioSheet}>Portfolio value {paperFigures.portfolioValue}</LearnTerm>
      </Text>
      <Muted>Figures checked {paperFigures.checkedAt}. No real money.</Muted>
    </Card>
  );
}

export function PaperConfigCard() {
  const config = paperSnapshot.configurations;
  return (
    <Card>
      <Muted>Paper configuration · {paperFigures.status}</Muted>
      <View style={{ gap: 6, marginTop: 8 }}>
        <Text style={styles.fact}>
          <LearnTerm sheet={marginSheet}>Max margin multiplier {config.max_margin_multiplier}</LearnTerm>
        </Text>
        <Text style={styles.fact}>
          <LearnTerm sheet={shortingSheet}>{config.no_shorting ? 'No shorting' : 'Shorting is on'}</LearnTerm>
        </Text>
        <Text style={styles.fact}>
          <LearnTerm sheet={optionsSheet}>Options level {config.max_options_trading_level}</LearnTerm>
        </Text>
        <Text style={styles.fact}>
          <LearnTerm sheet={fractionalSheet}>
            {config.fractional_trading ? 'Fractional trading on' : 'Fractional trading off'}
          </LearnTerm>
        </Text>
      </View>
    </Card>
  );
}

export function Eyebrow({ children }: { children: string }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Title({ children }: { children: string }) {
  const hasDigit = /\d/.test(children);
  return <Text style={hasDigit ? styles.titleData : styles.title}>{children}</Text>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[card, style]}>{children}</View>;
}

export function Body({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function NumberText({
  children,
  tone = 'text',
}: {
  children: string;
  tone?: 'text' | 'gain' | 'loss';
}) {
  const toneColor = tone === 'gain' ? color.green : tone === 'loss' ? color.loss : color.text;
  return <Text style={[styles.number, { color: toneColor }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  banner: {
    borderColor: color.lime,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: color.card,
  },
  bannerText: { ...sansStrong, color: color.cyan, fontSize: 14 },
  eyebrow: {
    ...mono,
    color: color.cyan,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  title: { ...display, color: color.text, fontSize: 32, lineHeight: 38 },
  titleData: { ...monoBold, color: color.text, fontSize: 28, lineHeight: 34 },
  body: { ...sans, color: color.text, fontSize: 17, lineHeight: 24 },
  muted: { ...sans, color: color.muted, fontSize: 15, lineHeight: 22 },
  number: { ...monoBold, fontSize: 20, lineHeight: 26 },
  fact: { ...mono, color: color.text, fontSize: 15, lineHeight: 22 },
  updated: { ...mono, color: color.muted, fontSize: 13, lineHeight: 18 },
});
