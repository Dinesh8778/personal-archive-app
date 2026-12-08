import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

export function OfflineBanner() {
  const { isOffline, dismissOffline } = useAuth();
  const { colors, typography, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  if (!isOffline) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.errorContainer,
          borderBottomColor: colors.error,
          paddingTop: insets.top + spacing.xs,
          paddingBottom: spacing.xs,
          paddingHorizontal: spacing.pageX,
          gap: spacing.sm,
        },
      ]}
      accessibilityRole="alert"
    >
      <MaterialIcons name="cloud-off" size={18} color={colors.error} />
      <Text
        numberOfLines={2}
        style={[
          typography.bodySm,
          styles.text,
          { color: colors.onErrorContainer },
        ]}
      >
        No internet connection
      </Text>
      <Pressable
        onPress={dismissOffline}
        accessibilityRole="button"
        accessibilityLabel="Dismiss offline banner"
        style={styles.dismissBtn}
      >
        <MaterialIcons name="close" size={18} color={colors.onErrorContainer} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
  dismissBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
