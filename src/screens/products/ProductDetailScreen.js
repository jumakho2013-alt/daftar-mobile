import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Package,
  TrendingUp,
  BarChart2,
  PlusCircle,
  RefreshCw,
  Trash2,
  Tag,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Card, DaftarAlert } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';

const { width } = Dimensions.get('window');

/**
 * Экран детальной информации о товаре
 *
 * Показывает: цены, остаток, статистику продаж, кнопки действий
 */
export default function ProductDetailScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { productId } = route.params || {};

  const [alertVisible, setAlertVisible] = useState(false);

  const products = useProductStore((s) => s.products);
  const removeProduct = useProductStore((s) => s.removeProduct);
  const sales = useSaleStore((s) => s.sales);

  // Находим товар по ID
  const product = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  // Статистика продаж за последние 30 дней
  const salesStats = useMemo(() => {
    if (!product) return { total: 0, revenue: 0, profit: 0, chartData: [] };

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let total = 0;
    let revenue = 0;
    let profit = 0;

    // Сбор данных по дням (последние 7 дней для мини-графика)
    const dayMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('ru-TJ', { day: 'numeric', month: 'short' });
      dayMap[key] = 0;
    }

    sales.forEach((sale) => {
      const saleDate = new Date(sale.created_at);
      if (saleDate < thirtyDaysAgo) return;

      sale.items.forEach((item) => {
        if (item.product_id !== product.id) return;
        total += item.quantity;
        revenue += item.selling_price * item.quantity;
        profit += item.profit;

        // Для графика — только последние 7 дней
        const key = saleDate.toLocaleDateString('ru-TJ', { day: 'numeric', month: 'short' });
        if (dayMap[key] !== undefined) {
          dayMap[key] += item.quantity;
        }
      });
    });

    const chartData = Object.entries(dayMap).map(([label, qty]) => ({ label, qty }));
    return { total, revenue, profit, chartData };
  }, [product, sales]);

  // Удаление товара
  const handleDelete = useCallback(() => {
    setAlertVisible(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    setAlertVisible(false);
    removeProduct(productId);
    navigation.goBack();
  }, [productId, removeProduct, navigation]);

  // Пересчёт (переход к экрану инвентаризации)
  const handleRecount = useCallback(() => {
    navigation.navigate('Inventory');
  }, [navigation]);

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.notFound}>
          <Package size={64} color={colors.primaryLight} />
          <Text style={styles.notFoundText}>
            {t('product_detail_notFound', 'Товар не найден')}
          </Text>
          <Button
            title={t('back', 'Назад')}
            onPress={() => navigation.goBack()}
            variant="outline"
            size="medium"
          />
        </View>
      </SafeAreaView>
    );
  }

  const {
    name, photo_url, quantity, min_quantity, category,
  } = product;
  const purchase_price = Number(product.purchase_price) || 0;
  const selling_price = Number(product.selling_price) || 0;

  const profit = selling_price - purchase_price;
  const profitPercent = purchase_price > 0 ? Math.round((profit / purchase_price) * 100) : 0;
  const isLowStock = quantity <= (min_quantity || 5);
  const maxChartQty = Math.max(...salesStats.chartData.map((d) => d.qty), 1);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Фото или заглушка */}
        <View style={styles.photoContainer}>
          {photo_url ? (
            <Image source={{ uri: photo_url }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Package size={64} color={colors.primaryLight} />
            </View>
          )}
          {/* Категория */}
          {category && (
            <View style={styles.categoryTag}>
              <Tag size={12} color={colors.primary} />
              <Text style={styles.categoryText}>{category}</Text>
            </View>
          )}
        </View>

        {/* Название и предупреждение */}
        <View style={styles.titleRow}>
          <Text style={styles.productName}>{name}</Text>
          {isLowStock && (
            <View style={styles.lowStockBadge}>
              <AlertTriangle size={14} color={colors.warning} />
              <Text style={styles.lowStockText}>
                {t('product_detail_lowStock', 'Мало')}
              </Text>
            </View>
          )}
        </View>

        {/* Карточка цен */}
        <Card variant="white" style={styles.priceCard}>
          <Text style={styles.sectionTitle}>
            {t('product_detail_prices', 'Цены')}
          </Text>
          <View style={styles.priceGrid}>
            <PriceRow
              icon={<ShoppingBag size={16} color={colors.textSecondary} />}
              label={t('product_detail_purchasePrice', 'Закупка')}
              value={`${purchase_price.toLocaleString()} ${t('currency', 'сом.')}`}
              valueColor={colors.textPrimary}
            />
            <PriceRow
              icon={<DollarSign size={16} color={colors.textSecondary} />}
              label={t('product_detail_sellingPrice', 'Продажа')}
              value={`${selling_price.toLocaleString()} ${t('currency', 'сом.')}`}
              valueColor={colors.primary}
            />
            <View style={styles.divider} />
            <PriceRow
              icon={<TrendingUp size={16} color={profit >= 0 ? colors.success : colors.error} />}
              label={t('product_detail_profit', 'Прибыль с шт.')}
              value={`${profit >= 0 ? '+' : ''}${profit.toLocaleString()} ${t('currency', 'сом.')}`}
              valueColor={profit >= 0 ? colors.success : colors.error}
              sub={`${profitPercent}%`}
            />
          </View>
        </Card>

        {/* Остаток */}
        <Card variant="white" style={styles.stockCard}>
          <View style={styles.stockRow}>
            <View>
              <Text style={styles.sectionTitle}>
                {t('product_detail_stock', 'Остаток на складе')}
              </Text>
              <Text style={[styles.stockCount, isLowStock && styles.stockCountLow]}>
                {quantity} {t('pieces_short', 'шт.')}
              </Text>
              <Text style={styles.minStockHint}>
                {t('product_detail_minStock', 'Мин.')} {min_quantity || 5} {t('pieces_short', 'шт.')}
              </Text>
            </View>

            {/* Визуальный индикатор */}
            <View style={styles.stockIndicator}>
              <View style={styles.stockBarBg}>
                <View
                  style={[
                    styles.stockBarFill,
                    {
                      height: `${Math.min(100, (quantity / Math.max(quantity, (min_quantity || 5) * 3)) * 100)}%`,
                      backgroundColor: isLowStock ? colors.warning : colors.success,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </Card>

        {/* Мини-график продаж за 7 дней */}
        <Card variant="white" style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <BarChart2 size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>
              {t('product_detail_salesChart', 'Продажи за 7 дней')}
            </Text>
          </View>

          {salesStats.total === 0 ? (
            <Text style={styles.noSalesText}>
              {t('product_detail_noSales', 'Продаж не было')}
            </Text>
          ) : (
            <>
              {/* Простой bar-chart */}
              <View style={styles.chart}>
                {salesStats.chartData.map((day, index) => (
                  <View key={index} style={styles.chartColumn}>
                    <Text style={styles.chartQty}>{day.qty > 0 ? day.qty : ''}</Text>
                    <View style={styles.chartBarBg}>
                      <View
                        style={[
                          styles.chartBar,
                          {
                            height: `${(day.qty / maxChartQty) * 100}%`,
                            backgroundColor: day.qty > 0 ? colors.primary : colors.border,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.chartLabel}>{day.label}</Text>
                  </View>
                ))}
              </View>

              {/* Итоги за 30 дней */}
              <View style={styles.chartSummary}>
                <SummaryItem label={t('product_detail_sold30', 'Продано за 30 дн.')} value={`${salesStats.total} ${t('pieces_short', 'шт.')}`} />
                <SummaryItem label={t('product_detail_revenue30', 'Выручка')} value={`${salesStats.revenue.toLocaleString()} ${t('currency', 'сом.')}`} />
                <SummaryItem label={t('product_detail_profit30', 'Прибыль')} value={`${salesStats.profit.toLocaleString()} ${t('currency', 'сом.')}`} color={colors.success} />
              </View>
            </>
          )}
        </Card>

        {/* Кнопки действий */}
        <View style={styles.actionsSection}>
          <Button
            title={t('product_detail_stockIn', 'Приход товара')}
            onPress={() => navigation.navigate('StockIn', { productId })}
            icon={<PlusCircle size={20} color={colors.textPrimary} />}
            style={styles.actionButton}
          />
          <Button
            title={t('product_detail_recount', 'Пересчёт')}
            onPress={handleRecount}
            variant="secondary"
            icon={<RefreshCw size={20} color={colors.textPrimary} />}
            style={styles.actionButton}
          />
          <Button
            title={t('product_detail_delete', 'Удалить товар')}
            onPress={handleDelete}
            variant="danger"
            icon={<Trash2 size={20} color={colors.white} />}
            style={styles.actionButton}
          />
        </View>
      </ScrollView>

      <DaftarAlert
        visible={alertVisible}
        type="confirm"
        title={t('product_detail_deleteTitle', 'Удалить товар')}
        message={t('product_detail_deleteConfirm', 'Это действие нельзя отменить. Удалить «') + product?.name + '»?'}
        confirmText={t('delete', 'Удалить')}
        onConfirm={handleDeleteConfirm}
        onClose={() => setAlertVisible(false)}
      />
    </SafeAreaView>
  );
}

// ---------- Вспомогательные компоненты ----------

function PriceRow({ icon, label, value, valueColor, sub }) {
  return (
    <View style={priceRowStyles.row}>
      <View style={priceRowStyles.left}>
        {icon}
        <Text style={priceRowStyles.label}>{label}</Text>
      </View>
      <View style={priceRowStyles.right}>
        <Text style={[priceRowStyles.value, { color: valueColor }]}>{value}</Text>
        {sub && <Text style={priceRowStyles.sub}>{sub}</Text>}
      </View>
    </View>
  );
}

const priceRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  right: {
    alignItems: 'flex-end',
  },
  value: {
    ...typography.label,
    fontWeight: '700',
  },
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});

function SummaryItem({ label, value, color }) {
  return (
    <View style={summaryStyles.item}>
      <Text style={summaryStyles.label}>{label}</Text>
      <Text style={[summaryStyles.value, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  item: {
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  value: {
    ...typography.label,
    color: colors.textPrimary,
    marginTop: 2,
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  notFoundText: {
    ...typography.h3,
    color: colors.textLight,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.small,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textOnPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: spacing.sm,
  },

  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Фото
  photoContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  photo: {
    width: width - spacing.xl * 2,
    height: 200,
    borderRadius: borderRadius.lg,
  },
  photoPlaceholder: {
    width: width - spacing.xl * 2,
    height: 160,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },

  // Заголовок товара
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  productName: {
    ...typography.h2,
    color: colors.textOnPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  lowStockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryTint,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  lowStockText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.warning,
  },

  // Цены
  priceCard: {
    marginBottom: spacing.md,
  },
  priceGrid: {},
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },

  // Остаток
  stockCard: {
    marginBottom: spacing.md,
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  stockCount: {
    ...typography.price,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  stockCountLow: {
    color: colors.warning,
  },
  minStockHint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  stockIndicator: {
    width: 40,
    height: 80,
    justifyContent: 'flex-end',
  },
  stockBarBg: {
    width: 24,
    height: 60,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    alignSelf: 'center',
    justifyContent: 'flex-end',
  },
  stockBarFill: {
    width: '100%',
    borderRadius: 12,
  },

  // График
  chartCard: {
    marginBottom: spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  noSalesText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 80,
    marginBottom: spacing.md,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  chartQty: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
    fontSize: 9,
  },
  chartBarBg: {
    width: '70%',
    height: 60,
    backgroundColor: colors.surface,
    borderRadius: 4,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: '100%',
    borderRadius: 4,
  },
  chartLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
    fontSize: 8,
    textAlign: 'center',
  },
  chartSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },

  // Кнопки действий
  actionsSection: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionButton: {},
});
