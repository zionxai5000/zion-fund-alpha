import { Text, View } from 'react-native';

import { simulationWealthA, simulationWealthSpy } from '../practice';
import { color, mono, sans } from '../theme';

const WIDTH = 300;
const HEIGHT = 132;

function points(values: number[], max: number) {
  const step = WIDTH / Math.max(values.length - 1, 1);
  return values.map((value, index) => ({
    x: index * step,
    y: HEIGHT - 16 - (value / max) * (HEIGHT - 28),
  }));
}

function Segment({
  from,
  to,
  stroke,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  stroke: string;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <View
      style={{
        position: 'absolute',
        left: from.x,
        top: from.y,
        width: length,
        height: stroke === color.cyan ? 3 : 2,
        backgroundColor: stroke,
        transform: [{ rotate: `${angle}deg` }],
        transformOrigin: 'left center',
      }}
    />
  );
}

export function PracticeChart() {
  const max = Math.max(...simulationWealthA.map((row) => row.value), ...simulationWealthSpy.map((row) => row.value));
  const strategy = points(
    simulationWealthA.map((row) => row.value),
    max,
  );
  const spy = points(
    simulationWealthSpy.map((row) => row.value),
    max,
  );
  return (
    <View>
      <View style={{ height: HEIGHT, width: WIDTH, backgroundColor: color.bg, borderRadius: 8 }}>
        {[0, 1, 2, 3].map((row) => (
          <View
            key={row}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 12 + row * 28,
              height: 1,
              backgroundColor: 'rgba(244, 243, 230, 0.14)',
            }}
          />
        ))}
        {spy.slice(1).map((point, index) => (
          <Segment key={`spy-${point.x}`} from={spy[index]} to={point} stroke={color.text} />
        ))}
        {strategy.slice(1).map((point, index) => (
          <Segment key={`a-${point.x}`} from={strategy[index]} to={point} stroke={color.cyan} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ ...mono, color: color.text, fontSize: 13 }}>{simulationWealthA[0]?.year}</Text>
        <Text style={{ ...mono, color: color.text, fontSize: 13 }}>
          {simulationWealthA[simulationWealthA.length - 1]?.year}
        </Text>
      </View>
      <Text style={{ ...sans, color: color.muted, marginTop: 8, fontSize: 15, lineHeight: 21 }}>
        Cyan is Strategy A. Cream is SPY. Past-price simulation scaled from a $100,000 starting value in the
        published yearly returns. It is not the record of the Alpaca paper account.
      </Text>
    </View>
  );
}
