import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing, shadows } from '../theme';

/**
 * Универсальная карточка
 * variant: 'white' | 'surface' | 'accent'
 */
export default function Card({ children, variant = 'white', style, onPress }) {
  const cardStyle = [styles.base, styles[variant], style];

  if (onPress) {
    return (
      <TouchableOpacity style={cardStyle} onPress={onPress} activeOpacity={0.7}>
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.small,
  },
  white: {
    backgroundColor: colors.surface,
  },
  surface: {
    backgroundColor: colors.surface,
  },
  accent: {
    backgroundColor: colors.primaryLight,
  },
});
