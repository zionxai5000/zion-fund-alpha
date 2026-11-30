import { ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LAST_UPDATED } from '../buildInfo';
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
      <Text style={styles.updated}>Last updated {LAST_UPDATED}</Text>
    </ScrollView>
  );
}

export function PracticeBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>Practice data · no broker account</Text>
    </View>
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
  updated: { ...mono, color: color.muted, fontSize: 13, lineHeight: 18 },
});
