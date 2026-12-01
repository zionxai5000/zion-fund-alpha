import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LAST_UPDATED } from '../buildInfo';
import { paperFigures, paperSnapshot } from '../paperAccount';
import { color, display, mono, sans } from '../theme';
import { chapterByNumber, chapters, type Chapter } from './chapters';
import facts from './facts.json';
import { searchGlossary } from './glossary';
import { KnowCheck } from './interact';
import { BrandRule, DepthSwitch, PinnedFact, RegisterCard } from './parts';
import { useLearn } from './progress';
import { Rich } from './rich';
import { LearnTerm } from './sheet';
import { ChapterTry } from './try';

export function LearnRoute({
  chapter,
  glossary,
  ideasBlocked,
}: {
  chapter?: string;
  glossary?: string;
  ideasBlocked: boolean;
}) {
  const learn = useLearn();
  if (!learn.ready) {
    return (
      <Shell>
        <Text style={styles.title}>Opening Learn</Text>
      </Shell>
    );
  }
  if (glossary === '1') return <GlossaryScreen />;
  const n = Number(chapter);
  if (n >= 1 && n <= 34) return <ChapterScreen n={n} ideasBlocked={ideasBlocked} />;
  return <LearnHome />;
}

function LearnHome() {
  const learn = useLearn();
  const router = useRouter();
  return (
    <Shell>
      <BrandRule />
      <Text style={styles.kicker}>Learn</Text>
      <Text style={styles.count}>
        {learn.readCount} of 34 read
      </Text>
      {!learn.welcomeSeen ? (
        <View style={styles.welcome}>
          <Text style={styles.title}>How to use</Text>
          <Rich text="This is a practice account. It uses pretend money so you can learn how investing works before any real dollar is at stake." />
          <DepthSwitch depth={learn.depth} onChange={learn.setDepth} />
          <Pressable onPress={learn.dismissWelcome} accessibilityRole="button">
            <Text style={styles.quiet}>Skip, it stays in Settings</Text>
          </Pressable>
        </View>
      ) : (
        <DepthSwitch depth={learn.depth} onChange={learn.setDepth} />
      )}
      {learn.readCount === 0 ? (
        <Text style={styles.body}>Start with chapter 2, or tap any underlined number in the app.</Text>
      ) : null}
      <Text style={styles.part}>Part one</Text>
      {chapters
        .filter((chapter) => chapter.part === 1)
        .map((chapter) => (
          <ChapterRow key={chapter.n} chapter={chapter} />
        ))}
      <Text style={styles.part}>Part two</Text>
      {learn.canSkipPartOne ? (
        <Pressable
          onPress={() => {
            learn.skipPartOne();
            router.push('/learn?chapter=20');
          }}
          accessibilityRole="button"
        >
          <Text style={styles.quiet}>Skip to Part two</Text>
        </Pressable>
      ) : (
        <Text style={styles.note}>
          Skip to Part two appears after chapters 2, 16, 17, 18, and 28 have been opened.
        </Text>
      )}
      {chapters
        .filter((chapter) => chapter.part === 2)
        .map((chapter) => (
          <ChapterRow key={chapter.n} chapter={chapter} />
        ))}
      <Pressable onPress={() => router.push('/learn?view=glossary')} accessibilityRole="button">
        <Text style={styles.quiet}>Glossary</Text>
      </Pressable>
      <Pressable onPress={learn.resetRead} accessibilityRole="button">
        <Text style={styles.quiet}>Reset what I've read</Text>
      </Pressable>
    </Shell>
  );
}

function ChapterRow({ chapter }: { chapter: Chapter }) {
  const router = useRouter();
  const learn = useLearn();
  const known = learn.known.includes(chapter.n);
  return (
    <Pressable onPress={() => router.push(`/learn?chapter=${chapter.n}`)} accessibilityRole="button" style={styles.row}>
      <Text style={styles.rowIndex}>{chapter.n}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{chapter.title}</Text>
        {known ? <Text style={styles.note}>Known</Text> : null}
      </View>
    </Pressable>
  );
}

function ChapterScreen({ n, ideasBlocked }: { n: number; ideasBlocked: boolean }) {
  const chapter = chapterByNumber(n);
  const learn = useLearn();
  const router = useRouter();
  const [detail, setDetail] = useState(false);
  const [again, setAgain] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  useEffect(() => {
    setDetail(false);
    setAgain(false);
    setFocus(null);
    if (!chapter) return;
    learn.markRead(chapter.n);
    if (chapter.pinned) learn.markPinned(chapter.n);
  }, [n]);
  if (!chapter) return null;
  const known = learn.known.includes(chapter.n);
  const folded = known && !again && chapter.n !== 1 && chapter.n !== 20;
  const showDetail = learn.depth === 'basics' || detail;
  return (
    <Shell>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/learn'))} accessibilityRole="button">
        <Text style={styles.quiet}>Back</Text>
      </Pressable>
      <Text style={styles.count}>
        {learn.readCount} of 34 read
      </Text>
      <Text style={styles.kicker}>
        Chapter {chapter.n}
      </Text>
      <Text style={styles.title}>{chapter.title}</Text>
      <DepthSwitch depth={learn.depth} onChange={learn.setDepth} />
      {chapter.pinned ? <PinnedFact>{pinnedLine(chapter.pinned, ideasBlocked)}</PinnedFact> : null}
      {chapter.questions ? (
        <KnowCheck
          key={chapter.n}
          questions={chapter.questions}
          known={known}
          onKnown={() => {
            learn.markKnown(chapter.n);
            setAgain(false);
          }}
          onMiss={() => setFocus(0)}
        />
      ) : null}
      {folded ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.note}>Known</Text>
          <Rich text={chapter.summary} />
          <Pressable onPress={() => setAgain(true)} accessibilityRole="button">
            <Text style={styles.quiet}>Open again</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {chapter.plain.map((paragraph, index) => (
            <View key={paragraph} style={focus === index ? styles.focus : undefined}>
              <Rich text={paragraph} />
            </View>
          ))}
          <ChapterTry n={chapter.n} ideasBlocked={ideasBlocked} />
          {showDetail ? <FullLayer chapter={chapter} /> : (
            <Pressable onPress={() => setDetail(true)} accessibilityRole="button">
              <Text style={styles.quiet}>Show the detail</Text>
            </Pressable>
          )}
        </View>
      )}
      <Pressable onPress={() => router.push(`/learn?chapter=${chapter.n === 34 ? 1 : chapter.n + 1}`)} accessibilityRole="button">
        <Text style={styles.quiet}>{chapter.n === 34 ? 'Back to the start of Learn' : `Chapter ${chapter.n + 1}`}</Text>
      </Pressable>
    </Shell>
  );
}

