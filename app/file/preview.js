import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../hooks/useTheme';
import { getFileAccessUrl } from '../../services/fileService';
import { AuthError, NetworkError } from '../../services/api';
import { formatBytes } from '../../utils/formatBytes';
import { formatDate } from '../../utils/formatDate';
import { getPreviewKind } from '../../utils/fileTypes';
import { FileIcon } from '../../components/FileIcon';
import { DownloadModal } from '../../components/DownloadModal';
import { Toast } from '../../components/Toast';

const MAX_TEXT_PREVIEW_BYTES = 500 * 1024;

export default function FilePreviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors, typography, spacing, radius } = useTheme();

  const key = typeof params.key === 'string' ? params.key : '';
  const name =
    typeof params.name === 'string' && params.name
      ? params.name
      : key.split('/').pop() || 'File';
  const size = params.size ? Number(params.size) : 0;
  const date = typeof params.date === 'string' ? params.date : '';

  const isPrivate = key.startsWith('private/');
  const previewKind = getPreviewKind(name);

  const [imageUrl, setImageUrl] = useState(null);
  const [imageLoading, setImageLoading] = useState(previewKind === 'image');
  const [textContent, setTextContent] = useState('');
  const [textTruncated, setTextTruncated] = useState(false);
  const [isLoading, setIsLoading] = useState(previewKind !== 'other');
  const [errorMessage, setErrorMessage] = useState('');
  const [downloadVisible, setDownloadVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const toastTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2600);
  }, []);

  const loadPreview = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (!key) {
      setErrorMessage('Missing file key.');
      setIsLoading(false);
      return;
    }

    if (previewKind === 'other') {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const { link } = await getFileAccessUrl(key);
      if (controller.signal.aborted) return;

      if (previewKind === 'image') {
        setImageUrl(link);
        setImageLoading(true);
        setIsLoading(false);
        return;
      }

      if (previewKind === 'text') {
        const res = await fetch(link, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!res.ok) {
          throw new Error(`Failed to load file (HTTP ${res.status})`);
        }
        const rawText = await res.text();
        if (controller.signal.aborted) return;
        if (rawText.length > MAX_TEXT_PREVIEW_BYTES) {
          setTextContent(rawText.slice(0, MAX_TEXT_PREVIEW_BYTES));
          setTextTruncated(true);
        } else {
          setTextContent(rawText);
          setTextTruncated(false);
        }
        setIsLoading(false);
      }
    } catch (err) {
      if (controller.signal.aborted || err?.name === 'AbortError') {
        return;
      }
      if (err instanceof AuthError) {
        return;
      }
      if (err instanceof NetworkError) {
        setErrorMessage('No internet connection. Check your connection and retry.');
      } else {
        setErrorMessage(err?.message || 'Unable to load preview.');
      }
      setIsLoading(false);
    }
  }, [key, previewKind]);

  useEffect(() => {
    loadPreview();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadPreview]);

  async function handleCopyLink() {
    try {
      const { link, isPrivate: privateLink } = await getFileAccessUrl(key);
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
          : 'Unable to copy link'
      );
    }
  }

  async function handleShareLink() {
    try {
      const { link, isPrivate: privateLink } = await getFileAccessUrl(key);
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

  const downloadItem = useMemo(() => ({ key, name }), [key, name]);
  const handleCloseDownload = useCallback(() => {
    setDownloadVisible(false);
  }, []);

  const formattedSize = size > 0 ? formatBytes(size) : '';
  const formattedDate = date ? formatDate(date) : '';
  const headerMeta = [formattedSize, isPrivate ? 'Private' : 'Public']
    .filter(Boolean)
    .join(' · ');
  const cardMeta = [formattedSize, formattedDate].filter(Boolean).join(' · ');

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
            gap: spacing.sm,
          },
        ]}
      >
        <View style={[styles.headerLeft, { gap: spacing.sm }]}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back to files"
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialIcons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={styles.titleCol}>
            <Text
              numberOfLines={1}
              ellipsizeMode="middle"
              style={[typography.titleMd, { color: colors.text }]}
            >
              {name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                typography.monoSm,
                {
                  color: colors.textSecondary,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {headerMeta}
            </Text>
          </View>
        </View>

        <View style={[styles.headerActions, { gap: spacing.xs }]}>
          <Pressable
            onPress={() => setDownloadVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Download file"
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialIcons name="download" size={20} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={handleCopyLink}
            accessibilityRole="button"
            accessibilityLabel="Copy link"
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialIcons name="link" size={20} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={handleShareLink}
            accessibilityRole="button"
            accessibilityLabel="Share link"
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? colors.surfaceSubtle : colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <MaterialIcons name="share" size={20} color={colors.text} />
          </Pressable>
        </View>
      </View>

      {/* Body */}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.pageX,
            paddingVertical: spacing.lg,
            gap: spacing.lg,
          },
        ]}
      >
        {isPrivate ? (
          <View
            style={[
              styles.expiryBanner,
              {
                backgroundColor: colors.accentContainer,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                gap: spacing.xs,
              },
            ]}
          >
            <MaterialIcons
              name="schedule"
              size={16}
              color={colors.onAccentContainer}
            />
            <Text style={[typography.monoSm, { color: colors.onAccentContainer }]}>
              Private access links · Expires in 24 hours
            </Text>
          </View>
        ) : null}

        {isLoading ? (
          <View
            style={[
              styles.stateCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                paddingVertical: spacing.xxl,
                gap: spacing.md,
              },
            ]}
          >
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[typography.bodySm, { color: colors.textSecondary }]}>
              Loading preview...
            </Text>
          </View>
        ) : errorMessage ? (
          <View
            style={[
              styles.stateCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.xl,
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
            <Text style={[typography.titleMd, { color: colors.text }]}>
              Unable to load preview
            </Text>
            <Text
              style={[
                typography.bodySm,
                styles.centeredText,
                { color: colors.textSecondary },
              ]}
            >
              {errorMessage}
            </Text>
            <Pressable
              onPress={loadPreview}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.accent,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.xl,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.labelLg, { color: colors.onAccent }]}>
                Retry
              </Text>
            </Pressable>
          </View>
        ) : previewKind === 'image' ? (
          <View style={{ gap: spacing.lg }}>
            <View
              style={[
                styles.imageCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.sm,
                },
              ]}
            >
              {imageUrl ? (
                <View style={styles.imageWrap}>
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    resizeMode="contain"
                    onLoadStart={() => setImageLoading(true)}
                    onLoadEnd={() => setImageLoading(false)}
                    onError={() => {
                      setImageLoading(false);
                      setErrorMessage('Could not load image.');
                    }}
                  />
                  {imageLoading ? (
                    <View style={styles.imageLoader}>
                      <ActivityIndicator size="large" color={colors.accent} />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View style={[styles.actionGrid, { gap: spacing.sm }]}>
              <Pressable
                onPress={() => setDownloadVisible(true)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.gridBtn,
                  {
                    backgroundColor: colors.accent,
                    borderRadius: radius.md,
                    gap: spacing.xs,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name="download"
                  size={20}
                  color={colors.onAccent}
                />
                <Text style={[typography.labelLg, { color: colors.onAccent }]}>
                  Download
                </Text>
              </Pressable>

              <Pressable
                onPress={handleShareLink}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.gridBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: radius.md,
                    gap: spacing.xs,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <MaterialIcons name="share" size={20} color={colors.text} />
                <Text style={[typography.labelLg, { color: colors.text }]}>
                  Share
                </Text>
              </Pressable>
            </View>
          </View>
        ) : previewKind === 'text' ? (
          <View
            style={[
              styles.textCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View
              style={[
                styles.textCardHeader,
                {
                  borderBottomColor: colors.border,
                  paddingBottom: spacing.sm,
                },
              ]}
            >
              <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
                {textTruncated ? 'First 500 KB' : 'UTF-8'}
              </Text>
              <Text
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[
                  typography.monoSm,
                  styles.keyText,
                  { color: colors.textSecondary },
                ]}
              >
                /{key}
              </Text>
            </View>

            <Text
              selectable
              style={[typography.monoMd, { color: colors.text }]}
            >
              {textContent || '(Empty file)'}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.unsupportedCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.xl,
                gap: spacing.md,
              },
            ]}
          >
            <FileIcon filename={name} />

            <View style={[styles.unsupportedTextCol, { gap: spacing.xs }]}>
              <Text
                numberOfLines={2}
                style={[
                  typography.headlineMd,
                  styles.centeredText,
                  { color: colors.text },
                ]}
              >
                {name}
              </Text>
              {cardMeta ? (
                <Text
                  style={[
                    typography.monoSm,
                    styles.centeredText,
                    {
                      color: colors.textSecondary,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {cardMeta}
                </Text>
              ) : null}
            </View>

            <Text
              style={[
                typography.bodySm,
                styles.centeredText,
                { color: colors.textSecondary },
              ]}
            >
              In-app preview is not available for this file type. Open it with an installed Android app.
            </Text>

            <Pressable
              onPress={() => setDownloadVisible(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.openBtn,
                {
                  backgroundColor: colors.accent,
                  borderRadius: radius.md,
                  gap: spacing.xs,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <MaterialIcons
                name="open-in-new"
                size={20}
                color={colors.onAccent}
              />
              <Text style={[typography.labelLg, { color: colors.onAccent }]}>
                Open
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <DownloadModal
        visible={downloadVisible}
        item={downloadItem}
        onClose={handleCloseDownload}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  content: {
    flexGrow: 1,
  },
  expiryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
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
  centeredText: {
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCard: {
    borderWidth: 1,
  },
  imageWrap: {
    width: '100%',
    height: 360,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageLoader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionGrid: {
    flexDirection: 'row',
  },
  gridBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCard: {
    borderWidth: 1,
  },
  textCardHeader: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  keyText: {
    flex: 1,
    textAlign: 'right',
  },
  unsupportedCard: {
    borderWidth: 1,
    alignItems: 'center',
  },
  unsupportedTextCol: {
    alignItems: 'center',
  },
  openBtn: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
});
