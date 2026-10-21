import type { SymbolViewProps } from 'expo-symbols';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useLoop } from '@/components/onboarding/flow/motion';
import { Icon } from '@/components/ui/Icon';
import { useWorldTheme } from '@/theme/worldTheme';

interface GlowIconProps {
  name: SymbolViewProps['name'];
  color: string;
  size?: number;
  /** Desynchronises neighbouring halos so they don't pulse in lockstep. */
  phaseMs?: number;
}

/** SF Symbol with a soft, breathing bloom halo in its own colour. */
export function GlowIcon({ name, color, size = 20, phaseMs = 0 }: GlowIconProps) {
  const t = useWorldTheme();
  const breathe = useLoop(2800, { delay: phaseMs });
  const halo = size * 2.6;
  const id = `halo-${name}-${color}`.replace(/[^a-zA-Z0-9-]/g, '');

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (0.55 + breathe.value * 0.45) * t.glowOpacity,
    transform: [{ scale: 0.9 + breathe.value * 0.18 }],
  }));

  return (
    <View style={{ width: halo, height: halo, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: halo, height: halo }, haloStyle]}>
        <Svg width={halo} height={halo}>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={0.5} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={halo} height={halo} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
      <Icon name={name} size={size} color={color} />
    </View>
  );
}
