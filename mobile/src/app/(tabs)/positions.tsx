import { Body, Card, Eyebrow, Muted, PaperBanner, PaperMoneyCard, Screen, Title } from '../../components/ui';
import { paperFigures, paperSnapshot } from '../../paperAccount';
import { color, mono } from '../../theme';
import { Text } from 'react-native';

export default function PositionsScreen() {
  const none = paperSnapshot.positions.length === 0;
  return (
    <Screen>
      <PaperBanner />
      <Eyebrow>Positions</Eyebrow>
      <Title>{none ? 'No positions' : `${paperSnapshot.positions.length} positions`}</Title>
      <Muted>
        {none
          ? `Alpaca paper account ${paperFigures.accountNumber} is cash. No real money is in this account. Figures checked ${paperFigures.checkedAt}.`
          : `Positions on Alpaca paper account ${paperFigures.accountNumber} as checked ${paperFigures.checkedAt}. No real money is in this account.`}
      </Muted>
      {none ? (
        <Card>
          <Body>No shares are held</Body>
          <Muted>The paper book has no open position. Cash is the whole account.</Muted>
        </Card>
      ) : null}
      <PaperMoneyCard />
      <Card>
        <Body>No fills</Body>
        <Text style={{ ...mono, color: color.text, fontSize: 16, marginTop: 8 }}>
          Open orders {paperSnapshot.open_order_count}
        </Text>
        <Text style={{ ...mono, color: color.text, fontSize: 16, marginTop: 4 }}>
          Closed orders {paperSnapshot.closed_order_count}
        </Text>
        <Muted>Nothing has filled on this paper account in the snapshot.</Muted>
      </Card>
    </Screen>
  );
}
