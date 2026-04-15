import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, typography, borderRadius, spacing, sizes, shadows } from '../theme';

/**
 * Большая кнопка быстрой продажи для экрана продажи
 * Одно нажатие = +1 штука в чек
 * Долгое нажатие = выбор количества
 */
export default function QuickSellButton({ name, price, quantity = 0, onPress, onLongPress }) {
  const isLowStock = quantity <= 3;
  const displayPrice = Number(price) || 0;

  return (
    <TouchableOpacity
      style={[styles.button, isLowStock && styles.lowStock]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
      delayLongPress={400}
    >
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
      <Text style={styles.price}>{displayPrice} сом.</Text>
      {isLowStock && (
        <Text style={styles.lowStockText}>{quantity} шт.</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    height: sizes.quickSellButton,
    padding: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.small,
  },
  lowStock: {
    borderWidth: 1,
    borderColor: colors.warning,
  },
  name: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  price: {
    ...typography.priceSmall,
    color: colors.primary,
    marginTop: 2,
  },
  lowStockText: {
    ...typography.caption,
    color: colors.warning,
    marginTop: 1,
  },
});
