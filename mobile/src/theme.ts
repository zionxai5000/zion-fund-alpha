import type { TextStyle, ViewStyle } from 'react-native';

/**
 * House of Zion neon on void black.
 * Body and numbers use only colors that clear 7:1 on #04070A.
 * Electric blue #2E8CFF is 6.07:1, so it is not used for text or numbers.
 */
export const color = {
  bg: '#04070A',
  card: '#10161C',
  line: '#CDEF4A',
  text: '#F4F3E6',
  muted: '#9FB6A8',
  green: '#2BE86A',
  cyan: '#2BD4F5',
  blue: '#2E8CFF',
  lime: '#CDEF4A',
  loss: '#FF6B8A',
};

export const display: TextStyle = {
  fontFamily: 'Cinzel_600SemiBold',
};

export const sans: TextStyle = {
  fontFamily: 'SourceSans3_400Regular',
};

export const sansStrong: TextStyle = {
  fontFamily: 'SourceSans3_600SemiBold',
};

export const mono: TextStyle = {
  fontFamily: 'JetBrainsMono_600SemiBold',
  fontVariant: ['tabular-nums'],
};

export const monoBold: TextStyle = {
  fontFamily: 'JetBrainsMono_700Bold',
  fontVariant: ['tabular-nums'],
};

export const card: ViewStyle = {
  backgroundColor: color.card,
  borderColor: 'rgba(205, 239, 74, 0.45)',
  borderWidth: 1,
  borderRadius: 16,
  padding: 16,
};
