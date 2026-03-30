import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Trinity } from '../theme/trinity';

const DURATION = 80;

/** Micro-glitch RGB split (~80ms) on branch switch */
export function BranchGlitchOverlay({ trigger }: { trigger: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    if (!trigger) return;
    t.value = withSequence(
      withTiming(1, { duration: DURATION / 3 }),
      withTiming(0, { duration: (DURATION * 2) / 3 })
    );
  }, [trigger, t]);

  const r = useAnimatedStyle(() => ({
    opacity: t.value * 0.35,
    transform: [{ translateX: t.value * 4 }],
  }));

  const g = useAnimatedStyle(() => ({
    opacity: t.value * 0.25,
    transform: [{ translateX: -t.value * 3 }],
  }));

  const b = useAnimatedStyle(() => ({
    opacity: t.value * 0.2,
    transform: [{ translateX: t.value * 2.5 }],
  }));

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: Trinity.cyberEmerald }, r]}
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: Trinity.electricBlue }, g]}
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }, b]}
      />
    </>
  );
}
