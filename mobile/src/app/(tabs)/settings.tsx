import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Card, Eyebrow, Muted, PaperBanner, PaperConfigCard, Screen, Title } from '../../components/ui';
import { DepthSwitch } from '../../learn/parts';
import { useLearn } from '../../learn/progress';
import { LearnHomeLink, LearnTerm } from '../../learn/sheet';
import { keysSheet, killSheet, lockedSheet } from '../../learn/terms';
import { paperFigures, paperSnapshot } from '../../paperAccount';
import { useBook } from '../../state';
import { color, sans, sansStrong } from '../../theme';

export default function SettingsScreen() {
  const book = useBook();
  const learn = useLearn();
  const [push, setPush] = useState('Not requested');
  const publicKey = book.device?.publicB64 ?? '';

  async function askNotifications() {
    try {
      const current = await Notifications.getPermissionsAsync();
      if (current.status === 'granted') {
        setPush('Allowed on this device');
        return;
      }
      const next = await Notifications.requestPermissionsAsync();
      setPush(next.status === 'granted' ? 'Allowed on this device' : 'Not allowed');
    } catch {
      setPush('Unavailable in this browser. A device build can register an Expo push token.');
    }
  }

  return (
    <Screen>
      <PaperBanner />
      <Eyebrow>Settings</Eyebrow>
      <Title>The book, and the lock</Title>
      <LearnHomeLink />
      <DepthSwitch depth={learn.depth} onChange={learn.setDepth} />
      <Card>
        <Body>Alpaca paper account {paperFigures.accountNumber}</Body>
        <Muted>
          This is the connected Alpaca paper account. Status {paperFigures.status}. Figures checked{' '}
          {paperFigures.checkedAt}. Cash {paperFigures.cash}. Equity {paperFigures.equity}. Buying power{' '}
          {paperFigures.buyingPower}. Currency {paperSnapshot.currency}. Positions {paperSnapshot.positions.length}.
          Open orders {paperSnapshot.open_order_count}. Closed orders {paperSnapshot.closed_order_count}. This is paper
          money. No real money is in this account.{' '}
          <LearnTerm sheet={keysSheet}>The API keys are not stored on this phone or in this public page.</LearnTerm>
        </Muted>
      </Card>
      <Card>
        <View style={styles.lockRow}>
          <Text style={styles.lock}>Locked</Text>
          <LearnTerm sheet={lockedSheet}>Live trading is off</LearnTerm>
        </View>
        <Muted>
          <LearnTerm sheet={lockedSheet}>Live trading is locked. This build has no switch for live trading.</LearnTerm>{' '}
          <LearnTerm sheet={keysSheet}>The API keys are not stored on this phone or in this public page.</LearnTerm>
        </Muted>
      </Card>
      <PaperConfigCard />
      <Card style={book.killSwitch ? styles.killed : undefined}>
        <LearnTerm sheet={killSheet}>{book.killSwitch ? 'Kill switch is on' : 'Kill switch is off'}</LearnTerm>
        <Text style={{ ...sans, color: color.muted, fontSize: 15, lineHeight: 22 }}>
          <LearnTerm sheet={killSheet}>
            The kill switch is a local control. On means no new signature. It does not turn on live trading, and there
            is no switch that does.
          </LearnTerm>
        </Text>
        <Pressable style={styles.danger} onPress={() => book.toggleKill()}>
          <Text style={styles.dangerText}>{book.killSwitch ? 'Turn the kill switch off' : 'Turn the kill switch on'}</Text>
        </Pressable>
      </Card>
      <Card>
        <Muted>Device key</Muted>
        <Body style={{ marginTop: 6 }}>{publicKey ? `${publicKey.slice(0, 18)}…` : 'Creating a key'}</Body>
        <Muted>
          The private key stays in this browser, or in the secure store on a phone. It is a signing key for this
          device, not an Alpaca key. The runner is given only the public key, and it checks the signature before a
          ticket can be consumed.
        </Muted>
      </Card>
      <Card>
        <Muted>Notifications</Muted>
        <Body style={{ marginTop: 6 }}>{push}</Body>
        <Pressable style={styles.secondary} onPress={askNotifications}>
          <Text style={styles.secondaryText}>Allow trade alerts</Text>
        </Pressable>
        <Muted>Nothing is sent from this screen.</Muted>
      </Card>
      <Card>
        <Muted>Mode</Muted>
        <Body>Alpaca paper. Account {paperFigures.accountNumber}. Live trading is locked.</Body>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  killed: { borderColor: color.loss },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lock: {
    color: color.bg,
    backgroundColor: color.green,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  danger: {
    marginTop: 14,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: color.loss,
  },
  dangerText: { ...sansStrong, color: color.bg, fontSize: 16 },
  secondary: {
    marginTop: 12,
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryText: { ...sansStrong, color: color.text },
});
