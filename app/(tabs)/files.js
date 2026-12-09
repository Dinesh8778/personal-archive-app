import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../hooks/useTheme';
import { getFileAccessUrl } from '../../services/fileService';
import { AuthError, NetworkError } from '../../services/api';
import { useFiles } from '../../hooks/useFiles';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { FileRow, FolderRow } from '../../components/FileRow';
import { FileListSkeleton } from '../../components/SkeletonRow';
import { FileActionsSheet } from '../../components/FileActionsSheet';
import { CreateFolderModal } from '../../components/CreateFolderModal';
import { DeleteConfirmModal } from '../../components/DeleteConfirmModal';
import { DownloadModal } from '../../components/DownloadModal';
import { Toast } from '../../components/Toast';
import { buildStorageKey } from '../../utils/folderName';
import { consumeFilesRefreshNeeded } from '../../services/uploadEvents';

export default function FilesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors, fonts, typography, spacing, radius } = useTheme();

  const space = params.space === 'private' ? 'private' : 'public';
  const path = typeof params.path === 'string' ? params.path : '';

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [actionsItem, setActionsItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [downloadItem, setDownloadItem] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleCloseDownload = useCallback(() => {
    setDownloadItem(null);
  }, []);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2400);
  }, []);

  // Reset search when switching spaces via params (e.g. from Home)
  useEffect(() => {
    setSearchQuery('');
  }, [space]);

  const {
    folders,
    files,
    isLoading,
    isRefreshing,
    error,
    isSearchActive,
    refresh,
    retry,
  } = useFiles({ space, path, query: searchQuery });

  const goUpOneFolder = useCallback(() => {
    if (!path) return false;
    const segments = path.split('/').filter(Boolean);
    segments.pop();
    router.setParams({ space, path: segments.join('/') });
    return true;
  }, [path, router, space]);

  useFocusEffect(
    useCallback(() => {
      if (consumeFilesRefreshNeeded()) {
        refresh();
      }

      if (Platform.OS !== 'android') return undefined;

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (deleteItem) {
            setDeleteItem(null);
            return true;
          }
          if (downloadItem) {
            setDownloadItem(null);
            return true;
          }
          if (createModalVisible) {
            setCreateModalVisible(false);
            return true;
          }
          if (actionsItem) {
            setActionsItem(null);
            return true;
          }
          return goUpOneFolder();
        }
      );
      return () => subscription.remove();
    }, [
      actionsItem,
      createModalVisible,
      deleteItem,
      downloadItem,
      goUpOneFolder,
      refresh,
    ])
  );

  function handleSwitchSpace(nextSpace) {
    if (nextSpace === space && !path && !searchQuery) return;
    setSearchQuery('');
    router.setParams({ space: nextSpace, path: '' });
  }

  function handleOpenFolder(folderName) {
    const nextPath = path ? `${path}/${folderName}` : folderName;
    router.setParams({ space, path: nextPath });
  }

  function handleBreadcrumbNavigate(nextPath) {
    setSearchQuery('');
    router.setParams({ space, path: nextPath });
  }

  function handleOpenFolderActions(folderName) {
    setActionsItem({
      kind: 'folder',
      name: folderName,
      key: buildStorageKey(space, path, folderName),
    });
  }

  function handleOpenFileActions(file) {
    setActionsItem({
      kind: 'file',
      name: file.name,
      key: file.key,
      size: file.size,
      date: file.date,
    });
  }

  function handleOpenPreview(file) {
    router.push({
      pathname: '/file/preview',
      params: {
        key: file.key,
        name: file.name,
        size: file.size != null ? String(file.size) : '',
        date: file.date || '',
      },
    });
  }

  async function handleCopyLink(target) {
    try {
      const { link, isPrivate: privateLink } = await getFileAccessUrl(target.key);
      await Clipboard.setStringAsync(link);
      showToast(
        privateLink
          ? 'Private link copied · Expires in 24 hours'
          : 'Public link copied'
      );
    } catch (err) {
      if (err instanceof AuthError) return;
      showToast(
        err instanceof NetworkError
          ? 'No internet connection'
          : err?.message || 'Unable to copy link'
      );
    }
  }

  async function handleShareLink(target) {
    try {
      const { link, isPrivate: privateLink } = await getFileAccessUrl(target.key);
      await Share.share({ message: link });
      if (privateLink) {
        showToast('Shared temporary link · Expires in 24 hours');
      }
    } catch (err) {
      if (err instanceof AuthError) return;
      if (err instanceof NetworkError) {
        showToast('No internet connection');
      }
    }
  }

  const listItems = useMemo(() => {
    if (isLoading || error) return [];
    const folderItems = folders.map((name) => ({
      kind: 'folder',
      name,
      id: `folder:${name}`,
    }));
    const fileItems = files.map((file) => ({
      kind: 'file',
      file,
      id: `file:${file.key || file.name}`,
    }));
    return [...folderItems, ...fileItems];
  }, [isLoading, error, folders, files]);

  const isPrivate = space === 'private';
  const spaceTitle = isPrivate ? 'Private Files' : 'Public Files';
  const badgeBg = isPrivate ? colors.accentContainer : colors.secondaryContainer;
  const badgeText = isPrivate
    ? colors.onAccentContainer
    : colors.onSecondaryContainer;

  function renderEmptyOrState() {
    if (isLoading && !isRefreshing) {
      return <FileListSkeleton />;
    }

    if (error) {
      return (
        <View
          style={[
            styles.stateCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.lg,
              paddingVertical: spacing.xxl,
              paddingHorizontal: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.stateIconBox,
              {
                backgroundColor: colors.errorContainer,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialIcons name="cloud-off" size={24} color={colors.error} />
          </View>
          <View style={[styles.stateTextWrap, { gap: spacing.xs }]}>
            <Text style={[typography.titleMd, { color: colors.text }]}>
              Unable to load files
            </Text>
            <Text
              style={[
                typography.bodySm,
                styles.centeredText,
                { color: colors.textSecondary },
              ]}
            >
              {error}
            </Text>
          </View>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            accessibilityLabel="Retry loading files"
            style={({ pressed }) => [
              styles.retryBtn,
              {
                backgroundColor: colors.accent,
                borderRadius: radius.md,
                paddingHorizontal: spacing.lg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[typography.labelLg, { color: colors.onAccent }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.stateCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: radius.lg,
            paddingVertical: spacing.xxl,
            paddingHorizontal: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.stateIconBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderRadius: radius.md,
            },
          ]}
        >
          <MaterialIcons
            name={isSearchActive ? 'search-off' : 'folder-off'}
            size={24}
            color={colors.textSecondary}
          />
        </View>
        <View style={[styles.stateTextWrap, { gap: spacing.xs }]}>
          <Text style={[typography.titleMd, { color: colors.text }]}>
            Nothing here yet
          </Text>
          <Text
            style={[
              typography.bodySm,
              styles.centeredText,
              { color: colors.textSecondary },
            ]}
          >
            {isSearchActive
              ? `No files matched "${searchQuery.trim()}" in ${spaceTitle}.`
              : 'This folder has no files or subfolders.'}
          </Text>
        </View>
      </View>
    );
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
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        {/* Title Row */}
        <View style={[styles.titleRow, { gap: spacing.sm }]}>
          {path ? (
            <Pressable
              onPress={goUpOneFolder}
              accessibilityRole="button"
              accessibilityLabel="Go back to parent folder"
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <MaterialIcons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
          ) : null}

          <View style={[styles.titleWrap, { gap: spacing.sm }]}>
            <Text
              numberOfLines={1}
              style={[typography.headlineMd, { color: colors.text }]}
            >
              {spaceTitle}
            </Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: badgeBg,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 2,
                },
              ]}
            >
              <Text style={[typography.monoSm, { color: badgeText }]}>
                {isPrivate ? 'PRIVATE' : 'PUBLIC'}
              </Text>
            </View>
          </View>

          <View style={[styles.headerActions, { gap: spacing.xs }]}>
            <Pressable
              onPress={() => setCreateModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Create folder"
              style={({ pressed }) => [
                styles.newFolderBtn,
                {
                  backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <MaterialIcons
                name="create-new-folder"
                size={20}
                color={colors.text}
              />
            </Pressable>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/upload',
                  params: { space, path },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Upload files"
              style={({ pressed }) => [
                styles.uploadHeaderBtn,
                {
                  backgroundColor: colors.accent,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  gap: spacing.xs,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <MaterialIcons
                name="upload"
                size={20}
                color={colors.onAccent}
              />
              <Text style={[typography.labelMd, { color: colors.onAccent }]}>
                Upload
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Public / Private Segmented Switch */}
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
          accessibilityRole="tablist"
        >
          <Pressable
            onPress={() => handleSwitchSpace('public')}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isPrivate }}
            style={[
              styles.segmentTab,
              {
                borderRadius: radius.sm,
                gap: spacing.xs,
                backgroundColor: !isPrivate ? colors.card : 'transparent',
                borderColor: !isPrivate ? colors.border : 'transparent',
                borderWidth: !isPrivate ? 1 : 0,
              },
            ]}
          >
            <MaterialIcons
              name="public"
              size={16}
              color={!isPrivate ? colors.secondary : colors.textSecondary}
            />
            <Text
              style={[
                typography.labelLg,
                {
                  color: !isPrivate ? colors.text : colors.textSecondary,
                  fontFamily: !isPrivate ? fonts.bodySemiBold : fonts.bodyMedium,
                },
              ]}
            >
              Public Files
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleSwitchSpace('private')}
            accessibilityRole="tab"
            accessibilityState={{ selected: isPrivate }}
            style={[
              styles.segmentTab,
              {
                borderRadius: radius.sm,
                gap: spacing.xs,
                backgroundColor: isPrivate ? colors.card : 'transparent',
                borderColor: isPrivate ? colors.border : 'transparent',
                borderWidth: isPrivate ? 1 : 0,
              },
            ]}
          >
            <MaterialIcons
              name="lock"
              size={16}
              color={isPrivate ? colors.accent : colors.textSecondary}
            />
            <Text
              style={[
                typography.labelLg,
                {
                  color: isPrivate ? colors.text : colors.textSecondary,
                  fontFamily: isPrivate ? fonts.bodySemiBold : fonts.bodyMedium,
                },
              ]}
            >
              Private Files
            </Text>
          </Pressable>
        </View>

        {/* Search Field */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: isSearchFocused ? colors.accent : colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <MaterialIcons
            name="search"
            size={20}
            color={colors.textSecondary}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder={`Search in ${spaceTitle}...`}
            placeholderTextColor={colors.textSecondary}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.searchInput,
              typography.bodyMd,
              { color: colors.text },
            ]}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearBtn}
            >
              <MaterialIcons
                name="close"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Breadcrumbs */}
        <Breadcrumbs
          space={space}
          path={path}
          isSearchActive={isSearchActive}
          onNavigate={handleBreadcrumbNavigate}
        />
      </View>

      {/* File & Folder List */}
      <FlatList
        data={listItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.md,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        ListEmptyComponent={renderEmptyOrState}
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === listItems.length - 1;

          return (
            <View
              style={[
                {
                  backgroundColor: colors.card,
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderColor: colors.border,
                  borderTopWidth: isFirst ? 1 : 0,
                  borderBottomWidth: isLast ? 1 : 0,
                  borderTopLeftRadius: isFirst ? radius.lg : 0,
                  borderTopRightRadius: isFirst ? radius.lg : 0,
                  borderBottomLeftRadius: isLast ? radius.lg : 0,
                  borderBottomRightRadius: isLast ? radius.lg : 0,
                  overflow: 'hidden',
                },
              ]}
            >
              {item.kind === 'folder' ? (
                <FolderRow
                  name={item.name}
                  showDivider={!isLast}
                  onPress={() => handleOpenFolder(item.name)}
                  onLongPress={() => handleOpenFolderActions(item.name)}
                />
              ) : (
                <FileRow
                  file={item.file}
                  showDivider={!isLast}
                  onPress={() => handleOpenPreview(item.file)}
                  onMorePress={() => handleOpenFileActions(item.file)}
                  onLongPress={() => handleOpenFileActions(item.file)}
                />
              )}
            </View>
          );
        }}
      />

      <CreateFolderModal
        visible={createModalVisible}
        space={space}
        path={path}
        onClose={() => setCreateModalVisible(false)}
        onCreated={(createdName) => {
          setCreateModalVisible(false);
          refresh();
          showToast(`Folder "${createdName}" created`);
        }}
      />

      <FileActionsSheet
        visible={Boolean(actionsItem)}
        item={actionsItem}
        onClose={() => setActionsItem(null)}
        onOpenPress={() => {
          const target = actionsItem;
          setActionsItem(null);
          if (!target) return;
          if (target.kind === 'folder') {
            handleOpenFolder(target.name);
          } else {
            handleOpenPreview(target);
          }
        }}
        onDownloadPress={() => {
          const target = actionsItem;
          setActionsItem(null);
          if (target) setDownloadItem(target);
        }}
        onCopyLinkPress={() => {
          const target = actionsItem;
          setActionsItem(null);
          if (target) handleCopyLink(target);
        }}
        onSharePress={() => {
          const target = actionsItem;
          setActionsItem(null);
          if (target) handleShareLink(target);
        }}
        onDeletePress={() => {
          const target = actionsItem;
          setActionsItem(null);
          setDeleteItem(target);
        }}
      />

      <DownloadModal
        visible={Boolean(downloadItem)}
        item={downloadItem}
        onClose={handleCloseDownload}
      />

      <DeleteConfirmModal
        visible={Boolean(deleteItem)}
        item={deleteItem}
        onClose={() => setDeleteItem(null)}
        onDeleted={(deleted) => {
          setDeleteItem(null);
          refresh();
          showToast(`Deleted "${deleted.name}"`);
        }}
      />

      <Toast message={toastMessage} />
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    flexShrink: 0,
  },
  newFolderBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  uploadHeaderBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  segmentTab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
  },
  clearBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    flexGrow: 1,
  },
  stateCard: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateIconBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTextWrap: {
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
