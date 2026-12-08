import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { listFiles } from '../../services/fileService';
import { SkeletonBar } from '../../components/SkeletonRow';

function formatCountLabel(counts) {
  if (!counts) return '';
  const folderWord = counts.folders === 1 ? 'folder' : 'folders';
  const fileWord = counts.files === 1 ? 'file' : 'files';
  return `${counts.folders} ${folderWord}, ${counts.files} ${fileWord}`;
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, typography, spacing, radius } = useTheme();

  const [publicState, setPublicState] = useState({ loading: true, counts: null });
  const [privateState, setPrivateState] = useState({ loading: true, counts: null });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadCounts = useCallback(async ({ refreshing = false } = {}) => {
    if (refreshing) {
      setIsRefreshing(true);
    } else {
      setPublicState({ loading: true, counts: null });
      setPrivateState({ loading: true, counts: null });
    }

    const [pubRes, privRes] = await Promise.allSettled([
      listFiles({ space: 'public', path: '' }),
      listFiles({ space: 'private', path: '' }),
    ]);

    if (pubRes.status === 'fulfilled') {
      setPublicState({
        loading: false,
        counts: {
          folders: pubRes.value.folders.length,
          files: pubRes.value.files.length,
        },
      });
    } else {
      setPublicState({ loading: false, counts: null });
    }

    if (privRes.status === 'fulfilled') {
      setPrivateState({
        loading: false,
        counts: {
          folders: privRes.value.folders.length,
          files: privRes.value.files.length,
        },
      });
    } else {
      setPrivateState({ loading: false, counts: null });
    }

    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  function openSpace(space) {
    router.push({
      pathname: '/files',
      params: { space, path: '' },
    });
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* App Header */}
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
        <View style={[styles.brandRow, { gap: spacing.sm }]}>
          <View
            style={[
              styles.brandIconBox,
              {
                backgroundColor: colors.accentContainer,
                borderColor: colors.border,
                borderRadius: radius.sm,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="folder-lock-outline"
              size={18}
              color={colors.accent}
            />
          </View>
          <Text style={[typography.titleMd, { color: colors.text }]}>
            Personal Archive
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/settings')}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          style={({ pressed }) => [
            styles.settingsBtn,
            {
              borderRadius: radius.sm,
              backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
            },
          ]}
        >
          <MaterialIcons name="settings" size={24} color={colors.textSecondary} />
        </Pressable>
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
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadCounts({ refreshing: true })}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* Owner Greeting */}
        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
            OWNER WORKSPACE
          </Text>
          <Text style={[typography.displayMdMobile, { color: colors.text }]}>
            Welcome back
          </Text>
          <Text style={[typography.bodyMd, { color: colors.textSecondary }]}>
            Access your public links and private vault from one place.
          </Text>
        </View>

        {/* Storage Spaces */}
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
            Storage Spaces
          </Text>

          {/* Public Files Card */}
          <Pressable
            onPress={() => openSpace('public')}
            accessibilityRole="button"
            accessibilityLabel="Open Public Files"
            style={({ pressed }) => [
              styles.spaceCard,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View style={[styles.spaceCardLeft, { gap: spacing.md }]}>
              <View
                style={[
                  styles.spaceIconBox,
                  {
                    backgroundColor: colors.secondaryContainer,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <MaterialIcons name="public" size={24} color={colors.secondary} />
              </View>

              <View style={[styles.spaceTextCol, { gap: spacing.xs }]}>
                <View style={[styles.spaceTitleRow, { gap: spacing.sm }]}>
                  <Text style={[typography.titleMd, { color: colors.text }]}>
                    Public Files
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: colors.secondaryContainer,
                        borderRadius: radius.sm,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 2,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.monoSm,
                        { color: colors.onSecondaryContainer },
                      ]}
                    >
                      PUBLIC
                    </Text>
                  </View>
                </View>

                {publicState.loading ? (
                  <SkeletonBar width="78%" height={14} />
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[typography.bodySm, { color: colors.textSecondary }]}
                  >
                    {publicState.counts
                      ? `Direct shareable URLs · ${formatCountLabel(publicState.counts)}`
                      : 'Direct shareable URLs'}
                  </Text>
                )}
              </View>
            </View>

            <MaterialIcons
              name="chevron-right"
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>

          {/* Private Files Card */}
          <Pressable
            onPress={() => openSpace('private')}
            accessibilityRole="button"
            accessibilityLabel="Open Private Files"
            style={({ pressed }) => [
              styles.spaceCard,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View style={[styles.spaceCardLeft, { gap: spacing.md }]}>
              <View
                style={[
                  styles.spaceIconBox,
                  {
                    backgroundColor: colors.accentContainer,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <MaterialIcons name="lock" size={24} color={colors.accent} />
              </View>

              <View style={[styles.spaceTextCol, { gap: spacing.xs }]}>
                <View style={[styles.spaceTitleRow, { gap: spacing.sm }]}>
                  <Text style={[typography.titleMd, { color: colors.text }]}>
                    Private Files
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: colors.accentContainer,
                        borderRadius: radius.sm,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 2,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.monoSm,
                        { color: colors.onAccentContainer },
                      ]}
                    >
                      PRIVATE
                    </Text>
                  </View>
                </View>

                {privateState.loading ? (
                  <SkeletonBar width="78%" height={14} />
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[typography.bodySm, { color: colors.textSecondary }]}
                  >
                    {privateState.counts
                      ? `Owner-only & temporary links · ${formatCountLabel(privateState.counts)}`
                      : 'Owner-only & temporary links'}
                  </Text>
                )}
              </View>
            </View>

            <MaterialIcons
              name="chevron-right"
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>

        {/* Quick Action */}
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
            Quick Action
          </Text>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/upload',
                params: { allowSpacePick: '1' },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Quick Upload"
            style={({ pressed }) => [
              styles.quickUploadBtn,
              {
                backgroundColor: colors.accent,
                borderRadius: radius.md,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                gap: spacing.sm,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <MaterialIcons
              name="upload-file"
              size={20}
              color={colors.onAccent}
            />
            <Text style={[typography.labelLg, { color: colors.onAccent }]}>
              Quick Upload
            </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIconBox: {
    width: 32,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
  },
  spaceCard: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spaceCardLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  spaceTextCol: {
    flex: 1,
    minWidth: 0,
  },
  spaceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  badge: {
    alignSelf: 'flex-start',
  },
  quickUploadBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
