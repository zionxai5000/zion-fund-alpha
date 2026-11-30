import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_PAD_TOP = 8;
/** Icon (28) plus a full label line, with a little air between them. */
const TAB_CONTENT = 58;
const WEB_EXTRA_BOTTOM = 12;

export function useTabBarMetrics() {
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(8, insets.bottom) + (Platform.OS === 'web' ? WEB_EXTRA_BOTTOM : 0);
  const height = TAB_PAD_TOP + TAB_CONTENT + paddingBottom;
  return { paddingTop: TAB_PAD_TOP, paddingBottom, height };
}
