import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Settings,
  Bell,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  ShoppingCart,
  Package,
  ChevronRight,
  Plus,
  RefreshCw,
  FileText,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Card } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';
import useAuthStore from '../../store/useAuthStore';

// Форматирование числа с разделителем тысяч
const formatAmount = (num) =>
  num.toLocaleString('ru-TJ', { maximumFractionDigits: 2 });

// Форматирование даты
const formatDate = () => {
  const now = new Date();
  return now.toLocaleDateString('ru-TJ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
};

/**
 * Главный экран — дашборд с дневной статистикой
 */
export default function DashboardScreen({ navigation }) {
  const { t } = useTranslation();

  // Проверка роли
  const isStaff = useAuthStore((s) => s.user?.role === 'seller');

  // Дата — обновляется при каждом рендере (если пользователь открыл через midnight)
  const todayDate = formatDate();

  // Данные из сторов
  const todaySales = useSaleStore((s) => s.todaySales);
  const todayProfit = useSaleStore((s) => s.todayProfit);
  const todayCount = useSaleStore((s) => s.todayCount);
  const sales = useSaleStore((s) => s.sales);
  const products = useProductStore((s) => s.products);

  // Получаем товары с низким остатком напрямую из products
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.quantity <= (p.min_quantity || 5)),
    [products]
  );
  const recentSales = sales.slice(0, 5);

  const handleSettings = useCallback(() => {
    navigation.navigate('Settings');
  }, [navigation]);

  const handleAddProduct = useCallback(() => {
    navigation.navigate('AddProduct');
  }, [navigation]);

  const handleStockIn = useCallback(() => {
    navigation.navigate('Products');
  }, [navigation]);

  const handleInventory = useCallback(() => {
    navigation.navigate('Inventory');
  }, [navigation]);

  const handleInvoices = useCallback(() => {
    navigation.navigate('InvoiceList');
  }, [navigation]);

  const handleLowStockItem = useCallback((product) => {
    navigation.navigate('ProductDetail', { productId: product.id });
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>Daftar</Text>
          <Text style={styles.dateText}>{todayDate}</Text>
        </View>
        <View style={styles.headerActions}>
          {/* Колокольчик уведомлений */}
          <TouchableOpacity style={styles.iconButton}>
            <Bell size={22} color={colors.textOnPrimary} />
            {lowStockProducts.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {lowStockProducts.length > 9 ? '9+' : lowStockProducts.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          {/* Шестерёнка настроек */}
          <TouchableOpacity style={styles.iconButton} onPress={handleSettings}>
            <Settings size={22} color={colors.textOnPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Карточки статистики — Продажи и (только для владельца) Прибыль */}
        <View style={styles.statsRow}>
          <StatCard
            label={t('dashboard_sales', 'Продажи сегодня')}
            value={`${formatAmount(todaySales)} ${t('currency', 'сом.')}`}
            sub={`${todayCount} ${t('dashboard_transactions', 'чеков')}`}
            icon={<DollarSign size={20} color={colors.primary} />}
            color={colors.primary}
            iconBg={colors.primaryTint}
          />
          {!isStaff && (
            <StatCard
              label={t('dashboard_profit', 'Прибыль')}
              value={`${formatAmount(todayProfit)} ${t('currency', 'сом.')}`}
              sub={todaySales > 0
                ? `${Math.round((todayProfit / todaySales) * 100)}%`
                : '—'}
              icon={<TrendingUp size={20} color={colors.success} />}
              color={colors.success}
            />
          )}
        </View>

        {/* Строка быстрых действий — сотрудник видит только Накладные */}
        {!isStaff && (
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.quickBtn} onPress={handleAddProduct} activeOpacity={0.75}>
              <Plus size={16} color={colors.primary} />
              <Text style={styles.quickBtnText}>{t('dashboard_add_product', '+ Товар')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={handleStockIn} activeOpacity={0.75}>
              <Package size={16} color={colors.primary} />
              <Text style={styles.quickBtnText}>{t('dashboard_stock_in', 'Приход')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={handleInventory} activeOpacity={0.75}>
              <RefreshCw size={16} color={colors.primary} />
              <Text style={styles.quickBtnText}>{t('dashboard_inventory', 'Пересчёт')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickBtn} onPress={handleInvoices} activeOpacity={0.75}>
              <FileText size={16} color={colors.primary} />
              <Text style={styles.quickBtnText}>{t('invoice_title', 'Накладная')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Предупреждение о низком остатке */}
        {lowStockProducts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AlertTriangle size={18} color={colors.warning} />
              <Text style={styles.sectionTitle}>
                {t('dashboard_low_stock_title', 'Заканчивается товар')} ({lowStockProducts.length})
              </Text>
            </View>
            <Card variant="surface" style={styles.warningCard}>
              {lowStockProducts.slice(0, 5).map((product, index) => (
                <TouchableOpacity
                  key={product.id}
                  style={[
                    styles.lowStockRow,
                    index < Math.min(lowStockProducts.length, 5) - 1 && styles.lowStockRowBorder,
                  ]}
                  onPress={() => handleLowStockItem(product)}
                >
                  <Package size={16} color={colors.textSecondary} />
                  <Text style={styles.lowStockName} numberOfLines={1}>
                    {product.name}
                  </Text>
                  <View style={styles.lowStockBadge}>
                    <Text style={styles.lowStockQty}>{product.quantity} {t('pieces_short', 'шт.')}</Text>
                  </View>
                  <ChevronRight size={14} color={colors.textSecondary} />
                </TouchableOpacity>
              ))}
              {lowStockProducts.length > 5 && (
                <TouchableOpacity
                  style={styles.showMoreRow}
                  onPress={() => navigation.navigate('Products')}
                >
                  <Text style={styles.showMoreText}>
                    {t('dashboard_show_more', 'Показать ещё')} {lowStockProducts.length - 5}
                  </Text>
                </TouchableOpacity>
              )}
            </Card>
          </View>
        )}

        {/* Последние продажи */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ShoppingCart size={18} color={colors.textOnPrimary} />
            <Text style={styles.sectionTitle}>
              {t('dashboard_recent_sales', 'Последние продажи')}
            </Text>
          </View>

          {recentSales.length === 0 ? (
            <Card variant="surface" style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {t('dashboard_no_sales', 'Продаж пока нет')}
              </Text>
            </Card>
          ) : (
            recentSales.map((sale) => (
              <RecentSaleRow key={sale.id} sale={sale} />
            ))
          )}
        </View>

        {/* Отступ снизу для таб бара */}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- Вспомогательные компоненты ----------

// Карточка статистики (вынесена из основного компонента во избежание повторных рендеров)
function StatCard({ label, value, sub, icon, color, iconBg }) {
  return (
    <View style={[statStyles.card, { borderLeftColor: color }]}>
      <View style={[statStyles.iconBox, { backgroundColor: iconBg || (color + '22') }]}>
        {icon}
      </View>
      <Text style={statStyles.label}>{label}</Text>
      <Text style={[statStyles.value, { color }]}>{value}</Text>
      <Text style={statStyles.sub}>{sub}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderLeftWidth: 3,
    ...shadows.medium,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    letterSpacing: 0.2,
  },
  value: {
    ...typography.priceSmall,
    marginBottom: 2,
  },
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});

// Строка недавней продажи
function RecentSaleRow({ sale }) {
  const { t } = useTranslation();
  const time = new Date(sale.created_at).toLocaleTimeString('ru-TJ', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={saleRowStyles.row}>
      <View style={saleRowStyles.iconBox}>
        <ShoppingCart size={16} color={colors.primary} />
      </View>
      <View style={saleRowStyles.info}>
        <Text style={saleRowStyles.count}>
          {sale.items_count} {sale.items_count === 1 ? t('dashboard_items_one', 'товар') : t('dashboard_items_many', 'товаров')}
        </Text>
        <Text style={saleRowStyles.time}>{time}</Text>
      </View>
      <View style={saleRowStyles.amounts}>
        <Text style={saleRowStyles.total}>{formatAmount(sale.total_amount)} {t('currency', 'сом.')}</Text>
        <Text style={saleRowStyles.profit}>+{formatAmount(sale.total_profit)} {t('currency', 'сом.')}</Text>
      </View>
    </View>
  );
}

const saleRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.card,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  info: {
    flex: 1,
  },
  count: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  time: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 3,
    letterSpacing: 0.3,
  },
  amounts: {
    alignItems: 'flex-end',
  },
  total: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  profit: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
});

// ---------- Основные стили ----------

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  appTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
    letterSpacing: 0.5,
    lineHeight: 28,
  },
  dateText: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.white,
  },

  // Скролл
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },

  // Карточки статистики
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },

  // Секции
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textOnPrimary,
  },

  // Предупреждение о низком остатке
  warningCard: {
    padding: 0,
    overflow: 'hidden',
  },
  lowStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
  },
  lowStockRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lowStockName: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  lowStockBadge: {
    backgroundColor: colors.warning + '22',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.warning + '55',
  },
  lowStockQty: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.warning,
  },
  showMoreRow: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  showMoreText: {
    ...typography.bodySmall,
    color: colors.primaryLight,
    fontWeight: '600',
  },

  // Пустое состояние
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  // Быстрые действия
  quickActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    minHeight: 64,
    ...shadows.card,
  },
  quickBtnText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    flexShrink: 1,
  },

  // Отступ снизу
  bottomPadding: {
    height: 24,
  },
});
