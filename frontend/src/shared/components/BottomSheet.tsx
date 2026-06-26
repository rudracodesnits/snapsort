/**
 * SnapSort AI — BottomSheet Component
 * Gesture-driven bottom sheet with snap points
 */

import React, { ReactNode, useCallback, useEffect, useImperativeHandle, forwardRef } from 'react';
import { View, StyleSheet, Dimensions, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '@core/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface BottomSheetRef {
  open: () => void;
  close: () => void;
  snapTo: (index: number) => void;
}

interface BottomSheetProps {
  children: ReactNode;
  snapPoints?: number[];
  onClose?: () => void;
  enableBackdrop?: boolean;
  enableDragClose?: boolean;
  initialSnapIndex?: number;
  testID?: string;
}

export const BottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>(
  (
    {
      children,
      snapPoints = [0.5, 0.9],
      onClose,
      enableBackdrop = true,
      enableDragClose = true,
      initialSnapIndex = -1,
      testID,
    },
    ref,
  ) => {
    const theme = useTheme();
    const translateY = useSharedValue(SCREEN_HEIGHT);
    const context = useSharedValue(0);
    const isOpen = useSharedValue(false);

    const snapHeights = snapPoints.map((point) => SCREEN_HEIGHT * (1 - point));
    const maxTranslate = SCREEN_HEIGHT;

    const animateToPosition = useCallback(
      (position: number) => {
        'worklet';
        translateY.value = withSpring(position, {
          damping: 20,
          stiffness: 200,
          mass: 0.5,
        });
      },
      [translateY],
    );

    const open = useCallback(() => {
      isOpen.value = true;
      animateToPosition(snapHeights[0]);
    }, [isOpen, animateToPosition, snapHeights]);

    const close = useCallback(() => {
      isOpen.value = false;
      translateY.value = withSpring(
        maxTranslate,
        { damping: 20, stiffness: 200 },
        () => {
          if (onClose) {
            runOnJS(onClose)();
          }
        },
      );
    }, [isOpen, translateY, maxTranslate, onClose]);

    const snapTo = useCallback(
      (index: number) => {
        if (index >= 0 && index < snapHeights.length) {
          animateToPosition(snapHeights[index]);
        }
      },
      [animateToPosition, snapHeights],
    );

    useImperativeHandle(ref, () => ({
      open,
      close,
      snapTo,
    }));

    useEffect(() => {
      if (initialSnapIndex >= 0 && initialSnapIndex < snapHeights.length) {
        open();
      }
    }, [initialSnapIndex, open, snapHeights.length]);

    const panGesture = Gesture.Pan()
      .onStart(() => {
        context.value = translateY.value;
      })
      .onUpdate((event) => {
        const newValue = context.value + event.translationY;
        translateY.value = Math.max(
          Math.min(snapHeights[snapHeights.length - 1] ?? 0, snapHeights[0]) - 20,
          newValue,
        );
      })
      .onEnd((event) => {
        // Find nearest snap point
        const currentY = translateY.value;
        const velocity = event.velocityY;

        // If dragging down fast, close
        if (velocity > 500 && enableDragClose) {
          isOpen.value = false;
          translateY.value = withSpring(maxTranslate, { damping: 20, stiffness: 200 }, () => {
            if (onClose) runOnJS(onClose)();
          });
          return;
        }

        // Find closest snap point
        let closestSnap = snapHeights[0];
        let closestDist = Math.abs(currentY - snapHeights[0]);

        for (const snap of snapHeights) {
          const dist = Math.abs(currentY - snap);
          if (dist < closestDist) {
            closestDist = dist;
            closestSnap = snap;
          }
        }

        animateToPosition(closestSnap);
      });

    const sheetStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }],
    }));

    const backdropStyle = useAnimatedStyle(() => {
      const opacity = interpolate(
        translateY.value,
        [SCREEN_HEIGHT, snapHeights[0]],
        [0, 0.5],
        Extrapolation.CLAMP,
      );
      const pointerEvents = isOpen.value ? 'auto' : 'none';
      return { opacity, pointerEvents: pointerEvents as 'auto' | 'none' };
    });

    return (
      <>
        {/* Backdrop */}
        {enableBackdrop && (
          <Animated.View style={[styles.backdrop, backdropStyle]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          </Animated.View>
        )}

        {/* Sheet */}
        <GestureDetector gesture={panGesture}>
          <Animated.View
            testID={testID}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.surfaceElevated,
                ...theme.shadows.xl,
              },
              sheetStyle,
            ]}
          >
            {/* Handle */}
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: theme.colors.onSurfaceVariant },
                ]}
              />
            </View>

            {/* Content */}
            <View style={styles.content}>{children}</View>
          </Animated.View>
        </GestureDetector>
      </>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 100,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SCREEN_HEIGHT,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    zIndex: 101,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    opacity: 0.4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
});
