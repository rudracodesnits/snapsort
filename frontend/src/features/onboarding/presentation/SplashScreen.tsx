/**
 * SnapSort AI — Splash Screen
 * Premium entry animation with layered brand mark and refined transitions
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path, Rect, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { HeadlineLarge, BodySmall } from '@shared/components';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {

  const bgOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.6);
  const logoOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.4);
  const ringOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textSlide = useSharedValue(24);
  const subtitleOpacity = useSharedValue(0);

  useEffect(() => {
    // 0ms: Background fades in
    bgOpacity.value = withTiming(1, { duration: 400 });

    // 100ms: Ring glow expands
    ringOpacity.value = withDelay(100, withTiming(1, { duration: 600 }));
    ringScale.value = withDelay(100, withSpring(1, { damping: 14, stiffness: 80 }));

    // 250ms: Logo scales in with spring
    logoOpacity.value = withDelay(250, withTiming(1, { duration: 500 }));
    logoScale.value = withDelay(250, withSpring(1, { damping: 12, stiffness: 100 }));

    // 700ms: Brand text slides up
    textOpacity.value = withDelay(700, withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) }));
    textSlide.value = withDelay(700, withSpring(0, { damping: 18, stiffness: 140 }));

    // 900ms: Subtitle fades in
    subtitleOpacity.value = withDelay(900, withTiming(1, { duration: 400 }));

    // Navigate after 2.4s
    const timer = setTimeout(() => { onFinish(); }, 2400);
    return () => clearTimeout(timer);
  }, [bgOpacity, logoScale, logoOpacity, ringScale, ringOpacity, textOpacity, textSlide, subtitleOpacity, onFinish]);

  const bgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textSlide.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  // Brand color — always deep indigo for splash
  const BRAND = '#4F46E5';
  const BRAND_LIGHT = '#818CF8';

  return (
    <View style={[styles.container, { backgroundColor: '#0D0C1A' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#0D0C1A" />

      {/* Background radial glow via SVG */}
      <Animated.View style={[StyleSheet.absoluteFill, bgStyle]}>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} viewBox={`0 0 ${SCREEN_WIDTH} ${SCREEN_HEIGHT}`}>
          <Defs>
            <RadialGradient id="radial" cx="50%" cy="45%" r="50%">
              <Stop offset="0%" stopColor={BRAND} stopOpacity="0.22" />
              <Stop offset="55%" stopColor={BRAND} stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#0D0C1A" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="url(#radial)" />
        </Svg>
      </Animated.View>

      <View style={styles.centerContent}>
        {/* Outer glow ring */}
        <Animated.View
          style={[
            styles.glowRing,
            { borderColor: `${BRAND}30` },
            ringStyle,
          ]}
        />

        {/* Middle glow ring */}
        <Animated.View
          style={[
            styles.glowRingMid,
            { borderColor: `${BRAND}18` },
            ringStyle,
          ]}
        />

        {/* Logo container */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              backgroundColor: '#1A1830',
              borderColor: `${BRAND_LIGHT}28`,
            },
            logoStyle,
          ]}
        >
          {/* Brand mark SVG — layered screenshot sorter icon */}
          <Svg width={56} height={56} viewBox="0 0 56 56" fill="none">
            {/* Background frame */}
            <Rect x="6" y="4" width="36" height="44" rx="7" fill={`${BRAND_LIGHT}18`} stroke={`${BRAND_LIGHT}40`} strokeWidth="1" />
            {/* Inner screenshot */}
            <Rect x="14" y="10" width="36" height="44" rx="7" fill={`${BRAND}30`} stroke={`${BRAND_LIGHT}60`} strokeWidth="1" />
            {/* Sort lines on front card */}
            <Path d="M20 22H42M20 29H36M20 36H30" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            {/* AI dot — accent indicator */}
            <Circle cx="44" cy="44" r="7" fill={BRAND} />
            <Path d="M41 44L43.5 46.5L47 42" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Animated.View>

        {/* Brand text */}
        <Animated.View style={[styles.textContainer, textStyle]}>
          <HeadlineLarge color="#FFFFFF" style={styles.title}>
            SnapSort
          </HeadlineLarge>
          <Animated.View style={subtitleStyle}>
            <BodySmall color={`${BRAND_LIGHT}`} style={styles.subtitle}>
              Organize with intelligence
            </BodySmall>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
  },
  glowRingMid: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    elevation: 16,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    zIndex: 2,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 28,
    gap: 8,
  },
  title: {
    letterSpacing: -0.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subtitle: {
    letterSpacing: 0.4,
    opacity: 0.85,
  },
});
