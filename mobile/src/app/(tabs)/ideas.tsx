import { Body, Card, Eyebrow, Muted, PaperBanner, Screen, Title } from '../../components/ui';
import { paperFigures, paperSnapshot } from '../../paperAccount';
import { useBook } from '../../state';

export default function IdeasScreen() {
  const book = useBook();
  const open = paperSnapshot.orders.length;
  return (
    <Screen>
      <PaperBanner />
      <Eyebrow>Trade ideas</Eyebrow>
      <Title>{open === 0 ? 'No orders waiting' : `${open} open orders`}</Title>
      <Muted>
        {open === 0
          ? `Alpaca paper account ${paperFigures.accountNumber} had no orders when it was checked ${paperFigures.checkedAt}. Nothing is waiting to sign. This page does not place an order.`
          : `Orders on Alpaca paper account ${paperFigures.accountNumber} as checked ${paperFigures.checkedAt}. This page does not place an order.`}
      </Muted>
      {book.notice ? (
        <Card>
          <Body>{book.notice}</Body>
        </Card>
      ) : null}
      {open === 0 ? (
        <Card>
          <Body>No open orders</Body>
          <Muted>
            Open orders {paperSnapshot.open_order_count}. Closed orders {paperSnapshot.closed_order_count}. There is
            no ticket to approve or reject.
          </Muted>
        </Card>
      ) : (
        <Card>
          <Body>Open orders {paperSnapshot.open_order_count}</Body>
          <Muted>Closed orders {paperSnapshot.closed_order_count}. This page does not place an order.</Muted>
        </Card>
      )}
      {book.killSwitch ? (
        <Card>
          <Body>Kill switch is on</Body>
          <Muted>This is a local control. Live trading stays locked.</Muted>
        </Card>
      ) : null}
    </Screen>
  );
}
