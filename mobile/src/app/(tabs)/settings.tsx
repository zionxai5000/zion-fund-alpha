import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Card, Eyebrow, Muted, PracticeBanner, Screen, Title } from '../../components/ui';
import { useBook } from '../../state';
import { color, sansStrong } from '../../theme';

export default function SettingsScreen() {
  const book = useBook();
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
      <PracticeBanner />
      <Eyebrow>Settings</Eyebrow>
      <Title>The book, and the lock</Title>
      <Card>
        <Body>Practice mode</Body>
        <Muted>
          Positions, fills, ideas, and the curve are practice data from public closes. No Alpaca account is connected,
          and this phone has no broker key.
        </Muted>
      </Card>
      <Card style={book.killSwitch ? styles.killed : undefined}>
        <Body>{book.killSwitch ? 'Kill switch is on' : 'Kill switch is off'}</Body>
        <Muted>
          On means no new signature and no mock fill. The runner treats the same flag as a halt. It does not turn on
          live trading.
        </Muted>
        <Pressable style={styles.danger} onPress={() => book.toggleKill()}>
          <Text style={styles.dangerText}>{book.killSwitch ? 'Turn the kill switch off' : 'Turn the kill switch on'}</Text>
        </Pressable>
      </Card>
      <Card>
        <View style={styles.lockRow}>
          <Text style={styles.lock}>Locked</Text>
          <Body>Live trading is off</Body>
        </View>
        <Muted>
          This build has no switch for live trading. The paper endpoint is the only broker path, and it stays closed
          until Alpaca paper keys are added on the runner. They are not stored on this phone.
        </Muted>
      </Card>
      <Card>
        <Muted>Device key</Muted>
        <Body style={{ marginTop: 6 }}>{publicKey ? `${publicKey.slice(0, 18)}…` : 'Creating a key'}</Body>
        <Muted>
          The private key stays in this browser, or in the secure store on a phone. The runner is given only the
          public key, and it checks the signature before a ticket can be consumed.
        </Muted>
      </Card>
      <Card>
        <Muted>Notifications</Muted>
        <Body style={{ marginTop: 6 }}>{push}</Body>
        <Pressable style={styles.secondary} onPress={askNotifications}>
          <Text style={styles.secondaryText}>Allow trade alerts</Text>
        </Pressable>
        <Muted>The runner sends “a trade is waiting” through Expo push once a token is registered. Nothing is sent from this screen.</Muted>
      </Card>
      <Card>
        <Muted>Mode</Muted>
        <Body>Mock. Paper keys are not configured.</Body>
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
