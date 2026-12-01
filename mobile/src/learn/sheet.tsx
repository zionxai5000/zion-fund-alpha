import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { color, display, mono, sans, sansStrong } from '../theme';

export type SheetContent = {
  title: string;
  body: string[];
  word?: string;
  live?: string;
  chapter?: number;
};

type SheetApi = {
  present: (sheet: SheetContent) => void;
};

const SheetContext = createContext<SheetApi | null>(null);

export function LearnSheetProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetContent | null>(null);
  const router = useRouter();
  const present = useCallback((next: SheetContent) => setSheet(next), []);
  const close = () => setSheet(null);

  return (
    <SheetContext.Provider value={{ present }}>
      {children}
      <Modal visible={sheet != null} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <Pressable style={styles.dismiss} onPress={close} accessibilityLabel="Close the explanation" />
          {sheet ? (
            <View style={styles.sheet}>
              <ScrollView contentContainerStyle={styles.sheetBody}>
                <Text style={styles.title}>{sheet.title}</Text>
                {sheet.body.map((line) => (
                  <Text key={line} style={styles.body}>
                    {line}
                  </Text>
                ))}
                {sheet.word ? <Text style={styles.word}>This is called {sheet.word}.</Text> : null}
                {sheet.live ? <Text style={styles.live}>{sheet.live}</Text> : null}
              </ScrollView>
              <View style={styles.buttons}>
                <Pressable style={styles.button} onPress={close} accessibilityRole="button">
                  <Text style={styles.buttonText}>Close</Text>
                </Pressable>
                {sheet.chapter != null ? (
                  <Pressable
                    style={styles.button}
                    accessibilityRole="button"
                    onPress={() => {
                      const chapter = sheet.chapter;
                      close();
                      if (chapter != null) router.push(`/learn?chapter=${chapter}`);
                    }}
                  >
                    <Text style={styles.buttonText}>Open chapter {sheet.chapter}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </SheetContext.Provider>
  );
}

export function useLearnSheet(): SheetApi {
  const value = useContext(SheetContext);
  if (!value) throw new Error('Learn sheet is not ready');
  return value;
}

export function LearnTerm({ sheet, children }: { sheet: SheetContent | (() => SheetContent); children: ReactNode }) {
  const { present } = useLearnSheet();
  return (
    <Text
      onPress={() => present(typeof sheet === 'function' ? sheet() : sheet)}
      style={styles.term}
      accessibilityRole="link"
      suppressHighlighting
    >
      {children}
    </Text>
  );
}

export function ChapterLink({ n, label }: { n: number; label?: string }) {
  const router = useRouter();
  return (
    <Text onPress={() => router.push(`/learn?chapter=${n}`)} style={styles.term} accessibilityRole="link">
      {label ?? `Chapter ${n}`}
    </Text>
  );
}

export function LearnHomeLink({ quiet = false }: { quiet?: boolean }) {
  const router = useRouter();
  return (
    <Text
      onPress={() => router.push('/learn')}
      style={quiet ? styles.quiet : styles.row}
      accessibilityRole="link"
    >
      Learn how this works
    </Text>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 10, 0.72)',
    justifyContent: 'flex-end',
  },
  dismiss: { flex: 1 },
  sheet: {
    backgroundColor: color.card,
    borderTopWidth: 1,
    borderTopColor: 'rgba(244, 243, 230, 0.35)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '78%',
    paddingBottom: 18,
  },
  sheetBody: { paddingHorizontal: 18, paddingTop: 18, gap: 10 },
  title: { ...display, color: color.text, fontSize: 22, lineHeight: 28 },
  body: { ...sans, color: color.text, fontSize: 16, lineHeight: 23 },
  word: { ...sans, color: color.text, fontSize: 16, lineHeight: 23, fontStyle: 'italic' },
  live: { ...mono, color: color.cyan, fontSize: 14, lineHeight: 20 },
  buttons: { flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 12 },
  button: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(244, 243, 230, 0.35)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonText: { ...sansStrong, color: color.text, fontSize: 15 },
  term: {
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: color.cyan,
  },
  quiet: {
    ...sans,
    color: color.muted,
    fontSize: 15,
    lineHeight: 22,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: color.cyan,
  },
  row: {
    ...sansStrong,
    color: color.text,
    fontSize: 17,
    lineHeight: 24,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: color.cyan,
  },
});
