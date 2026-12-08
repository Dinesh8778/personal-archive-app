import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { API_BASE_URL } from '../../constants/config';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'system', label: 'System' },
];

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const {
    preference,
    setPreference,
    colors,
    fonts,
    typography,
    spacing,
    radius,
  } = useTheme();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const appVersion = Constants.expoConfig?.version || '1.0.0';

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
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <Text style={[typography.headlineMd, { color: colors.text }]}>
          Settings
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.xl,
            gap: spacing.xl,
          },
        ]}
      >
        {/* App Branding & Version */}
        <View
          style={[
            styles.brandCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.brandIconBox,
              {
                backgroundColor: colors.accentContainer,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="folder-lock-outline"
              size={24}
              color={colors.accent}
            />
          </View>
          <View style={[styles.brandTextCol, { gap: spacing.xs }]}>
            <Text style={[typography.titleMd, { color: colors.text }]}>
              Personal Archive
            </Text>
            <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
              Android v{appVersion} · Backblaze B2
            </Text>
          </View>
        </View>

        {/* Appearance */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
            Appearance
          </Text>
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Text style={[typography.bodyMd, { color: colors.text }]}>
              Theme preference
            </Text>

            <View
              style={[
                styles.segmented,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.xs,
                  gap: spacing.xs,
                },
              ]}
              accessibilityRole="radiogroup"
              accessibilityLabel="Theme preference"
            >
              {THEME_OPTIONS.map((opt) => {
                const selected = preference === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setPreference(opt.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={[
                      styles.segmentBtn,
                      {
                        borderRadius: radius.sm,
                        backgroundColor: selected ? colors.card : 'transparent',
                        borderColor: selected ? colors.border : 'transparent',
                        borderWidth: selected ? 1 : 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.labelMd,
                        {
                          color: selected ? colors.text : colors.textSecondary,
                          fontFamily: selected
                            ? fonts.bodySemiBold
                            : fonts.bodyMedium,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Server Address (Read-only) */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
            Connection
          </Text>
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.xs,
              },
            ]}
          >
            <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
              Server address
            </Text>
            <Text
              selectable
              numberOfLines={1}
              ellipsizeMode="middle"
              style={[typography.monoSm, { color: colors.text }]}
            >
              {API_BASE_URL}
            </Text>
          </View>
        </View>

        {/* Log Out */}
        <View style={styles.logoutWrap}>
          <Pressable
            onPress={handleLogout}
            disabled={isLoggingOut}
            accessibilityRole="button"
            accessibilityLabel="Log Out"
            style={({ pressed }) => [
              styles.logoutBtn,
              {
                backgroundColor: pressed ? colors.errorContainer : colors.card,
                borderColor: colors.error,
                borderRadius: radius.md,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                gap: spacing.sm,
                opacity: isLoggingOut ? 0.7 : 1,
              },
            ]}
          >
            {isLoggingOut ? (
              <ActivityIndicator size="small" color={colors.error} />
            ) : (
              <>
                <MaterialIcons name="logout" size={20} color={colors.error} />
                <Text style={[typography.labelLg, { color: colors.error }]}>
                  Log Out
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  content: {
    flexGrow: 1,
  },
  brandCard: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIconBox: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandTextCol: {
    flex: 1,
    minWidth: 0,
  },
  sectionCard: {
    borderWidth: 1,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutWrap: {
    marginTop: 'auto',
    paddingTop: 8,
  },
  logoutBtn: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
