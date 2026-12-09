import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { formatBytes } from '../utils/formatBytes';
import { FileIcon } from './FileIcon';

const DISMISS_DRAG_PX = 80;
const DISMISS_VELOCITY = 0.8;

export function FileActionsSheet({
  visible,
  item,
  onClose,
  onOpenPress,
  onDownloadPress,
  onCopyLinkPress,
  onSharePress,
  onDeletePress,
}) {
  const { colors, fonts, typography, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();

  const translateY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
    }
  }, [visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dy > 6 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (_, gestureState) => {
        translateY.setValue(Math.max(0, gestureState.dy));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (
          gestureState.dy > DISMISS_DRAG_PX ||
          gestureState.vy > DISMISS_VELOCITY
        ) {
          Animated.timing(translateY, {
            toValue: 400,
            duration: 160,
            useNativeDriver: true,
          }).start(() => {
            onCloseRef.current?.();
          });
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  if (!item) return null;

  const isFolder = item.kind === 'folder';
  const isPrivate = String(item.key || '').startsWith('private/');
  const subtitle = isFolder
    ? `Folder · /${item.key}`
    : `${formatBytes(item.size)} · /${item.key}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Full-screen dimmed background */}
        <View style={styles.scrim} pointerEvents="none" />

        {/* Tap-to-close layer covering the dimmed area above the sheet */}
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close actions sheet"
        />

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              paddingBottom: Math.max(insets.bottom, spacing.lg),
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Draggable Handle + Header */}
          <View {...panResponder.panHandlers}>
            {/* Drag Handle */}
            <View
              style={[
                styles.handleWrap,
                { paddingTop: spacing.sm, paddingBottom: spacing.xs },
              ]}
            >
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.border, borderRadius: radius.full },
                ]}
              />
            </View>

            {/* Selected Item Header */}
            <View
              style={[
                styles.header,
                {
                  borderBottomColor: colors.border,
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                },
              ]}
            >
              <View style={[styles.headerLeft, { gap: spacing.md }]}>
                {isFolder ? (
                  <View
                    style={[
                      styles.folderIconBox,
                      {
                        backgroundColor: colors.secondaryContainer,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <MaterialIcons
                      name="folder"
                      size={22}
                      color={colors.secondary}
                    />
                  </View>
                ) : (
                  <FileIcon filename={item.name} />
                )}

                <View style={styles.headerTextWrap}>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={[typography.titleMd, { color: colors.text }]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="middle"
                    style={[
                      typography.monoSm,
                      {
                        color: colors.textSecondary,
                        marginTop: 2,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {subtitle}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close actions"
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    borderRadius: radius.sm,
                    backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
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
          </View>

          {/* Standard Actions */}
          <View style={{ paddingVertical: spacing.sm }}>
            <Pressable
              onPress={onOpenPress}
              accessibilityRole="menuitem"
              style={({ pressed }) => [
                styles.actionRow,
                {
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
                },
              ]}
            >
              <MaterialIcons
                name={isFolder ? 'folder-open' : 'open-in-new'}
                size={20}
                color={colors.textSecondary}
              />
              <Text style={[typography.bodyMd, { color: colors.text }]}>
                Open
              </Text>
            </Pressable>

            {!isFolder ? (
              <>
                <Pressable
                  onPress={onDownloadPress}
                  accessibilityRole="menuitem"
                  style={({ pressed }) => [
                    styles.actionRow,
                    {
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                      backgroundColor: pressed
                        ? colors.surfaceSubtle
                        : 'transparent',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="download"
                    size={20}
                    color={colors.textSecondary}
                  />
                  <Text style={[typography.bodyMd, { color: colors.text }]}>
                    Download
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onCopyLinkPress}
                  accessibilityRole="menuitem"
                  style={({ pressed }) => [
                    styles.actionRow,
                    {
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                      backgroundColor: pressed
                        ? colors.surfaceSubtle
                        : 'transparent',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="link"
                    size={20}
                    color={colors.textSecondary}
                  />
                  <View style={styles.actionTextCol}>
                    <Text style={[typography.bodyMd, { color: colors.text }]}>
                      Copy Link
                    </Text>
                    {isPrivate ? (
                      <Text
                        style={[
                          typography.bodySm,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Expires in 24 hours
                      </Text>
                    ) : null}
                  </View>
                </Pressable>

                <Pressable
                  onPress={onSharePress}
                  accessibilityRole="menuitem"
                  style={({ pressed }) => [
                    styles.actionRow,
                    {
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.md,
                      gap: spacing.md,
                      backgroundColor: pressed
                        ? colors.surfaceSubtle
                        : 'transparent',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="share"
                    size={20}
                    color={colors.textSecondary}
                  />
                  <View style={styles.actionTextCol}>
                    <Text style={[typography.bodyMd, { color: colors.text }]}>
                      Share
                    </Text>
                    {isPrivate ? (
                      <Text
                        style={[
                          typography.bodySm,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Temporary link · Expires in 24 hours
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              </>
            ) : null}
          </View>

          {/* Visually Separated Destructive Action */}
          <View
            style={[
              styles.destructiveSection,
              {
                borderTopColor: colors.border,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <Pressable
              onPress={onDeletePress}
              accessibilityRole="menuitem"
              accessibilityLabel={`Delete ${item.name}`}
              style={({ pressed }) => [
                styles.actionRow,
                {
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  backgroundColor: pressed ? colors.errorContainer : 'transparent',
                },
              ]}
            >
              <MaterialIcons name="delete" size={20} color={colors.error} />
              <Text
                style={[
                  typography.bodyMd,
                  { color: colors.error, fontFamily: fonts.bodyMedium },
                ]}
              >
                Delete
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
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
  backdrop: {
    flex: 1,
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
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  folderIconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionTextCol: {
    flex: 1,
    minWidth: 0,
  },
  destructiveSection: {
    borderTopWidth: 1,
  },
});