function FullLayer({ chapter }: { chapter: Chapter }) {
  return (
    <View style={{ gap: 10 }}>
      {chapter.full.map((paragraph) => (
        <Rich key={paragraph} text={paragraph} />
      ))}
      {chapter.n === 24 ? (
        <RegisterCard kind="proposed">
          <Text style={styles.body}>
            If Design 2 were adopted: SPY {facts.nov30.ifDesign2Spy}, SGOV {facts.nov30.ifDesign2Sgov} inside the C sleeve.
            Those are book dollars of the proposal, not an order.
          </Text>
          <Text style={styles.body}>
            If Design 2 were adopted, {facts.nov30.accountSgovShare} of the whole account would have been in SGOV on Nov 30,
            2026.
          </Text>
        </RegisterCard>
      ) : null}
      {chapter.blanks?.map((line) => (
        <Text key={line} style={styles.note}>
          Left blank, not guessed: {line}
        </Text>
      ))}
      <Text style={styles.note}>Sources: {chapter.sources.join(' · ')}</Text>
    </View>
  );
}

function pinnedLine(id: NonNullable<Chapter['pinned']>, ideasBlocked: boolean): string {
  if (id === 'paper') return `Paper only. ${paperFigures.equity} of pretend money. Nothing has been placed.`;
  if (id === 'proposed') return 'Design 2 is proposed, not adopted. Nothing is placed.';
  if (id === 'margin') {
    return `Off. Margin multiplier ${paperSnapshot.configurations.max_margin_multiplier}. ${paperSnapshot.configurations.no_shorting ? 'No shorting.' : 'Shorting is on.'}`;
  }
  if (id === 'options') return `Options level ${paperSnapshot.configurations.max_options_trading_level}.`;
  if (id === 'crypto') return 'Rules armed says no crypto.';
  if (id === 'venues') return '0 accounts opened. 0 wallets.';
  if (id === 'signal') return 'A signal is not an order. Nothing was placed.';
  if (id === 'hard') return "Each hard stop needs the account owner\'s explicit yes in chat. No app button changes one.";
  if (ideasBlocked) return 'Ideas is the source of truth.';
  return 'Nothing to approve.';
}

function GlossaryScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const rows = searchGlossary(query);
  return (
    <Shell>
      <Pressable onPress={() => router.push('/learn')} accessibilityRole="button">
        <Text style={styles.quiet}>Back</Text>
      </Pressable>
      <Text style={styles.title}>Glossary</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search, for example borrowing"
        placeholderTextColor={color.muted}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {rows.map((entry) => (
        <View key={entry.id} style={{ gap: 4 }}>
          <LearnTerm
            sheet={{
              title: entry.term,
              body: [entry.sentence],
              word: entry.term,
              chapter: entry.chapter ?? undefined,
            }}
          >
            {entry.term}
          </LearnTerm>
          <Text style={styles.note}>{entry.sentence}</Text>
          {entry.chapter ? <Text style={styles.note}>Learn it in chapter {entry.chapter}</Text> : null}
        </View>
      ))}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + 18,
        paddingBottom: Math.max(28, insets.bottom + 20),
        paddingHorizontal: 20,
        gap: 12,
      }}
    >
      {children}
      <Text style={styles.updated}>Last updated {LAST_UPDATED}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  kicker: { ...mono, color: color.cyan, fontSize: 12, letterSpacing: 1.4 },
  count: { ...sans, color: color.muted, fontSize: 14 },
  title: { ...display, color: color.text, fontSize: 30, lineHeight: 36 },
  part: { ...display, color: color.text, fontSize: 22, lineHeight: 28, marginTop: 8 },
  body: { ...sans, color: color.text, fontSize: 16, lineHeight: 23 },
  note: { ...sans, color: color.muted, fontSize: 14, lineHeight: 20 },
  quiet: {
    ...sans,
    color: color.muted,
    fontSize: 15,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: color.cyan,
  },
  welcome: { gap: 10, borderColor: 'rgba(244, 243, 230, 0.35)', borderWidth: 1, borderRadius: 16, padding: 14 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 6 },
  rowIndex: { ...mono, color: color.cyan, width: 28, fontSize: 14 },
  rowTitle: { ...sans, color: color.text, fontSize: 17, lineHeight: 22 },
  focus: { borderLeftWidth: 2, borderLeftColor: color.cyan, paddingLeft: 8 },
  input: {
    ...sans,
    color: color.text,
    borderColor: 'rgba(244, 243, 230, 0.35)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  updated: { ...mono, color: color.muted, fontSize: 13, lineHeight: 18 },
});
