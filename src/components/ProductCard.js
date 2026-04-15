import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { AlertTriangle, Package } from 'lucide-react-native';
import { colors, typography, borderRadius, spacing, shadows } from '../theme';

/**
 * Карточка товара в списке товаров
 */
export default function ProductCard({ product, onPress, showPurchasePrice = true }) {
  const { name, photo_url, quantity, min_quantity } = product;
  const purchase_price = Number(product.purchase_price) || 0;
  const selling_price = Number(product.selling_price) || 0;
  const profit = selling_price - purchase_price;
  const isLowStock = quantity <= (min_quantity || 5);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {/* Фото или заглушка */}
      <View style={styles.imageContainer}>
        {photo_url ? (
          <Image source={{ uri: photo_url }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Package size={24} color={colors.primaryLight} />
          </View>
        )}
      </View>

      {/* Информация */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>

        <View style={styles.priceRow}>
          {showPurchasePrice && (
            <Text style={styles.purchasePrice}>Закупка: {purchase_price} сом.</Text>
          )}
          <Text style={styles.sellingPrice}>Продажа: {selling_price} сом.</Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={[styles.stockBadge, isLowStock && styles.stockBadgeLow]}>
            {isLowStock && <AlertTriangle size={12} color={colors.warning} />}
            <Text style={[styles.stockText, isLowStock && styles.stockTextLow]}>
              {quantity} шт.
            </Text>
          </View>

          {showPurchasePrice && profit > 0 && (
            <Text style={styles.profit}>+{profit} сом/шт</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.small,
  },
  imageContainer: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginRight: spacing.md,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  name: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  priceRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: 2,
  },
  purchasePrice: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sellingPrice: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  stockBadgeLow: {
    backgroundColor: '#FFF3E0',
  },
  stockText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stockTextLow: {
    color: colors.warning,
  },
  profit: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.success,
  },
});
