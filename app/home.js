import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { DESIGN_WIDTH } from '../constants/theme';

export default function HomePlaceholderScreen() {
  const { signOut } = useAuth();
  const { colors, typography, spacing, radius } = useTheme();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={[styles.container, { padding: spacing.pageX }]}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.xl,
              gap: spacing.lg,
              maxWidth: DESIGN_WIDTH,
            },
          ]}
        >
          <View style={{ gap: spacing.xs }}>
            <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
              SESSION ACTIVE
            </Text>
            <Text style={[typography.headlineLg, { color: colors.text }]}>
              Personal Archive
            </Text>
            <Text style={[typography.bodyMd, { color: colors.textSecondary }]}>
              Signed in successfully. The Home Dashboard will be built in Phase 3.
            </Text>
          </View>

          <Pressable
            onPress={handleLogout}
            disabled={isLoggingOut}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.logoutBtn,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                borderRadius: radius.md,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                opacity: isLoggingOut ? 0.7 : pressed ? 0.85 : 1,
              },
            ]}
          >
            {isLoggingOut ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Text style={[typography.labelLg, { color: colors.text }]}>
                Log Out
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    borderWidth: 1,
  },
  logoutBtn: {
    minHeight: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
