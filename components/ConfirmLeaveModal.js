import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

export function ConfirmLeaveModal({
  visible,
  title,
  message,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}) {
  const { colors, typography, spacing, radius } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={[styles.root, { paddingHorizontal: spacing.pageX }]}>
        <Pressable
          style={styles.scrim}
          onPress={onCancel}
          accessibilityLabel={cancelLabel}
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

            <View style={styles.titleCol}>
              <Text style={[typography.headlineMd, { color: colors.text }]}>
                {title}
              </Text>
            </View>
          </View>

          <Text style={[typography.bodyMd, { color: colors.textSecondary }]}>
            {message}
          </Text>

          <View
            style={[
              styles.actionsRow,
              { gap: spacing.sm, paddingTop: spacing.xs },
            ]}
          >
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[typography.labelLg, { color: colors.text }]}
              >
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: colors.error,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[typography.labelLg, { color: colors.onError }]}
              >
                {confirmLabel}
              </Text>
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
