import { Tabs } from 'expo-router';

import { useTabBarMetrics } from '../../tabBar';
import { color } from '../../theme';

export default function TabLayout() {
  const bar = useTabBarMetrics();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: color.bg,
          borderTopColor: 'rgba(205, 239, 74, 0.35)',
          flexShrink: 0,
          overflow: 'visible',
          height: bar.height,
          paddingTop: bar.paddingTop,
          paddingBottom: bar.paddingBottom,
        },
        tabBarActiveTintColor: color.green,
        tabBarInactiveTintColor: color.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          lineHeight: 16,
          fontFamily: 'SourceSans3_600SemiBold',
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="ideas" options={{ title: 'Ideas' }} />
      <Tabs.Screen name="positions" options={{ title: 'Positions' }} />
      <Tabs.Screen name="results" options={{ title: 'Results' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
