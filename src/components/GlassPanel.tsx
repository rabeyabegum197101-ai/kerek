import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { Glass, Trinity } from '../theme/trinity';

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'web' ? Glass.background : 'transparent',
  },
  inner: {
    padding: 14,
  },
});

export function GlassPanel({
  children,
  style,
  active,
}: {
  children: ReactNode;
  style?: ViewStyle;
  active?: boolean;
}) {
  return (
    <View
      style={[
        styles.wrap,
        style,
        active && {
          shadowColor: Trinity.cyberEmerald,
          shadowOpacity: 0.45,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 0 },
          elevation: 12,
        },
      ]}
    >
      {Platform.OS === 'web' ? (
        <View style={[styles.inner, { backgroundColor: Glass.background }]}>{children}</View>
      ) : (
        <BlurView intensity={Glass.blur} tint="dark" style={StyleSheet.absoluteFill}>
          <View style={[styles.inner, { backgroundColor: Glass.background }]}>{children}</View>
        </BlurView>
      )}
    </View>
  );
}
