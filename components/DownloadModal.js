import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { downloadAndShareFile } from '../services/downloadService';
import { AuthError, NetworkError } from '../services/api';

export function DownloadModal({ visible, item, onClose }) {
  const { colors, typography, spacing, radius } = useTheme();
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const resumableRef = useRef(null);
  const cancelledRef = useRef(false);

  const startDownload = useCallback(async () => {
    if (!item) return;

    cancelledRef.current = false;
    setIsDownloading(true);
    setProgress(0);
    setErrorMessage('');

    try {
      await downloadAndShareFile({
        key: item.key,
        name: item.name,
        onProgress: (pct) => {
          if (!cancelledRef.current) {
            setProgress(pct);
          }
        },
        onResumableCreated: (resumable) => {
          resumableRef.current = resumable;
        },
      });

      if (!cancelledRef.current) {
        onClose();
      }
    } catch (err) {
      if (cancelledRef.current) return;
      if (err instanceof AuthError) {
        onClose();
        return;
      }
      if (err instanceof NetworkError) {
        setErrorMessage('No internet connection. Please check your network and retry.');
      } else {
        setErrorMessage(err?.message || 'Download failed. Please try again.');
      }
    } finally {
      resumableRef.current = null;
      if (!cancelledRef.current) {
        setIsDownloading(false);
      }
    }
  }, [item, onClose]);

  useEffect(() => {
    if (visible && item) {
      startDownload();
    }
    return () => {
      cancelledRef.current = true;
      resumableRef.current?.pauseAsync?.().catch(() => {});
      resumableRef.current = null;
    };
  }, [visible, item, startDownload]);

  function handleCancel() {
    cancelledRef.current = true;
    resumableRef.current?.pauseAsync?.().catch(() => {});
    resumableRef.current = null;
    onClose();
  }

  if (!item) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={[styles.root, { paddingHorizontal: spacing.pageX }]}>
        <Pressable
          style={styles.scrim}
          onPress={handleCancel}
          accessibilityLabel="Cancel download"
        />

        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.xl,
              gap: spacing.lg,
            },
          ]}
        >
          <View style={[styles.headerRow, { gap: spacing.md }]}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: errorMessage
                    ? colors.errorContainer
                    : colors.accentContainer,
                  borderRadius: radius.md,
                },
              ]}
            >
              <MaterialIcons
                name={errorMessage ? 'cloud-off' : 'download'}
                size={24}
                color={errorMessage ? colors.error : colors.accent}
              />
            </View>

            <View style={styles.titleCol}>
              <Text style={[typography.titleMd, { color: colors.text }]}>
                {errorMessage ? 'Download failed' : 'Downloading file'}
              </Text>
              <Text
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[typography.monoSm, { color: colors.textSecondary, marginTop: 2 }]}
              >
                {item.name}
              </Text>
            </View>
          </View>

          {!errorMessage ? (
            <View style={{ gap: spacing.xs }}>
              <View
                style={[
                  styles.track,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${progress}%`,
                      backgroundColor: colors.accent,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  typography.monoSm,
                  {
                    color: colors.textSecondary,
                    textAlign: 'right',
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {progress}%
              </Text>
            </View>
          ) : (
            <Text style={[typography.bodySm, { color: colors.error }]}>
              {errorMessage}
            </Text>
          )}

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Pressable
              onPress={handleCancel}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.labelLg, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>

            {errorMessage && !isDownloading ? (
              <Pressable
                onPress={startDownload}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.btn,
                  {
                    backgroundColor: colors.accent,
                    borderRadius: radius.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.labelLg, { color: colors.onAccent }]}>
                  Retry
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    elevation: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  track: {
    width: '100%',
    height: 6,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  actionsRow: {
    flexDirection: 'row',
  },
  btn: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
