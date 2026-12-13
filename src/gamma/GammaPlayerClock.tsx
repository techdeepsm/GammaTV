// Current time and "Ends at" shown in the player's corner while the
// controls are visible. Handy on a TV, which has no status bar clock.
import React, {useEffect, useState} from 'react';
import {Text, View} from 'react-native';
import {endsAt, formatClock} from './playerPreferences';

type Props = {
  /** Seconds left in the video, read when the clock ticks. */
  getRemainingSeconds: () => number;
  rate: number;
  /** Ticks only while the controls are on screen. */
  active: boolean;
  scale?: number;
};

const TICK_MS = 15_000;

export default function GammaPlayerClock({getRemainingSeconds, rate, active, scale = 1}: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);

  const end = endsAt(now, getRemainingSeconds(), rate);

  return (
    <View
      accessible
      accessibilityLabel={`Time ${formatClock(now)}${end ? `. Ends at ${formatClock(end)}` : ''}`}
      style={{
        backgroundColor: 'rgba(0,0,0,0.45)',
        borderRadius: 14 * scale,
        paddingHorizontal: 14 * scale,
        paddingVertical: 8 * scale,
      }}>
      <Text
        allowFontScaling={false}
        style={{color: '#fff', fontSize: 22 * scale, fontWeight: '700', includeFontPadding: false}}>
        {formatClock(now)}
      </Text>
      {end ? (
        <Text
          allowFontScaling={false}
          style={{color: 'rgba(255,255,255,0.75)', fontSize: 13 * scale, marginTop: 2 * scale, includeFontPadding: false}}>
          Ends at {formatClock(end)}
        </Text>
      ) : null}
    </View>
  );
}
