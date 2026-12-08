import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';

export function Toast({ message }) {
  const { colors, typography, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();

  if (!message) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          top: insets.top + spacing.sm,
          paddingHorizontal: spacing.pageX,
        },
      ]}
    >
      <View
        style={[
          styles.toast,
          {
            backgroundColor: colors.text,
            borderRadius: radius.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <MaterialIcons name="check-circle" size={18} color={colors.surface} />
        <Text
          numberOfLines={2}
          style={[typography.bodySm, styles.text, { color: colors.surface }]}
        >
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
  },
  text: {
    flex: 1,
  },
});
