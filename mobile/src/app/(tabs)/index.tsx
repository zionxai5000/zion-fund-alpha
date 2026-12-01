import { Image, Text, View } from 'react-native';

import { Body, Card, Eyebrow, Muted, PaperBanner, PaperConfigCard, PaperMoneyCard, Screen, Title } from '../../components/ui';
import { paperFigures, paperSnapshot } from '../../paperAccount';
import { useBook } from '../../state';
import { color, mono, sans } from '../../theme';

function Logo() {
  return (
    <Image
      source={require('../../../assets/brand/logo-neon.png')}
      style={{ width: 132, height: 132, marginLeft: -8 }}
      resizeMode="contain"
      accessibilityLabel="Zion Fund Alpha"
    />
  );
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
        <Muted>Loading the Alpaca paper snapshot.</Muted>
      </Screen>
    );
  }
  const headline = book.killSwitch ? 'Kill switch is on' : 'Paper book is quiet';
  return (
    <Screen>
      <PaperBanner />
      <Logo />
      <Eyebrow>Alex · Alpaca paper</Eyebrow>
      <Title>{headline}</Title>
      <Muted>
        Account {paperFigures.accountNumber} is {paperFigures.status}. No positions and no orders. No real money is in
        this account.
      </Muted>
      {book.notice ? (
        <Card>
          <Body>{book.notice}</Body>
        </Card>
      ) : null}
      <PaperMoneyCard />
      <Card>
        <Muted>Positions and orders</Muted>
        <Text style={{ ...mono, color: color.text, fontSize: 16, marginTop: 8 }}>
          Positions {paperSnapshot.positions.length}
        </Text>
        <Text style={{ ...mono, color: color.text, fontSize: 16, marginTop: 4 }}>
          Open orders {paperSnapshot.open_order_count}
        </Text>
        <Text style={{ ...mono, color: color.text, fontSize: 16, marginTop: 4 }}>
          Closed orders {paperSnapshot.closed_order_count}
        </Text>
        <Muted>Checked {paperFigures.checkedAt}. Currency {paperSnapshot.currency}.</Muted>
      </Card>
      <PaperConfigCard />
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
