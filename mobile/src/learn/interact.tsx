import { useRouter } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { color, mono, sans, sansStrong } from '../theme';
import facts from './facts.json';
import { moneyNoCents } from './math';
import { RegisterCard, type RegisterKind } from './parts';
import type { Question } from './chapters';

export type Pill = {
  id: string;
  label: string;
  register: RegisterKind;
  period?: string;
  body: ReactNode;
  disabled?: boolean;
};

export function ScenarioPills({ label, pills }: { label: string; pills: Pill[] }) {
  const first = pills.find((pill) => !pill.disabled) ?? pills[0];
  const [id, setId] = useState(first.id);
  const current = pills.find((pill) => pill.id === id) ?? first;
  return (
    <RegisterCard kind={current.register} period={current.period}>
      <Text style={styles.kicker}>{label}</Text>
      <View style={styles.pills}>
        {pills.map((pill) => {
          const selected = pill.id === id;
          return (
            <Pressable
              key={pill.id}
              disabled={pill.disabled}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: pill.disabled }}
              onPress={() => setId(pill.id)}
              style={[styles.pill, selected ? styles.pillOn : null, pill.disabled ? styles.pillOff : null]}
            >
              <Text style={[styles.pillText, selected ? styles.pillTextOn : null, pill.disabled ? styles.pillTextOff : null]}>
                {pill.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {current.body}
    </RegisterCard>
  );
}

export function TeachSlider({
  label,
  min,
  max,
  step,
  formula,
  result,
  ticks,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  formula: string;
  result: (value: number) => string;
  ticks?: { label: string; value: number }[];
}) {
  const [value, setValue] = useState(min);
  const width = useRef(1);
  const setFromX = (x: number) => {
    const ratio = Math.min(1, Math.max(0, x / width.current));
    const raw = min + ratio * (max - min);
    const steps = Math.round((raw - min) / step);
    const next = Math.min(max, Math.max(min, min + steps * step));
    setValue(Number(next.toFixed(4)));
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => setFromX(event.nativeEvent.locationX),
        onPanResponderMove: (event) => setFromX(event.nativeEvent.locationX),
      }),
    [min, max, step],
  );
  const ratio = max === min ? 0 : (value - min) / (max - min);
  return (
    <RegisterCard kind="madeup">
      <Text style={styles.kicker}>{label}</Text>
      <Text style={styles.cyan}>{result(value)}</Text>
      <View
        style={styles.track}
        onLayout={(event) => {
          width.current = event.nativeEvent.layout.width || 1;
        }}
        {...pan.panHandlers}
      >
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
        <View style={[styles.knob, { left: `${ratio * 100}%` }]} />
      </View>
      <Text style={styles.formula}>{formula}</Text>
      <Text style={styles.note}>Made-up. Not a forecast.</Text>
      {ticks ? (
        <View style={styles.pills}>
          {ticks.map((tick) => (
            <Pressable key={tick.label} style={styles.pill} onPress={() => setValue(tick.value)} accessibilityRole="button">
              <Text style={styles.pillText}>{tick.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </RegisterCard>
  );
}

type MixPeriod = 'from2007' | 'from2005' | 'walk';

function parseSigned(text: string): number | null {
  if (!text) return null;
  const match = text.match(/[−-]?\d+(?:\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0].replace('−', '-'));
  return Number.isFinite(value) ? value : null;
}

export function MixRows() {
  const rows = facts.mixes;
  const [selected, setSelected] = useState(rows[3].id);
  const [period, setPeriod] = useState<MixPeriod>('from2007');
  const row = rows.find((item) => item.id === selected) ?? rows[0];
  const figures = period === 'walk' ? row.walk : row[period];
  const periodLabel =
    period === 'from2007'
      ? 'In-sample backtest · 2007-01-02 to 2026-11-27'
      : period === 'from2005'
        ? 'In-sample backtest · 2005-12-01 to 2026-11-27'
        : 'Walk-forward · 2017-01-02 to 2026-11-27';
  const drop = figures ? parseSigned(figures.dd) : null;
  return (
    <RegisterCard kind="proposed">
      <Text style={styles.mixTitle}>See what tested mixes did in the past</Text>
      <Text style={styles.note}>A backtest viewer. It does not move the account.</Text>
      <View style={styles.pills}>
        {(
          [
            ['from2007', 'From 2007'],
            ['from2005', 'From 2005'],
            ['walk', 'Walk-forward 2017–2026'],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            onPress={() => setPeriod(id)}
            style={[styles.pill, period === id ? styles.pillOn : null]}
            accessibilityRole="button"
            accessibilityState={{ selected: period === id }}
          >
            <Text style={[styles.pillText, period === id ? styles.pillTextOn : null]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {rows.map((item) => {
        const on = item.id === selected;
        const preview = period === 'walk' ? item.walk : item[period];
        return (
          <Pressable
            key={item.id}
            onPress={() => setSelected(item.id)}
            style={[styles.mixRow, on ? styles.mixRowOn : null]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={styles.mixName}>{item.name}</Text>
            <Text style={styles.cyanSmall}>
              {preview ? `${preview.cagr} · ${preview.dd}` : 'not run'}
            </Text>
          </Pressable>
        );
      })}
      <Text style={styles.simLabel}>{periodLabel}</Text>
      {row.tag ? <Text style={styles.note}>{row.tag}</Text> : null}
      {figures ? (
        <View style={{ gap: 8 }}>
          <Bar row={row} />
          <Text style={styles.pair}>
            <Text style={styles.cyan}>{figures.cagr} a year</Text>
            <Text style={styles.note}> · worst drop </Text>
            <Text style={styles.loss}>{figures.dd}</Text>
          </Text>
          <Text style={styles.note}>{figures.bound ? `Formula bound ${figures.bound}` : 'Formula bound: not in this source'}</Text>
          <Text style={styles.note}>
            {figures.y2008 && figures.y2022
              ? `2008 ${figures.y2008} · 2022 ${figures.y2022}`
              : '2008 and 2022: not in this source'}
          </Text>
          <DropMeter drop={drop} />
          <Text style={styles.note}>Dollars of a $100,000 account, for illustration: {illustration(row)}</Text>
          <Text style={styles.note}>Source {figures.source}</Text>
        </View>
      ) : (
        <Text style={styles.note}>not run</Text>
      )}
      <Text style={styles.bottom}>Adopted: nothing yet. Changing the split needs the account owner's explicit yes in chat.</Text>
    </RegisterCard>
  );
}

function illustration(row: (typeof facts.mixes)[number]): string {
  if ('spy' in row && row.spy) return `SPY ${moneyNoCents(100000)}`;
  const parts = [
    ['floor', row.floor],
    ['Strategy C', row.c],
    ['EW4', row.ew4],
    ['explore', row.explore],
  ] as const;
  return parts
    .filter(([, share]) => share > 0)
    .map(([name, share]) => `${name} ${moneyNoCents(share * 1000)}`)
    .join(', ');
}

function Bar({ row }: { row: (typeof facts.mixes)[number] }) {
  if ('spy' in row && row.spy) {
    return (
      <View style={styles.bar}>
        <View style={{ flex: 1, backgroundColor: color.blue }} />
      </View>
    );
  }
  const parts = [
    [row.floor, color.muted],
    [row.c, color.cyan],
    [row.ew4, color.blue],
    [row.explore, color.text],
  ] as const;
  return (
    <View style={styles.bar}>
      {parts.map(([share, tone], index) =>
        share > 0 ? <View key={index} style={{ flex: share, backgroundColor: tone }} /> : null,
      )}
    </View>
  );
}

function DropMeter({ drop }: { drop: number | null }) {
  const scale = 60;
  const width = drop == null ? 0 : Math.min(100, (Math.abs(Math.min(drop, 0)) / scale) * 100);
  const halt = (10 / scale) * 100;
  return (
    <View>
      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${width}%` }]} />
        <View style={[styles.halt, { left: `${halt}%` }]} />
      </View>
      <Text style={styles.note}>The account owner's halt line is at −10%.</Text>
    </View>
  );
}

export function KnowCheck({
  questions,
  known,
  onKnown,
  onMiss,
}: {
  questions: [Question, Question];
  known: boolean;
  onKnown: () => void;
  onMiss: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<[number | null, number | null]>([null, null]);
  const choose = (index: 0 | 1, choice: number) => {
    const next: [number | null, number | null] = [picks[0], picks[1]];
    next[index] = choice;
    setPicks(next);
    if (next[0] == null || next[1] == null) return;
    const right = next[0] === questions[0].correct && next[1] === questions[1].correct;
    if (right) onKnown();
    else onMiss();
  };
  const done = picks[0] != null && picks[1] != null;
  const right = done && picks[0] === questions[0].correct && picks[1] === questions[1].correct;
  return (
    <View style={{ gap: 8 }}>
      {known ? null : (
        <View style={styles.pills}>
          <Pressable onPress={onKnown} accessibilityRole="button">
            <Text style={styles.quiet}>I know this</Text>
          </Pressable>
          <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button">
            <Text style={styles.quiet}>Check myself</Text>
          </Pressable>
        </View>
      )}
      {open
        ? questions.map((question, index) => (
            <View key={question.prompt} style={{ gap: 6 }}>
              <Text style={styles.body}>{question.prompt}</Text>
              {question.choices.map((choice, choiceIndex) => {
                const selected = picks[index] === choiceIndex;
                return (
                  <Pressable
                    key={choice}
                    onPress={() => choose(index as 0 | 1, choiceIndex)}
                    style={[styles.choice, selected ? styles.choiceOn : null]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={styles.body}>{choice}</Text>
                  </Pressable>
                );
              })}
              {picks[index] != null ? <Text style={styles.note}>{question.why}</Text> : null}
            </View>
          ))
        : null}
      {done && !right ? <Text style={styles.body}>That one's worth a look</Text> : null}
    </View>
  );
}

export function TabMap({ ideasBlocked }: { ideasBlocked: boolean }) {
  const router = useRouter();
  const tabs = [
    ['Today', '/', 'The paper banner, the money, the locks, the rules, and the time it was checked.'],
    ['Ideas', '/ideas', 'Where a ticket would wait. Nothing happens unless the account owner signs it.'],
    ['Positions', '/positions', 'What the account holds. Today, cash is the whole account.'],
    ['Results', '/results', 'A past-price simulation of Strategy A. The plan in Learn is a different rule.'],
    ['Settings', '/settings', 'The lock and this device. Live stays off.'],
  ] as const;
  return (
    <View style={{ gap: 8 }}>
      {tabs.map(([name, href, line]) => {
        const blocked = name === 'Ideas' && ideasBlocked;
        return (
          <Pressable
            key={name}
            disabled={blocked}
            onPress={() => router.push(href)}
            accessibilityRole="button"
            style={styles.choice}
          >
            <Text style={styles.mixName}>{name}</Text>
            <Text style={styles.note}>{blocked ? 'Ideas has something waiting. This map does not open it.' : line}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatusList({
  rows,
  filters,
}: {
  rows: { title: string; status: string; detail: string }[];
  filters: string[];
}) {
  const [filter, setFilter] = useState('All');
  const shown = filter === 'All' ? rows : rows.filter((row) => row.status === filter);
  return (
    <RegisterCard kind="proposed">
      <View style={styles.pills}>
        {filters.map((item) => (
          <Pressable
            key={item}
            onPress={() => setFilter(item)}
            style={[styles.pill, filter === item ? styles.pillOn : null]}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === item }}
          >
            <Text style={[styles.pillText, filter === item ? styles.pillTextOn : null]}>{item}</Text>
          </Pressable>
        ))}
      </View>
      {shown.map((row) => (
        <View key={row.title} style={styles.choice}>
          <Text style={styles.mixName}>{row.title}</Text>
          <Text style={styles.cyanSmall}>{row.status}</Text>
          <Text style={styles.note}>{row.detail}</Text>
        </View>
      ))}
    </RegisterCard>
  );
}

const styles = StyleSheet.create({
  kicker: { ...sansStrong, color: color.text, fontSize: 16, lineHeight: 22 },
  body: { ...sans, color: color.text, fontSize: 16, lineHeight: 22 },
  note: { ...sans, color: color.muted, fontSize: 14, lineHeight: 20 },
  quiet: {
    ...sans,
    color: color.muted,
    fontSize: 15,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: color.cyan,
  },
  cyan: { ...mono, color: color.cyan, fontSize: 18, lineHeight: 24 },
  cyanSmall: { ...mono, color: color.cyan, fontSize: 13, lineHeight: 18 },
  loss: { ...mono, color: color.loss, fontSize: 18, lineHeight: 24 },
  pair: { ...sans, color: color.text, fontSize: 16 },
  formula: { ...mono, color: color.muted, fontSize: 12, lineHeight: 18 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    borderWidth: 1,
    borderColor: 'rgba(244, 243, 230, 0.35)',
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  pillOn: { borderColor: color.cyan },
  pillOff: { opacity: 0.45 },
  pillText: { ...sans, color: color.text, fontSize: 14 },
  pillTextOn: { color: color.cyan },
  pillTextOff: { color: color.muted },
  track: {
    height: 28,
    justifyContent: 'center',
  },
  fill: { position: 'absolute', left: 0, height: 4, backgroundColor: color.cyan, borderRadius: 2 },
  knob: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    backgroundColor: color.cyan,
  },
  mixTitle: { ...sansStrong, color: color.text, fontSize: 18, lineHeight: 24 },
  mixRow: {
    borderWidth: 1,
    borderColor: 'rgba(244, 243, 230, 0.25)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 2,
  },
  mixRowOn: { borderColor: color.cyan },
  mixName: { ...sansStrong, color: color.text, fontSize: 15 },
  simLabel: { ...mono, color: color.cyan, fontSize: 12, lineHeight: 16 },
  bar: { flexDirection: 'row', height: 18, borderRadius: 6, overflow: 'hidden' },
  meter: { height: 10, backgroundColor: '#1A232A', borderRadius: 5, marginTop: 6 },
  meterFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: color.loss, borderRadius: 5 },
  halt: { position: 'absolute', top: -4, bottom: -4, width: 2, backgroundColor: color.text },
  bottom: { ...sans, color: color.text, fontSize: 15, lineHeight: 21, marginTop: 8 },
  choice: {
    borderWidth: 1,
    borderColor: 'rgba(244, 243, 230, 0.25)',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  choiceOn: { borderColor: color.cyan },
});
