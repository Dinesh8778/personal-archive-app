import React, { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export function Breadcrumbs({ space, path, onNavigate, isSearchActive = false }) {
  const { colors, typography, spacing } = useTheme();
  const scrollRef = useRef(null);

  const rootLabel = space === 'private' ? '/Private' : '/Public';
  const segments = path ? path.split('/').filter(Boolean) : [];

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => {
        scrollRef.current?.scrollToEnd({ animated: false });
      }}
      contentContainerStyle={[
        styles.container,
        { paddingVertical: 2, gap: spacing.xs },
      ]}
      accessibilityRole="menu"
      accessibilityLabel="Folder breadcrumbs"
    >
      <Pressable
        onPress={() => onNavigate('')}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Go to ${space} root`}
      >
        <Text
          style={[
            typography.monoSm,
            {
              color:
                segments.length === 0 && !isSearchActive
                  ? colors.text
                  : colors.textSecondary,
            },
          ]}
        >
          {rootLabel}
        </Text>
      </Pressable>

      {!isSearchActive &&
        segments.map((segment, index) => {
          const targetPath = segments.slice(0, index + 1).join('/');
          const isLast = index === segments.length - 1;

          return (
            <View key={targetPath} style={[styles.segmentWrap, { gap: spacing.xs }]}>
              <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
                /
              </Text>
              <Pressable
                onPress={() => onNavigate(targetPath)}
                disabled={isLast}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Go to ${segment}`}
              >
                <Text
                  style={[
                    typography.monoSm,
                    {
                      color: isLast ? colors.text : colors.textSecondary,
                    },
                  ]}
                >
                  {segment}
                </Text>
              </Pressable>
            </View>
          );
        })}

      {isSearchActive ? (
        <View style={[styles.segmentWrap, { gap: spacing.xs }]}>
          <Text style={[typography.monoSm, { color: colors.textSecondary }]}>
            ·
          </Text>
          <Text style={[typography.monoSm, { color: colors.accent }]}>
            Search results
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
