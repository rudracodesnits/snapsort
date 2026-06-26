/**
 * SnapSort AI — Splash Screen
 * Premium entry animation with custom glowing branding and scale effects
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
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { HeadlineLarge, BodyMedium } from '@shared/components';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const theme = useTheme();

  const logoScale = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textSlide = useSharedValue(30);

  useEffect(() => {
    // 1. Logo scale and opacity fade in
    logoOpacity.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.quad) });
    logoScale.value = withSpring(1, { damping: 12, stiffness: 90 });

    // 2. Branding text slides up and fades in
    textOpacity.value = withDelay(
      500,
      withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) })
    );
    textSlide.value = withDelay(
      500,
      withSpring(0, { damping: 15, stiffness: 100 })
    );

    // 3. Complete splash screen execution
    const timer = setTimeout(() => {
      onFinish();
    }, 2200);

    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, textOpacity, textSlide, onFinish]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textSlide.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />

      <View style={styles.content}>
        {/* Glow effect behind logo */}
        <Animated.View style={[logoStyle, styles.glowBackground, { backgroundColor: theme.colors.primary }]} />

        {/* Logo Container */}
        <Animated.View style={[logoStyle, styles.logoContainer]}>
          <Svg width={80} height={80} viewBox="0 0 24 24" fill="none">
            {/* Shutter outline */}
            <Rect
              x={3}
              y={3}
              width={18}
              height={18}
              rx={5}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            {/* Sorting layers */}
            <Path
              d="M7 8H17M7 12H13M7 16H10"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
            />
            {/* A small camera aperture dot */}
            <Circle cx={16} cy={15} r={2} fill={theme.colors.primary} />
          </Svg>
        </Animated.View>

        {/* Branding text */}
        <Animated.View style={[textStyle, styles.textContainer]}>
          <HeadlineLarge color="#FFFFFF" style={styles.title}>
            SnapSort
          </HeadlineLarge>
          <BodyMedium color={theme.colors.onSurfaceVariant} style={styles.subtitle}>
            Your AI Screenshot Organizer
          </BodyMedium>
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
    width: SCREEN_WIDTH,
  },
  logoContainer: {
    width: 130,
    height: 130,
    borderRadius: 36,
    backgroundColor: '#1E1B4B', // Sleek dark indigo backdrop
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    elevation: 6,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    zIndex: 2,
  },
  glowBackground: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    opacity: 0.15,
    zIndex: 1,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 24,
    gap: 6,
  },
  title: {
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
