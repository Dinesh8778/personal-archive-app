import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { createFolder } from '../services/fileService';
import { AuthError, NetworkError } from '../services/api';
import { buildStorageKey, validateFolderName } from '../utils/folderName';

export function CreateFolderModal({
  visible,
  space,
  path,
  onClose,
  onCreated,
}) {
  const { colors, typography, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName('');
      setErrorMessage('');
      setIsSubmitting(false);
    }
  }, [visible]);

  const destinationPath = `/${buildStorageKey(space, path)}`;
  const validation = validateFolderName(name);
  const showSanitizedPreview =
    !errorMessage &&
    name.trim().length > 0 &&
    validation.valid &&
    validation.willDiffer;

  async function handleSubmit() {
    if (isSubmitting) return;

    const check = validateFolderName(name);
    if (!check.valid) {
      setErrorMessage(check.error);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      await createFolder({
        space,
        path,
        name: check.trimmed,
      });
      onCreated(check.sanitized);
    } catch (err) {
      if (err instanceof AuthError) {
        onClose();
        return;
      }
      if (err instanceof NetworkError) {
        setErrorMessage('No internet connection. Please check your network and try again.');
      } else {
        setErrorMessage(err?.message || 'Unable to create folder. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={styles.scrim}
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
          accessibilityLabel="Close create folder dialog"
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              paddingBottom: Math.max(insets.bottom, spacing.lg),
            },
          ]}
        >
          {/* Handle */}
          <View style={[styles.handleWrap, { paddingTop: spacing.sm, paddingBottom: spacing.xs }]}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.border, borderRadius: radius.full },
              ]}
            />
          </View>

          {/* Header */}
          <View
            style={[
              styles.header,
              {
                borderBottomColor: colors.border,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              },
            ]}
          >
            <View style={[styles.headerTitleRow, { gap: spacing.sm }]}>
              <MaterialIcons
                name="create-new-folder"
                size={24}
                color={colors.secondary}
              />
              <Text style={[typography.titleMd, { color: colors.text }]}>
                Create Folder
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  borderRadius: radius.sm,
                  backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
                  opacity: isSubmitting ? 0.5 : 1,
                },
              ]}
            >
              <MaterialIcons
                name="close"
                size={20}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          {/* Body */}
          <View style={{ padding: spacing.lg, gap: spacing.lg }}>
            {/* Destination */}
            <View
              style={[
                styles.destRow,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  gap: spacing.sm,
                },
              ]}
            >
              <Text style={[typography.labelMd, { color: colors.textSecondary }]}>
                Destination
              </Text>
              <Text
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[
                  typography.monoSm,
                  styles.destValue,
                  { color: colors.text },
                ]}
              >
                {destinationPath}
              </Text>
            </View>

            {/* Folder Name Input */}
            <View style={{ gap: spacing.xs }}>
              <Text style={[typography.labelMd, { color: colors.text }]}>
                Folder name
              </Text>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="e.g. Degrees & Transcripts"
                placeholderTextColor={colors.textSecondary}
                autoFocus
                editable={!isSubmitting}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  typography.bodyMd,
                  {
                    backgroundColor: colors.surface,
                    borderColor: errorMessage ? colors.error : colors.border,
                    borderRadius: radius.md,
                    color: colors.text,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                  },
                ]}
              />

              {errorMessage ? (
                <View style={[styles.feedbackRow, { gap: spacing.xs, paddingTop: spacing.xs }]}>
                  <MaterialIcons name="error" size={16} color={colors.error} />
                  <Text style={[typography.bodySm, styles.feedbackText, { color: colors.error }]}>
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              {showSanitizedPreview ? (
                <View style={[styles.feedbackRow, { gap: spacing.xs, paddingTop: spacing.xs }]}>
                  <MaterialIcons
                    name="info-outline"
                    size={16}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.bodySm,
                      styles.feedbackText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Will be saved as{' '}
                    <Text style={[typography.monoSm, { color: colors.text }]}>
                      {validation.sanitized}
                    </Text>
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Actions */}
            <View style={[styles.actionsRow, { gap: spacing.sm }]}>
              <Pressable
                onPress={onClose}
                disabled={isSubmitting}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.btn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderRadius: radius.md,
                    opacity: isSubmitting ? 0.5 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[typography.labelLg, { color: colors.text }]}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.btn,
                  {
                    backgroundColor: colors.accent,
                    borderRadius: radius.md,
                    opacity: isSubmitting ? 0.75 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Text style={[typography.labelLg, { color: colors.onAccent }]}>
                    Create
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  sheet: {
    borderTopWidth: 1,
    elevation: 16,
  },
  handleWrap: {
    alignItems: 'center',
  },
  handle: {
    width: 36,
    height: 4,
  },
  header: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destRow: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  destValue: {
    flex: 1,
    textAlign: 'right',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackText: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  btn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
