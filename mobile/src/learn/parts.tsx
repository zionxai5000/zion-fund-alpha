import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { paperFigures } from '../paperAccount';
import { color, display, mono, sans, sansStrong } from '../theme';
import type { Depth } from './progress';

export type RegisterKind = 'real' | 'sim' | 'proposed' | 'madeup' | 'signal';

export function RegisterCard({
  kind,
  period,
  children,
}: {
  kind: RegisterKind;
  period?: string;
  children: ReactNode;
}) {
  const label =
    kind === 'real'
      ? `Alpaca paper · ${paperFigures.accountNumber} · no real money · checked ${paperFigures.checkedAt}`
      : kind === 'sim'
        ? `Past-price simulation · not this paper account${period ? ` · ${period}` : ''}`
        : kind === 'proposed'
          ? 'PROPOSED · not adopted · nothing placed'
          : kind === 'madeup'
            ? 'Made-up example · not this account · not market data'
            : `Nov 30, 2026 close · a signal, not an order${period ? ` · ${period}` : ''}`;
  const filled = kind === 'real' || kind === 'sim' || kind === 'signal';
  return (
    <View
      style={[
        styles.card,
        filled ? styles.filled : styles.open,
        kind === 'proposed' ? styles.proposed : null,
        kind === 'madeup' ? styles.madeup : null,
        kind === 'real' ? styles.real : null,
      ]}
    >
      {kind === 'sim' || kind === 'signal' ? (
        <View style={styles.rule}>
          <View style={[styles.ruleHalf, { backgroundColor: color.cyan }]} />
          <View style={[styles.ruleHalf, { backgroundColor: color.blue }]} />
        </View>
      ) : null}
      <View style={styles.cardBody}>
        {kind === 'sim' ? <Text style={styles.chip}>SIM</Text> : null}
        {kind === 'proposed' ? <Text style={styles.stamp}>PROPOSED · not adopted · nothing placed</Text> : null}
        <Text style={styles.label}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

export function PinnedFact({ children }: { children: string }) {
  return (
    <View style={styles.pin}>
      <Text style={styles.pinText}>{children}</Text>
    </View>
  );
}

export function DepthSwitch({
  depth,
  onChange,
}: {
  depth: Depth;
  onChange: (depth: Depth) => void;
}) {
  return (
    <View>
      <View style={styles.mode} accessibilityRole="tablist">
        <DepthButton label="New to investing" selected={depth === 'new'} onPress={() => onChange('new')} />
        <DepthButton label="I know the basics" selected={depth === 'basics'} onPress={() => onChange('basics')} />
      </View>
      <Text style={styles.hint}>Same facts either way. This only changes which layer starts open.</Text>
    </View>
  );
}

function DepthButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.modeButton, selected ? styles.modeOn : null]}
    >
      <Text style={[styles.modeText, selected ? styles.modeTextOn : null]}>{label}</Text>
    </Pressable>
  );
}

export function BrandRule() {
  return (
    <View style={styles.brand}>
      <View style={[styles.ruleHalf, { backgroundColor: color.green }]} />
      <View style={[styles.ruleHalf, { backgroundColor: color.cyan }]} />
      <View style={[styles.ruleHalf, { backgroundColor: color.blue }]} />
    </View>
  );
}

export function Cyan({ children }: { children: ReactNode }) {
  return <Text style={styles.cyan}>{children}</Text>;
}

export function useOne<T extends string>(initial: T): [T, (next: T) => void] {
  return useState(initial);
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, overflow: 'hidden', marginTop: 8 },
  filled: { backgroundColor: color.card },
  open: { backgroundColor: 'transparent' },
  real: { borderWidth: 1, borderColor: 'rgba(244, 243, 230, 0.35)' },
  proposed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.text },
  madeup: { borderWidth: 1.5, borderStyle: 'dotted', borderColor: color.text },
  rule: { flexDirection: 'row', height: 3 },
  ruleHalf: { flex: 1 },
  cardBody: { padding: 14, gap: 8 },
  chip: {
    ...mono,
    alignSelf: 'flex-start',
    color: color.cyan,
    borderColor: color.cyan,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 11,
  },
  stamp: {
    ...mono,
    alignSelf: 'flex-start',
    color: color.text,
    borderColor: color.text,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 10,
  },
  label: { ...sans, color: color.muted, fontSize: 13, lineHeight: 18 },
  pin: {
    borderColor: 'rgba(244, 243, 230, 0.45)',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  pinText: { ...sansStrong, color: color.text, fontSize: 16, lineHeight: 22 },
  mode: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(244, 243, 230, 0.35)',
    borderRadius: 999,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  modeButton: { paddingVertical: 8, paddingHorizontal: 12 },
  modeOn: { backgroundColor: '#13232B' },
  modeText: { ...sans, color: color.text, fontSize: 14 },
  modeTextOn: { color: color.cyan },
  hint: { ...sans, color: color.muted, fontSize: 13, lineHeight: 18, marginTop: 6 },
  brand: { flexDirection: 'row', height: 3, borderRadius: 2, overflow: 'hidden' },
  cyan: { ...mono, color: color.cyan, fontSize: 15 },
  display: { ...display, color: color.text },
});
