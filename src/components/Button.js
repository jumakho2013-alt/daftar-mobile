import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, typography, borderRadius, sizes } from '../theme';

/**
 * Primary кнопка приложения
 *
 * variant: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost'
 * size: 'large' | 'medium' | 'small'
 */
export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  icon,
  style,
}) {
  const buttonStyles = [
    styles.base,
    styles[variant],
    styles[`size_${size}`],
    disabled && styles.disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`text_${variant}`],
    styles[`textSize_${size}`],
    disabled && styles.textDisabled,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? colors.surface : colors.textPrimary}
          size="small"
        />
      ) : (
        <>
          {icon && icon}
          <Text style={textStyles}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    gap: 8,
  },

  // Variants
  primary: {
    backgroundColor: colors.primaryLight,
  },
  secondary: {
    backgroundColor: colors.surface,
  },
  danger: {
    backgroundColor: colors.error,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  ghost: {
    backgroundColor: 'transparent',
  },

  // Sizes
  size_large: {
    height: sizes.buttonHeight,
    paddingHorizontal: 24,
  },
  size_medium: {
    height: 44,
    paddingHorizontal: 20,
  },
  size_small: {
    height: sizes.buttonHeightSmall,
    paddingHorizontal: 16,
  },

  // Text
  text: {
    ...typography.button,
  },
  text_primary: {
    color: colors.textPrimary,
  },
  text_secondary: {
    color: colors.textPrimary,
  },
  text_danger: {
    color: colors.white,
  },
  text_outline: {
    color: colors.surface,
  },
  text_ghost: {
    color: colors.textLight,
  },

  textSize_large: {
    ...typography.button,
  },
  textSize_medium: {
    fontSize: 15,
    fontWeight: '600',
  },
  textSize_small: {
    ...typography.buttonSmall,
  },

  // States
  disabled: {
    opacity: 0.5,
  },
  textDisabled: {
    opacity: 0.7,
  },
});
