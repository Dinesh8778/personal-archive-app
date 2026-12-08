import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export function SkeletonBar({ width = '60%', height = 14, style }) {
  const { colors, radius } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius.sm,
          backgroundColor: colors.surfaceSubtle,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function FileListSkeleton() {
  const { colors, radius, spacing } = useTheme();

  const rows = [
    { titleW: '58%', metaW: '34%' },
    { titleW: '44%', metaW: '26%' },
    { titleW: '72%', metaW: '40%' },
    { titleW: '52%', metaW: '30%' },
  ];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
          gap: spacing.md,
        },
      ]}
      accessibilityLabel="Loading files"
    >
      {rows.map((row, idx) => (
        <View key={idx} style={[styles.row, { gap: spacing.md }]}>
          <SkeletonBar width={34} height={38} />
          <View style={[styles.lines, { gap: spacing.xs }]}>
            <SkeletonBar width={row.titleW} height={15} />
            <SkeletonBar width={row.metaW} height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  lines: {
    flex: 1,
    minWidth: 0,
  },
});
