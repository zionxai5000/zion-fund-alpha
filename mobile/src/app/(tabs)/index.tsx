import { Image, Text, View } from 'react-native';

import { PracticeChart } from '../../components/PracticeChart';
import { Body, Card, Eyebrow, Muted, PracticeBanner, Screen, Title } from '../../components/ui';
import { practiceCash, practiceEquity, practiceHoldings, practiceIdeas } from '../../practice';
import { latestSignal, useBook } from '../../state';
import { color, mono, monoBold, sans } from '../../theme';

function Logo() {
  return (
    <Image
      source={require('../../../assets/brand/logo-neon.png')}
      style={{ width: 210, height: 210, marginLeft: -18 }}
      resizeMode="contain"
      accessibilityLabel="Zion Fund Alpha"
    />
  );
}

function money(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export default function TodayScreen() {
  const book = useBook();
  if (book.error) {
    return (
      <Screen>
        <Logo />
        <Title>The book did not open</Title>
        <Body>{book.error}</Body>
      </Screen>
    );
  }
  if (!book.ready) {
    return (
      <Screen>
        <Logo />
        <Title>Opening the book</Title>
        <Muted>Loading the sample ledger on this device.</Muted>
      </Screen>
    );
  }
  const waiting = book.tickets.filter((ticket) => ticket.status === 'pending').length;
  const headline = book.killSwitch
    ? 'Kill switch is on'
    : waiting > 0
      ? `${waiting} practice trades are waiting`
      : 'Practice book is quiet';
  return (
    <Screen>
      <PracticeBanner />
      <Logo />
      <Eyebrow>Alex · practice book</Eyebrow>
      <Title>{headline}</Title>
      <Muted>Two practice ideas are waiting. Nothing on this screen is a broker account.</Muted>
      {book.notice ? (
        <Card>
          <Body>{book.notice}</Body>
        </Card>
      ) : null}
      <Card>
        <Muted>Practice equity · marked 2026-11-27</Muted>
        <Text style={{ ...monoBold, color: color.text, fontSize: 48, lineHeight: 54, marginTop: 4 }}>
          {money(practiceEquity)}
        </Text>
        <Text style={{ color: color.text, marginTop: 6, ...mono, fontSize: 15 }}>
          Cash {money(practiceCash)} · {practiceHoldings.map((row) => row.symbol).join(' + ')} · {practiceIdeas.length} ideas
        </Text>
      </Card>
      <Card>
        <Muted>Practice curve vs SPY</Muted>
        <PracticeChart />
      </Card>
      <Card>
        <Muted>Last completed month-end · {latestSignal.signal_date}</Muted>
        <Body style={{ marginTop: 8 }}>
          SPY closed at {latestSignal.close.toFixed(2)}. Its 200-day average was {latestSignal.sma_200.toFixed(2)}.
          Strategy A would hold {latestSignal.symbol}.
        </Body>
      </Card>
      <Card>
        <Muted>Rules armed</Muted>
        <View style={{ gap: 6, marginTop: 8 }}>
          {[
            'New buys stop at −2% on the day or −4% on the week',
            '−10% from the peak files a flatten to T-bills and suspends the book',
            'Six orders a day, then stop',
            'A quote older than 15 minutes blocks the order',
            'Three broker rejects halt the runner',
            'No averaging down, leverage, shorts, options, or crypto',
          ].map((rule) => (
            <Text key={rule} style={{ ...sans, color: color.text, fontSize: 16, lineHeight: 22 }}>
              {rule}
            </Text>
          ))}
        </View>
      </Card>
      {book.audit.length > 0 ? (
        <Card>
          <Muted>Recent</Muted>
          {book.audit.slice(0, 4).map((line) => (
            <Text key={line.at + line.action} style={{ color: color.muted, marginTop: 8, fontSize: 13 }}>
              {line.action}
            </Text>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
