import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../hooks/useTheme';
import { listFiles } from '../services/fileService';
import { uploadSingleFile } from '../services/uploadService';
import { markFilesRefreshNeeded } from '../services/uploadEvents';
import { AuthError, NetworkError } from '../services/api';
import { buildStorageKey } from '../utils/folderName';
import { UploadFileRow } from '../components/UploadFileRow';
import { ConfirmLeaveModal } from '../components/ConfirmLeaveModal';

function toFriendlyUploadError(err) {
  if (err instanceof NetworkError) {
    return 'No internet connection';
  }
  const msg = String(err?.message || '');
  if (!msg) return 'Upload failed';
  if (msg.toLowerCase().includes('network')) {
    return 'Network error';
  }
  return msg;
}

function cleanUploadName(name = '') {
  return String(name).replace(/[^\w.\- ]/g, '_').trim();
}

export default function UploadScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { colors, fonts, typography, spacing, radius } = useTheme();

  const initialSpace = params.space === 'private' ? 'private' : 'public';
  const allowSpacePick = params.allowSpacePick === '1';
  const path = allowSpacePick
    ? ''
    : typeof params.path === 'string'
      ? params.path
      : '';

  const [space, setSpace] = useState(initialSpace);
  const [items, setItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [existingNames, setExistingNames] = useState(() => new Set());
  const [confirmLeaveVisible, setConfirmLeaveVisible] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const isUploadingRef = useRef(false);
  const activeTaskRef = useRef(null);
  const leavingRef = useRef(false);
  const allowLeaveRef = useRef(false);
  const promptOpenRef = useRef(false);
  const leaveActionRef = useRef(null);
  const isMountedRef = useRef(true);

  // Load destination listing to detect duplicate names ("Will replace existing file")
  useEffect(() => {
    let active = true;
    async function loadExisting() {
      try {
        const res = await listFiles({ space, path });
        if (!active) return;
        setExistingNames(new Set(res.files.map((f) => f.name)));
      } catch {
        // Non-blocking: duplicate hint is optional if listing fails
      }
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [space, path]);

  const hasActiveUpload = useCallback(() => {
    if (allowLeaveRef.current) return false;
    if (isUploadingRef.current) return true;
    return itemsRef.current.some((it) => it.status === 'uploading');
  }, []);

  const handleCancelLeave = useCallback(() => {
    promptOpenRef.current = false;
    leaveActionRef.current = null;
    setConfirmLeaveVisible(false);
  }, []);

  const handleConfirmLeave = useCallback(() => {
    const proceedLeave = leaveActionRef.current;
    promptOpenRef.current = false;
    leaveActionRef.current = null;
    setConfirmLeaveVisible(false);

    leavingRef.current = true;
    allowLeaveRef.current = true;
    isUploadingRef.current = false;
    activeTaskRef.current?.cancelAsync?.().catch(() => {});
    setItems((prev) => {
      const next = prev.map((it) =>
        it.status === 'uploading' || it.status === 'queued'
          ? { ...it, status: 'queued', progress: 0, error: null }
          : it
      );
      itemsRef.current = next;
      return next;
    });

    if (proceedLeave) {
      proceedLeave();
    }
  }, []);

  // Auto-close the leave prompt if uploads finish while it is open
  useEffect(() => {
    if (confirmLeaveVisible && !isUploading) {
      handleCancelLeave();
    }
  }, [confirmLeaveVisible, isUploading, handleCancelLeave]);

  const confirmLeave = useCallback((proceedLeave) => {
    if (promptOpenRef.current) return;
    promptOpenRef.current = true;
    leaveActionRef.current = proceedLeave;
    setConfirmLeaveVisible(true);
  }, []);

  const handleBackPress = useCallback(() => {
    if (!hasActiveUpload()) {
      allowLeaveRef.current = true;
      router.back();
      return;
    }
    confirmLeave(() => router.back());
  }, [confirmLeave, hasActiveUpload, router]);

  // Guard Android hardware Back button (since root uses <Slot />, beforeRemove alone may not intercept it)
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (promptOpenRef.current) {
            handleCancelLeave();
            return true;
          }
          if (!hasActiveUpload()) {
            return false;
          }
          confirmLeave(() => router.back());
          return true;
        }
      );
      return () => subscription.remove();
    }, [confirmLeave, handleCancelLeave, hasActiveUpload, router])
  );

  // Abort any active upload on unmount without opening modals or updating state
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      leavingRef.current = true;
      allowLeaveRef.current = true;
      isUploadingRef.current = false;
      try {
        activeTaskRef.current?.cancelAsync?.();
      } catch {
        // Ignore abort errors on unmount
      }
      activeTaskRef.current = null;
    };
  }, []);

  // Guard any other navigation removal (e.g. gestures or programmatic back)
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasActiveUpload()) {
        return;
      }

      e.preventDefault();
      confirmLeave(() => navigation.dispatch(e.data.action));
    });

    return unsubscribe;
  }, [confirmLeave, hasActiveUpload, navigation]);

  const updateItem = useCallback((id, patch) => {
    setItems((prev) => {
      const next = prev.map((it) => (it.id === id ? { ...it, ...patch } : it));
      itemsRef.current = next;
      return next;
    });
  }, []);

  const appendSelectedAssets = useCallback((newAssets) => {
    if (!newAssets.length) return;
    setItems((prev) => {
      const next = [...prev, ...newAssets];
      itemsRef.current = next;
      return next;
    });
  }, []);

  async function handleSelectFiles() {
    if (isUploading) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !Array.isArray(result.assets)) return;

      const stamp = Date.now();
      const picked = result.assets.map((asset, idx) => ({
        id: `doc_${stamp}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        uri: asset.uri,
        name: asset.name || `file_${stamp}_${idx + 1}`,
        size: typeof asset.size === 'number' ? asset.size : 0,
        mimeType: asset.mimeType || 'application/octet-stream',
        status: 'queued',
        progress: 0,
        error: null,
      }));
      appendSelectedAssets(picked);
    } catch {
      Alert.alert('Unable to select files', 'Please try again.');
    }
  }

  async function handleSelectPhotos() {
    if (isUploading) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
      });
      if (result.canceled || !Array.isArray(result.assets)) return;

      const stamp = Date.now();
      const picked = await Promise.all(
        result.assets.map(async (asset, idx) => {
          let size = typeof asset.fileSize === 'number' ? asset.fileSize : 0;
          if (!size && asset.uri) {
            try {
              const info = await FileSystem.getInfoAsync(asset.uri);
              if (info.exists && typeof info.size === 'number') {
                size = info.size;
              }
            } catch {
              // ignore size lookup failure
            }
          }

          const isVideo =
            asset.type === 'video' ||
            String(asset.mimeType || '').startsWith('video/');
          const prefix = isVideo ? 'VID' : 'IMG';
          const ext = isVideo ? 'mp4' : 'jpg';
          const fallbackName =
            result.assets.length > 1
              ? `${prefix}_${stamp}_${idx + 1}.${ext}`
              : `${prefix}_${stamp}.${ext}`;

          return {
            id: `img_${stamp}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
            uri: asset.uri,
            name: asset.fileName || fallbackName,
            size,
            mimeType: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
            status: 'queued',
            progress: 0,
            error: null,
          };
        })
      );

      appendSelectedAssets(picked);
    } catch {
      Alert.alert(
        'Unable to open photos',
        'Please check photo library permissions and try again.'
      );
    }
  }

  const processQueue = useCallback(async () => {
    if (isUploadingRef.current) return;

    isUploadingRef.current = true;
    setIsUploading(true);
    leavingRef.current = false;

    try {
      while (!leavingRef.current) {
        const nextItem = itemsRef.current.find((it) => it.status === 'queued');
        if (!nextItem) break;

        updateItem(nextItem.id, {
          status: 'uploading',
          progress: 0,
          error: null,
        });

        try {
          await uploadSingleFile({
            space,
            path,
            file: nextItem,
            onProgress: (pct) => {
              if (!leavingRef.current) {
                updateItem(nextItem.id, { progress: pct });
              }
            },
            onTaskCreated: (task) => {
              activeTaskRef.current = task;
            },
          });

          activeTaskRef.current = null;
          markFilesRefreshNeeded();
          if (!isMountedRef.current) break;
          setExistingNames((prev) => {
            const next = new Set(prev);
            next.add(nextItem.name);
            return next;
          });
          updateItem(nextItem.id, {
            status: 'done',
            progress: 100,
            error: null,
          });
        } catch (err) {
          activeTaskRef.current = null;

          if (!isMountedRef.current) {
            break;
          }

          if (err instanceof AuthError) {
            allowLeaveRef.current = true;
            break;
          }

          if (leavingRef.current) {
            break;
          }

          updateItem(nextItem.id, {
            status: 'failed',
            error: toFriendlyUploadError(err),
          });
        }
      }
    } finally {
      activeTaskRef.current = null;
      isUploadingRef.current = false;
      if (isMountedRef.current) {
        setIsUploading(false);
      }
    }
  }, [path, space, updateItem]);

  function handleRetryItem(id) {
    updateItem(id, { status: 'queued', progress: 0, error: null });
    if (!isUploadingRef.current) {
      processQueue();
    }
  }

  function handleRetryAllFailed() {
    setItems((prev) => {
      const next = prev.map((it) =>
        it.status === 'failed'
          ? { ...it, status: 'queued', progress: 0, error: null }
          : it
      );
      itemsRef.current = next;
      return next;
    });
    if (!isUploadingRef.current) {
      processQueue();
    }
  }

  async function handleRemoveItem(id) {
    if (isUploadingRef.current) return;
    const removed = itemsRef.current.find((it) => it.id === id);
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      itemsRef.current = next;
      return next;
    });
    if (removed?.uri) {
      try {
        await FileSystem.deleteAsync(removed.uri, { idempotent: true });
      } catch {
        // Ignore cleanup errors for picker cache files
      }
    }
  }

  const counts = useMemo(() => {
    let queued = 0;
    let uploading = 0;
    let done = 0;
    let failed = 0;
    for (const it of items) {
      if (it.status === 'queued') queued += 1;
      else if (it.status === 'uploading') uploading += 1;
      else if (it.status === 'done') done += 1;
      else if (it.status === 'failed') failed += 1;
    }
    return { queued, uploading, done, failed };
  }, [items]);

  const isPrivate = space === 'private';
  const destinationLabel = `/${buildStorageKey(space, path)}`;

  let overallStatusText = 'Select files to upload';
  if (items.length > 0) {
    if (isUploading) {
      overallStatusText = 'Uploading...';
    } else if (counts.failed > 0) {
      overallStatusText = `${counts.failed} ${counts.failed === 1 ? 'file' : 'files'} failed`;
    } else if (counts.queued === 0 && counts.done > 0) {
      overallStatusText = 'All uploads complete';
    } else {
      overallStatusText = 'Ready to upload';
    }
  }

  let primaryBtnLabel = 'Select files to upload';
  let primaryBtnDisabled = true;
  let primaryBtnAction = null;

  if (isUploading) {
    primaryBtnLabel = 'Uploading...';
    primaryBtnDisabled = true;
  } else if (counts.queued > 0) {
    primaryBtnLabel = `Upload ${counts.queued} ${counts.queued === 1 ? 'file' : 'files'}`;
    primaryBtnDisabled = false;
    primaryBtnAction = processQueue;
  } else if (counts.failed > 0) {
    primaryBtnLabel = `Retry ${counts.failed} failed`;
    primaryBtnDisabled = false;
    primaryBtnAction = handleRetryAllFailed;
  } else if (counts.done > 0) {
    primaryBtnLabel = 'Done';
    primaryBtnDisabled = false;
    primaryBtnAction = () => router.back();
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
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
        <View style={[styles.headerLeft, { gap: spacing.sm }]}>
          <Pressable
            onPress={handleBackPress}
            accessibilityRole="button"
            accessibilityLabel="Back"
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
          <Text style={[typography.headlineMd, { color: colors.text }]}>
            Upload Files
          </Text>
        </View>

        <View
          style={[
            styles.badge,
            {
              backgroundColor: isPrivate
                ? colors.accentContainer
                : colors.secondaryContainer,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.sm,
              paddingVertical: 2,
            },
          ]}
        >
          <Text
            style={[
              typography.monoSm,
              {
                color: isPrivate
                  ? colors.onAccentContainer
                  : colors.onSecondaryContainer,
              },
            ]}
          >
            {isPrivate ? 'PRIVATE' : 'PUBLIC'}
          </Text>
        </View>
      </View>

      {/* Main Content */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.lg,
            gap: spacing.md,
          },
        ]}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg }}>
            {/* Destination Card */}
            <View
              style={[
                styles.destCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: spacing.md,
                },
              ]}
            >
              <View style={[styles.destRow, { gap: spacing.sm }]}>
                <MaterialIcons
                  name="folder"
                  size={20}
                  color={colors.secondary}
                />
                <View style={styles.destTextCol}>
                  <Text
                    style={[typography.labelMd, { color: colors.textSecondary }]}
                  >
                    Destination folder
                  </Text>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="middle"
                    style={[typography.monoMd, { color: colors.text }]}
                  >
                    {destinationLabel}
                  </Text>
                </View>
              </View>

              {allowSpacePick ? (
                <View
                  style={[
                    styles.spaceSwitch,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                      padding: spacing.xs,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => !isUploading && setSpace('public')}
                    disabled={isUploading}
                    style={[
                      styles.spaceTab,
                      {
                        borderRadius: radius.sm,
                        backgroundColor: !isPrivate ? colors.card : 'transparent',
                        borderColor: !isPrivate ? colors.border : 'transparent',
                        borderWidth: !isPrivate ? 1 : 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.labelMd,
                        {
                          color: !isPrivate ? colors.text : colors.textSecondary,
                          fontFamily: !isPrivate
                            ? fonts.bodySemiBold
                            : fonts.bodyMedium,
                        },
                      ]}
                    >
                      Public Root
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => !isUploading && setSpace('private')}
                    disabled={isUploading}
                    style={[
                      styles.spaceTab,
                      {
                        borderRadius: radius.sm,
                        backgroundColor: isPrivate ? colors.card : 'transparent',
                        borderColor: isPrivate ? colors.border : 'transparent',
                        borderWidth: isPrivate ? 1 : 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.labelMd,
                        {
                          color: isPrivate ? colors.text : colors.textSecondary,
                          fontFamily: isPrivate
                            ? fonts.bodySemiBold
                            : fonts.bodyMedium,
                        },
                      ]}
                    >
                      Private Root
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Select Files & Select Photos */}
            <View style={[styles.pickerGrid, { gap: spacing.sm }]}>
              <Pressable
                onPress={handleSelectFiles}
                disabled={isUploading}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.pickerBtn,
                  {
                    backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    gap: spacing.xs,
                    opacity: isUploading ? 0.5 : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name="attach-file"
                  size={24}
                  color={colors.accent}
                />
                <Text style={[typography.labelLg, { color: colors.text }]}>
                  Select Files
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSelectPhotos}
                disabled={isUploading}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.pickerBtn,
                  {
                    backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    gap: spacing.xs,
                    opacity: isUploading ? 0.5 : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name="photo-library"
                  size={24}
                  color={colors.secondary}
                />
                <Text style={[typography.labelLg, { color: colors.text }]}>
                  Select Photos
                </Text>
              </Pressable>
            </View>

            {/* Selected Files Header */}
            <View style={styles.sectionHeader}>
              <Text
                style={[typography.labelMd, { color: colors.textSecondary }]}
              >
                Selected Files ({items.length})
              </Text>
              <Text
                style={[
                  typography.monoSm,
                  {
                    color:
                      counts.failed > 0
                        ? colors.error
                        : counts.done > 0 && counts.queued === 0
                          ? colors.secondary
                          : colors.textSecondary,
                  },
                ]}
              >
                {overallStatusText}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.xl,
                gap: spacing.xs,
              },
            ]}
          >
            <Text style={[typography.bodyMd, { color: colors.textSecondary }]}>
              No files selected yet.
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary }]}>
              Tap Select Files or Select Photos above to queue items.
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === items.length - 1;
          return (
            <View
              style={{
                backgroundColor: colors.card,
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: colors.border,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: isLast ? 1 : 0,
                borderTopLeftRadius: isFirst ? radius.md : 0,
                borderTopRightRadius: isFirst ? radius.md : 0,
                borderBottomLeftRadius: isLast ? radius.md : 0,
                borderBottomRightRadius: isLast ? radius.md : 0,
                overflow: 'hidden',
              }}
            >
              <UploadFileRow
                item={item}
                cleanedName={cleanUploadName(item.name)}
                willReplace={existingNames.has(cleanUploadName(item.name))}
                showDivider={!isLast}
                disableRemove={isUploading}
                onRemove={() => handleRemoveItem(item.id)}
                onRetry={() => handleRetryItem(item.id)}
              />
            </View>
          );
        }}
      />

      {/* Primary Upload Button */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <Pressable
          onPress={primaryBtnAction}
          disabled={primaryBtnDisabled}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.uploadBtn,
            {
              backgroundColor: primaryBtnDisabled
                ? colors.surfaceSubtle
                : colors.accent,
              borderRadius: radius.md,
              gap: spacing.sm,
              opacity: pressed && !primaryBtnDisabled ? 0.85 : 1,
            },
          ]}
        >
          {isUploading ? (
            <ActivityIndicator size="small" color={colors.textSecondary} />
          ) : (
            <MaterialIcons
              name={
                counts.queued === 0 && counts.failed === 0 && counts.done > 0
                  ? 'check'
                  : 'cloud-upload'
              }
              size={20}
              color={primaryBtnDisabled ? colors.textSecondary : colors.onAccent}
            />
          )}
          <Text
            style={[
              typography.labelLg,
              {
                color: primaryBtnDisabled
                  ? colors.textSecondary
                  : colors.onAccent,
              },
            ]}
          >
            {primaryBtnLabel}
          </Text>
        </Pressable>
      </View>
      <ConfirmLeaveModal
        visible={confirmLeaveVisible}
        title="Stop uploading?"
        message="An upload is still running. If you leave now, the current file will be cancelled and the rest will not be uploaded."
        cancelLabel="Keep uploading"
        confirmLabel="Stop and leave"
        onCancel={handleCancelLeave}
        onConfirm={handleConfirmLeave}
      />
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
  headerLeft: {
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
  badge: {
    flexShrink: 0,
  },
  listContent: {
    flexGrow: 1,
  },
  destCard: {
    borderWidth: 1,
  },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  destTextCol: {
    flex: 1,
    minWidth: 0,
  },
  spaceSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  spaceTab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerGrid: {
    flexDirection: 'row',
  },
  pickerBtn: {
    flex: 1,
    minHeight: 84,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyCard: {
    borderWidth: 1,
    alignItems: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
  uploadBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
