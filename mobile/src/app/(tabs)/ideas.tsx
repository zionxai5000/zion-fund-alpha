import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Card, Eyebrow, Muted, PracticeBanner, Screen, Title } from '../../components/ui';
import { practiceIdeas } from '../../practice';
import { useBook } from '../../state';
import { color, mono, monoBold, sansStrong } from '../../theme';

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function IdeasScreen() {
  const book = useBook();
  const approveLabel = book.biometric ? 'Approve with Face ID' : 'Sign with device key';
  const pending = practiceIdeas.filter((idea) => {
    const live = book.tickets.find((ticket) => ticket.id === idea.id);
    return (live?.status ?? idea.status) === 'pending';
  });
  return (
    <Screen>
      <PracticeBanner />
      <Eyebrow>Trade ideas</Eyebrow>
      <Title>{`${pending.length} practice tickets`}</Title>
      <Muted>Signing stays on this device. Neither ticket can reach a broker.</Muted>
      {practiceIdeas.map((idea) => {
        const live = book.tickets.find((ticket) => ticket.id === idea.id);
        const status = live?.status ?? idea.status;
        return (
          <Card key={idea.id}>
            <View style={styles.row}>
              <Text style={styles.badge}>{status}</Text>
              <Muted>Strategy A · practice</Muted>
            </View>
            <Text style={{ ...monoBold, color: color.text, fontSize: 22, marginTop: 12 }}>
              {idea.side === 'buy' ? 'Buy' : 'Sell'} {idea.qty.toLocaleString('en-US')} {idea.symbol}
            </Text>
            <Text style={{ ...mono, color: color.cyan, fontSize: 16, marginTop: 4 }}>
              Limit ${idea.limit.toFixed(2)} · public close, not a live quote
            </Text>
            <Body style={{ marginTop: 8 }}>{idea.rationale}</Body>
            <Muted>Expires {when(idea.expiresAt)}.</Muted>
            {status === 'pending' ? (
              <View style={styles.actions}>
                <Pressable
                  style={[styles.primary, book.killSwitch && styles.disabled]}
                  disabled={book.killSwitch}
                  onPress={() => book.approve(idea.id)}
                >
                  <Text style={styles.primaryText}>{approveLabel}</Text>
                </Pressable>
                <Pressable style={styles.secondary} onPress={() => book.reject(idea.id)}>
                  <Text style={styles.secondaryText}>Reject</Text>
                </Pressable>
              </View>
            ) : null}
          </Card>
        );
      })}
      {book.notice ? (
        <Card>
          <Body>{book.notice}</Body>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    color: color.bg,
    backgroundColor: color.green,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  actions: { gap: 10, marginTop: 16 },
  primary: {
    backgroundColor: color.green,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryText: { ...sansStrong, color: color.bg, fontSize: 16 },
  secondary: {
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryText: { ...sansStrong, color: color.text, fontSize: 16 },
  disabled: { opacity: 0.4 },
  sig: { color: color.muted, fontSize: 13, marginTop: 12 },
});
