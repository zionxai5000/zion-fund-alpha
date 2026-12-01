import { useLocalSearchParams } from 'expo-router';

import { LearnRoute } from '../learn/screen';
import { paperSnapshot } from '../paperAccount';
import { useBook } from '../state';

export default function LearnPage() {
  const params = useLocalSearchParams<{ chapter?: string; view?: string }>();
  const book = useBook();
  const ideasBlocked = book.tickets.length > 0 || paperSnapshot.orders.length > 0 || paperSnapshot.open_order_count > 0;
  const chapter = Array.isArray(params.chapter) ? params.chapter[0] : params.chapter;
  const view = Array.isArray(params.view) ? params.view[0] : params.view;
  return <LearnRoute chapter={chapter} glossary={view === 'glossary' ? '1' : undefined} ideasBlocked={ideasBlocked} />;
}
