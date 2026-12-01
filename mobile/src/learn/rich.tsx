import { Text, type TextStyle } from 'react-native';

import { color, mono, sans } from '../theme';
import { findGlossary } from './glossary';
import { LearnTerm, type SheetContent } from './sheet';

const NUMBER = /^(\$?[−-]?\d[\d,]*(?:\.\d+)?%?)(-day|-month|-year)?$/;

function sheetFor(phrase: string): SheetContent | null {
  const entry = findGlossary(phrase);
  if (!entry) return null;
  return {
    title: entry.term,
    body: [entry.sentence],
    word: entry.term,
    chapter: entry.chapter ?? undefined,
  };
}

function colorWord(word: string, key: string) {
  const match = word.match(NUMBER);
  if (!match) return <Text key={key}>{word}</Text>;
  return (
    <Text key={key}>
      <Text style={{ ...mono, color: color.cyan }}>{match[1]}</Text>
      {match[2] ?? ''}
    </Text>
  );
}

export function Rich({ text, style }: { text: string; style?: TextStyle }) {
  const chunks = text.split(/(\*[^*]+\*)/g);
  return (
    <Text style={[{ ...sans, color: color.text, fontSize: 17, lineHeight: 24 }, style]}>
      {chunks.map((chunk, index) => {
        if (chunk.startsWith('*') && chunk.endsWith('*')) {
          const phrase = chunk.slice(1, -1);
          const sheet = sheetFor(phrase);
          if (!sheet) return <Text key={index}>{phrase}</Text>;
          return (
            <LearnTerm key={index} sheet={sheet}>
              {phrase}
            </LearnTerm>
          );
        }
        const words = chunk.split(/(\s+)/);
        return words.map((word, wordIndex) => colorWord(word, `${index}-${wordIndex}`));
      })}
    </Text>
  );
}
