import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { deleteItem } from '../services/fileService';
import { AuthError, NetworkError } from '../services/api';

export function DeleteConfirmModal({ visible, item, onClose, onDeleted }) {
  const { colors, typography, spacing, radius } = useTheme();

  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (visible) {
      setIsDeleting(false);
      setErrorMessage('');
    }
  }, [visible, item]);

  if (!item) return null;

  const isFolder = item.kind === 'folder';

  async function handleConfirmDelete() {
    if (isDeleting) return;
    setIsDeleting(true);
    setErrorMessage('');

    try {
      await deleteItem({
        key: item.key,
        folder: isFolder,
      });
      onDeleted(item);
    } catch (err) {
      if (err instanceof AuthError) {
        onClose();
        return;
      }
      if (err instanceof NetworkError) {
        setErrorMessage('No internet connection. Please check your network and try again.');
      } else {
        setErrorMessage(err?.message || 'Unable to delete item. Please try again.');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isDeleting) onClose();
      }}
    >
      <View style={[styles.root, { paddingHorizontal: spacing.pageX }]}>
        <Pressable
          style={styles.scrim}
          onPress={() => {
            if (!isDeleting) onClose();
          }}
          accessibilityLabel="Close delete confirmation"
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
                  backgroundColor: colors.errorContainer,
                  borderRadius: radius.md,
                },
              ]}
            >
              <MaterialIcons name="warning" size={24} color={colors.error} />
            </View>

            <View style={[styles.titleCol, { gap: spacing.xs }]}>
              <Text style={[typography.headlineMd, { color: colors.text }]}>
                {isFolder ? 'Delete Folder?' : 'Delete File?'}
              </Text>
              <View
                style={[
                  styles.namePill,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                  },
                ]}
              >
                <Text
                  numberOfLines={2}
                  style={[typography.monoMd, { color: colors.text }]}
                >
                  {item.name}
                </Text>
              </View>
            </View>
          </View>

          <Text style={[typography.bodyMd, { color: colors.textSecondary }]}>
            {isFolder
              ? 'This folder and everything inside it will be permanently deleted from your Personal Archive. This action cannot be undone.'
              : 'This file will be permanently deleted from your Personal Archive and Backblaze B2 storage. This action cannot be undone.'}
          </Text>

          {errorMessage ? (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: colors.errorContainer,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  gap: spacing.xs,
                },
              ]}
            >
              <MaterialIcons name="error" size={16} color={colors.error} />
              <Text
                style={[
                  typography.bodySm,
                  styles.errorText,
                  { color: colors.onErrorContainer },
                ]}
              >
                {errorMessage}
              </Text>
            </View>
          ) : null}

          <View style={[styles.actionsRow, { gap: spacing.sm, paddingTop: spacing.xs }]}>
            <Pressable
              onPress={onClose}
              disabled={isDeleting}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  opacity: isDeleting ? 0.5 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.labelLg, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={handleConfirmDelete}
              disabled={isDeleting}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.error,
                  borderRadius: radius.md,
                  gap: spacing.xs,
                  opacity: isDeleting ? 0.75 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={colors.onError} />
              ) : (
                <>
                  <MaterialIcons name="delete" size={18} color={colors.onError} />
                  <Text style={[typography.labelLg, { color: colors.onError }]}>
                    Delete
                  </Text>
                </>
              )}
            </Pressable>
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
    alignItems: 'flex-start',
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
  namePill: {
    borderWidth: 1,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  btn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
