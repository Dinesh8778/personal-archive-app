import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { formatBytes } from '../utils/formatBytes';
import { FileIcon } from './FileIcon';

export function UploadFileRow({
  item,
  cleanedName,
  willReplace = false,
  onRetry,
  onRemove,
  disableRemove = false,
  showDivider = false,
}) {
  const { colors, fonts, typography, spacing, radius } = useTheme();
  const [errorExpanded, setErrorExpanded] = useState(false);

  const isUploading = item.status === 'uploading';
  const isDone = item.status === 'done';
  const isFailed = item.status === 'failed';

  let statusLabel = 'Queued';
  let statusColor = colors.textSecondary;
  if (isUploading) {
    statusLabel = `${item.progress ?? 0}%`;
    statusColor = colors.accent;
  } else if (isDone) {
    statusLabel = 'Done';
    statusColor = colors.secondary;
  } else if (isFailed) {
    statusLabel = 'Failed';
    statusColor = colors.error;
  }

  return (
    <View
      style={[
        styles.row,
        {
          padding: spacing.md,
          gap: spacing.sm,
          borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={[styles.topRow, { gap: spacing.sm }]}>
        <View style={[styles.leftGroup, { gap: spacing.md }]}>
          <FileIcon filename={item.name} />

          <View style={styles.textCol}>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                typography.bodyMd,
                { color: colors.text, fontFamily: fonts.bodyMedium },
              ]}
            >
              {item.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                typography.monoSm,
                {
                  color: colors.textSecondary,
                  marginTop: 2,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {typeof item.size === 'number' && item.size > 0
                ? formatBytes(item.size)
                : 'Size unknown'}
            </Text>
          </View>
        </View>

        <View style={[styles.rightGroup, { gap: spacing.xs }]}>
          <Text
            style={[
              typography.monoSm,
              {
                color: statusColor,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {statusLabel}
          </Text>

          {!isUploading && !disableRemove && onRemove ? (
            <Pressable
              onPress={onRemove}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.name}`}
              style={styles.removeBtn}
            >
              <MaterialIcons
                name="close"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {cleanedName && cleanedName !== item.name && !isDone ? (
        <View style={[styles.replaceRow, { gap: spacing.xs }]}>
          <MaterialIcons
            name="info-outline"
            size={14}
            color={colors.textSecondary}
          />
          <Text
            numberOfLines={1}
            ellipsizeMode="middle"
            style={[typography.bodySm, { color: colors.textSecondary, flex: 1 }]}
          >
            Will be saved as{' '}
            <Text style={[typography.monoSm, { color: colors.text }]}>
              {cleanedName}
            </Text>
          </Text>
        </View>
      ) : null}

      {willReplace && !isDone ? (
        <View style={[styles.replaceRow, { gap: spacing.xs }]}>
          <MaterialIcons
            name="info-outline"
            size={14}
            color={colors.accent}
          />
          <Text style={[typography.bodySm, { color: colors.accent }]}>
            Will replace existing file
          </Text>
        </View>
      ) : null}

      {isUploading || isDone || isFailed ? (
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: colors.surfaceSubtle,
              borderRadius: radius.full,
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${isDone ? 100 : item.progress ?? 0}%`,
                backgroundColor: isFailed
                  ? colors.error
                  : isDone
                    ? colors.secondary
                    : colors.accent,
              },
            ]}
          />
        </View>
      ) : null}

      {isFailed ? (
        <View style={[styles.failedFooter, { gap: spacing.sm }]}>
          <Pressable
            onPress={() => setErrorExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              errorExpanded ? 'Collapse error details' : 'Show full error details'
            }
            style={styles.errorText}
          >
            <Text
              numberOfLines={errorExpanded ? undefined : 2}
              style={[
                typography.bodySm,
                { color: colors.error },
              ]}
            >
              {item.error || 'Upload failed'}
            </Text>
          </Pressable>
          {onRetry ? (
            <Pressable
              onPress={onRetry}
              accessibilityRole="button"
              accessibilityLabel={`Retry ${item.name}`}
              style={({ pressed }) => [
                styles.retryBtn,
                {
                  backgroundColor: colors.errorContainer,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.labelMd, { color: colors.error }]}>
                Retry
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'column',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  removeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  failedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    flex: 1,
  },
  retryBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
