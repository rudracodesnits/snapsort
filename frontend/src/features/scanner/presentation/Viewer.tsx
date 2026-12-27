import React from 'react';
import { Modal, Pressable, Text, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
export function Viewer({
  uri,
  close,
  next,
}: {
  uri: string;
  close: () => void;
  next?: (step: number) => void;
}) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1),
    start = useSharedValue(1),
    x = useSharedValue(0),
    y = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));
  const pinch = Gesture.Pinch()
    .onBegin(() => {
      start.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.max(1, Math.min(5, e.scale * start.value));
    })
    .onEnd(() => {
      x.value = 0;
      y.value = 0;
    });
  const pan = Gesture.Pan()
    .maxPointers(1)
    .onChange((e) => {
      const dx = ((scale.value - 1) * width) / 2,
        dy = ((scale.value - 1) * height) / 2;
      x.value = Math.min(dx, Math.max(-dx, x.value + e.changeX));
      y.value = Math.min(dy, Math.max(-dy, y.value + e.changeY));
    })
    .onEnd((e) => {
      if (next && scale.value === 1 && Math.abs(e.translationX) > width / 4)
        runOnJS(next)(e.translationX < 0 ? 1 : -1);
    });
  const double = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.value = withTiming(scale.value > 1 ? 1 : 2.5);
      x.value = 0;
      y.value = 0;
    });
  return (
    <Modal onRequestClose={close}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: 'black' }}>
        <GestureDetector gesture={Gesture.Race(double, pinch, pan)}>
          <Animated.Image source={{ uri }} resizeMode="contain" style={[{ flex: 1 }, style]} />
        </GestureDetector>
        <Pressable
          style={{
            position: 'absolute',
            top: 18,
            right: 16,
            padding: 14,
            backgroundColor: '#111B',
            borderRadius: 20,
          }}
          onPress={close}
        >
          <Text style={{ color: 'white' }}>Close</Text>
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
}
