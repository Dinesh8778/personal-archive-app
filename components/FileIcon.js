import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getFileTypeInfo } from '../utils/fileTypes';
import { useTheme } from '../hooks/useTheme';

export function FileIcon({ filename }) {
  const { fonts } = useTheme();
  const { label, color } = getFileTypeInfo(filename);

  return (
    <View
      style={[
        styles.doc,
        {
          backgroundColor: `${color}14`,
          borderColor: `${color}55`,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[
          styles.cornerFold,
          {
            backgroundColor: `${color}2E`,
            borderBottomColor: `${color}55`,
            borderLeftColor: `${color}55`,
          },
        ]}
      />
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color,
            fontFamily: fonts.monoMedium,
            fontSize: label.length >= 4 ? 8.5 : 9.5,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  doc: {
    width: 34,
    height: 38,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    paddingTop: 4,
  },
  cornerFold: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderBottomLeftRadius: 2,
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
});
