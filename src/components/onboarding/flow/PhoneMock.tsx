import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type DerivedValue } from 'react-native-reanimated';

const logoMark = require('@/assets/branding/logo-mark-transparent.png');

export const PHONE_ASPECT = 2.06;

interface PhoneMockProps extends PropsWithChildren {
  width: number;
  /** Flip around the horizontal axis, degrees. 180 = face down. */
  rotateX: DerivedValue<number>;
  /** Turn around the vertical axis, degrees. */
  rotateY?: DerivedValue<number>;
  back?: ReactNode;
  style?: ViewStyle;
}

function visibleFront(rx: number): boolean {
  'worklet';
  const n = ((rx % 360) + 360) % 360;
  return n < 90 || n > 270;
}

/**
 * Vector iPhone drawn entirely in views so its screen can host live,
 * animated UI and it can rotate in 3D. Front and back are separate faces;
 * each is shown only while it faces the viewer (explicit, rather than relying
 * on backfaceVisibility through nested transforms).
 */
export function PhoneMock({ width, rotateX, rotateY, back, style, children }: PhoneMockProps) {
  const height = width * PHONE_ASPECT;
  const radius = width * 0.17;
  const bezel = Math.max(4, width * 0.035);

  const frontStyle = useAnimatedStyle(() => ({
    opacity: visibleFront(rotateX.value) ? 1 : 0,
    transform: [{ perspective: 1100 }, { rotateY: `${rotateY?.value ?? 0}deg` }, { rotateX: `${rotateX.value}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: visibleFront(rotateX.value) ? 0 : 1,
    transform: [
      { perspective: 1100 },
      { rotateY: `${rotateY?.value ?? 0}deg` },
      { rotateX: `${rotateX.value + 180}deg` },
    ],
  }));
  const glareStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (rotateY?.value ?? 0) * -2.2 }, { rotate: '20deg' }],
  }));

  const frame: ViewStyle = { width, height, borderRadius: radius };

  return (
    <View style={[{ width, height }, style]}>
      <Animated.View style={[styles.face, frame, styles.frontFrame, frontStyle]}>
        <View style={[styles.screen, { margin: bezel, borderRadius: radius - bezel }]}>
          {children}
          <View
            style={[
              styles.island,
              { top: width * 0.04, width: width * 0.3, height: width * 0.085, borderRadius: width * 0.05 },
            ]}
          />
          <Animated.View pointerEvents="none" style={[styles.glare, { width: width * 0.9 }, glareStyle]}>
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.face, frame, styles.backFrame, backStyle]}>
        <LinearGradient colors={['#262C33', '#14181D', '#0E1115']} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
        {back ?? <DefaultBack width={width} />}
      </Animated.View>
    </View>
  );
}

function DefaultBack({ width }: { width: number }) {
  const bump = width * 0.36;
  const lens = bump * 0.36;
  return (
    <>
      <View style={[styles.bump, { top: width * 0.07, left: width * 0.07, width: bump, height: bump, borderRadius: bump * 0.3 }]}>
        {[
          { top: bump * 0.1, left: bump * 0.1 },
          { top: bump * 0.54, left: bump * 0.1 },
          { top: bump * 0.32, left: bump * 0.54 },
        ].map((p, i) => (
          <View key={i} style={[styles.lens, { width: lens, height: lens, borderRadius: lens / 2, ...p }]} />
        ))}
      </View>
      <View style={styles.backCenter}>
        <Image source={logoMark} style={{ width: width * 0.24, height: width * 0.24, opacity: 0.55 }} contentFit="contain" />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  face: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  frontFrame: {
    backgroundColor: '#0B0E12',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  backFrame: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  screen: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#070A0E',
  },
  island: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#000',
  },
  glare: {
    position: 'absolute',
    top: -60,
    bottom: -60,
    left: '5%',
  },
  bump: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  lens: {
    position: 'absolute',
    backgroundColor: '#07090B',
    borderWidth: 2,
    borderColor: '#2B323A',
  },
  backCenter: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
