import { Cinzel_600SemiBold } from '@expo-google-fonts/cinzel';
import { JetBrainsMono_600SemiBold, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { SourceSans3_400Regular, SourceSans3_600SemiBold } from '@expo-google-fonts/source-sans-3';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { View } from 'react-native';

import { LearnProvider } from '../learn/progress';
import { LearnSheetProvider } from '../learn/sheet';
import { BookProvider } from '../state';
import { color } from '../theme';
import { useVisualViewportHeight } from '../viewport';

export default function RootLayout() {
  const viewportHeight = useVisualViewportHeight();
  const [fontsReady] = useFonts({
    Cinzel_600SemiBold,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
    SourceSans3_400Regular,
    SourceSans3_600SemiBold,
  });
  const shellHeight = viewportHeight ?? undefined;
  if (!fontsReady) {
    return <View style={{ flex: 1, height: shellHeight, backgroundColor: color.bg }} />;
  }
  return (
    <BookProvider>
      <LearnProvider>
      <LearnSheetProvider>
      <StatusBar style="light" />
      <View
        style={{
          flex: 1,
          height: shellHeight,
          maxHeight: shellHeight,
          width: '100%',
          backgroundColor: color.bg,
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, width: '100%', maxWidth: 520, height: shellHeight, backgroundColor: color.bg }}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
        </View>
      </View>
    </LearnSheetProvider>
      </LearnProvider>
    </BookProvider>
  );
}
