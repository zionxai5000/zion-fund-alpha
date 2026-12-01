import { Text, View } from 'react-native';

import { color, sans } from '../theme';
import { LearnTerm } from './sheet';
import { cryptoSheet, ruleSheet } from './terms';

const rules = [
  'New buys stop at −2% on the day or −4% on the week',
  '−10% from the peak files a flatten to T-bills and suspends the book',
  'Six orders a day, then stop',
  'A quote older than 15 minutes blocks the order',
  'Three broker rejects halt the runner',
];

export function RulesArmed() {
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      {rules.map((rule, index) => (
        <Text key={rule} style={line}>
          <LearnTerm sheet={() => ruleSheet(index)}>{rule}</LearnTerm>
        </Text>
      ))}
      <Text style={line}>
        <LearnTerm sheet={() => ruleSheet(5)}>No averaging down, leverage, shorts, options, or </LearnTerm>
        <LearnTerm sheet={cryptoSheet}>crypto</LearnTerm>
      </Text>
    </View>
  );
}

const line = { ...sans, color: color.text, fontSize: 16, lineHeight: 22 };
