import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { formatBytes } from '../utils/formatBytes';
import { formatDate } from '../utils/formatDate';
import { FileIcon } from './FileIcon';

export function FolderRow({ name, onPress, onLongPress, showDivider = false }) {
  const { colors, fonts, typography, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={`Open folder ${name}`}
      style={({ pressed }) => [
        styles.row,
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          gap: spacing.md,
          backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
          borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.iconSlot}>
        <MaterialIcons name="folder" size={26} color={colors.secondary} />
      </View>

      <View style={styles.textWrap}>
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            typography.bodyMd,
            {
              color: colors.text,
              fontFamily: fonts.bodyMedium,
            },
          ]}
        >
          {name}
        </Text>
      </View>

      <MaterialIcons
        name="chevron-right"
        size={20}
        color={colors.textSecondary}
      />
    </Pressable>
  );
}

export function FileRow({
  file,
  onPress,
  onMorePress,
  onLongPress,
  showDivider = false,
}) {
  const { colors, fonts, typography, spacing, radius } = useTheme();

  const formattedSize = formatBytes(file.size);
  const formattedDate = formatDate(file.date);
  const metaText = formattedDate
    ? `${formattedSize} · ${formattedDate}`
    : formattedSize;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={({ pressed }) => [
        styles.row,
        {
          paddingLeft: spacing.lg,
          paddingRight: spacing.sm,
          paddingVertical: spacing.sm,
          gap: spacing.sm,
          backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
          borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={[styles.fileMain, { gap: spacing.md }]}>
        <View style={styles.iconSlot}>
          <FileIcon filename={file.name} />
        </View>

        <View style={styles.textWrap}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              typography.bodyMd,
              {
                color: colors.text,
                fontFamily: fonts.bodyMedium,
              },
            ]}
          >
            {file.name}
          </Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              typography.monoSm,
              {
                color: colors.textSecondary,
                marginTop: 2,
                fontVariant: ['tabular-nums'],
              },
            ]}
          >
            {metaText}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onMorePress}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={`Actions for ${file.name}`}
        style={({ pressed }) => [
          styles.moreBtn,
          {
            borderRadius: radius.sm,
            backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
          },
        ]}
      >
        <MaterialIcons name="more-vert" size={20} color={colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSlot: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  moreBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
