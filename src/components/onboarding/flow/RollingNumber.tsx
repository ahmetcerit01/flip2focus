import { memo, useEffect } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { springs } from './motion';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface RollingNumberProps {
  /** Any string; digits roll, everything else (":", ",", "h") is static. */
  text: string;
  style: TextStyle & { fontSize: number };
  /** Per-column delay step (ms), right-most first — gives count-ups a cascade. */
  cascadeMs?: number;
}

const DigitColumn = memo(function DigitColumn({
  digit,
  style,
  lineHeight,
  delay,
}: {
  digit: number;
  style: TextStyle;
  lineHeight: number;
  delay: number;
}) {
  const position = useSharedValue(digit);
  useEffect(() => {
    position.value = withDelay(delay, withSpring(digit, springs.roll));
  }, [digit, delay, position]);

  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -position.value * lineHeight }] }));

  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      {/* Invisible "8" sizes the column to the widest tabular digit. */}
      <Text style={[style, styles.sizer]}>8</Text>
      <Animated.View style={[styles.strip, stripStyle]}>
        {DIGITS.map((d) => (
          <Text key={d} style={[style, { height: lineHeight, textAlign: 'center' }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
});

/**
 * Odometer-style number: each digit is a vertical strip that springs to its
 * value, so changes read as fluid motion rather than a text swap. Columns are
 * keyed from the right so "45" → "120" keeps units aligned.
 */
export function RollingNumber({ text, style, cascadeMs = 40 }: RollingNumberProps) {
  const lineHeight = style.lineHeight ?? Math.round(style.fontSize * 1.18);
  const textStyle: TextStyle = { ...style, lineHeight, fontVariant: ['tabular-nums'] };
  const chars = text.split('');

  return (
    <View style={styles.row} accessible accessibilityLabel={text}>
      {chars.map((char, i) => {
        const fromRight = chars.length - 1 - i;
        const isDigit = char >= '0' && char <= '9';
        return isDigit ? (
          <DigitColumn
            key={`d${fromRight}`}
            digit={Number(char)}
            style={textStyle}
            lineHeight={lineHeight}
            delay={fromRight * cascadeMs}
          />
        ) : (
          <Text key={`s${fromRight}${char}`} style={textStyle}>
            {char}
          </Text>
        );
      })}
    </View>
  );
}

/** "1,240" → "0,000": the starting frame for a count-up. */
export function zeroed(text: string): string {
  return text.replace(/[0-9]/g, '0');
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sizer: {
    opacity: 0,
  },
  strip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
