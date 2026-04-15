import React, { useState, useMemo, useCallback } from 'react';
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
  BarChart2,
  TrendingUp,
  DollarSign,
  Package,
  AlertTriangle,
  Award,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Card } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';

// Периоды для вкладок
const PERIODS = ['today', 'week', 'month'];

/**
 * Экран отчётов: выручка, прибыль, топ товаров, мёртвые остатки
 */
export default function ReportsScreen({ navigation }) {
  const { t } = useTranslation();

  const [activePeriod, setActivePeriod] = useState('today');

  const products = useProductStore((s) => s.products);
  const sales = useSaleStore((s) => s.sales);
  const todaySales = useSaleStore((s) => s.todaySales);
  const todayProfit = useSaleStore((s) => s.todayProfit);
  const todayCount = useSaleStore((s) => s.todayCount);

  // Границы периода
  const periodStart = useMemo(() => {
    const now = new Date();
    if (activePeriod === 'today') {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    if (activePeriod === 'week') {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    // month
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [activePeriod]);

  // Статистика за выбранный период
  const periodStats = useMemo(() => {
    // Для «сегодня» берём из стора (точные данные)
    if (activePeriod === 'today') {
      return {
        revenue: todaySales,
        profit: todayProfit,
        count: todayCount,
      };
    }

    // Для остальных — считаем из истории продаж
    const filtered = sales.filter((s) => new Date(s.created_at) >= periodStart);
    const revenue = filtered.reduce((sum, s) => sum + s.total_amount, 0);
    const profit = filtered.reduce((sum, s) => sum + s.total_profit, 0);
    return { revenue, profit, count: filtered.length };
  }, [activePeriod, sales, periodStart, todaySales, todayProfit, todayCount]);

  // Топ-5 товаров по выручке за период
  const topProducts = useMemo(() => {
    const filtered = sales.filter((s) => new Date(s.created_at) >= periodStart);

    const productMap = {};

    filtered.forEach((sale) => {
      sale.items.forEach((item) => {
        if (!productMap[item.product_id]) {
          productMap[item.product_id] = {
            id: item.product_id,
            name: item.product_name,
            qty: 0,
            revenue: 0,
            profit: 0,
          };
        }
        productMap[item.product_id].qty += item.quantity;
        productMap[item.product_id].revenue += item.selling_price * item.quantity;
        productMap[item.product_id].profit += item.profit;
      });
    });

    return Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [sales, periodStart]);

  // Стоимость склада
  const stockSummary = useMemo(() => {
    const totalProducts = products.length;
    const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
    const purchaseValue = products.reduce((sum, p) => sum + p.purchase_price * p.quantity, 0);
    const sellingValue = products.reduce((sum, p) => sum + p.selling_price * p.quantity, 0);
    return { totalProducts, totalUnits, purchaseValue, sellingValue };
  }, [products]);

  // Мёртвые остатки — товары без продаж за 30+ дней
  const deadStock = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Набор ID товаров, которые продавались за 30 дней
    const recentSoldIds = new Set();
    sales.forEach((sale) => {
      if (new Date(sale.created_at) >= thirtyDaysAgo) {
        sale.items.forEach((item) => recentSoldIds.add(item.product_id));
      }
    });

    // Товары с ненулевым остатком, которых нет в списке недавних продаж
    return products
      .filter((p) => p.quantity > 0 && !recentSoldIds.has(p.id))
      .map((p) => ({
        ...p,
        frozenValue: p.purchase_price * p.quantity,
      }));
  }, [products, sales]);

  const profitMargin = periodStats.revenue > 0
    ? Math.round((periodStats.profit / periodStats.revenue) * 100)
    : 0;

  const periodLabels = {
    today: t('reports_today', 'Сегодня'),
    week: t('reports_week', 'Неделя'),
    month: t('reports_month', '30 дней'),
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <BarChart2 size={24} color={colors.textOnPrimary} />
        <Text style={styles.headerTitle}>{t('reports_title', 'Отчёты')}</Text>
      </View>

      {/* Вкладки периода */}
      <View style={styles.tabsRow}>
        {PERIODS.map((period) => (
          <TouchableOpacity
            key={period}
            style={[styles.tab, activePeriod === period && styles.tabActive]}
            onPress={() => setActivePeriod(period)}
          >
            <Text style={[styles.tabText, activePeriod === period && styles.tabTextActive]}>
              {periodLabels[period]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Основные метрики */}
        <View style={styles.statsRow}>
          <MetricCard
            icon={<DollarSign size={20} color={colors.primary} />}
            label={t('reports_revenue', 'Выручка')}
            value={`${periodStats.revenue.toLocaleString()} ${t('currency', 'сом.')}`}
            sub={`${periodStats.count} ${t('reports_transactions', 'чеков')}`}
            color={colors.primary}
            iconBg={colors.primaryTint}
          />
          <MetricCard
            icon={<TrendingUp size={20} color={colors.success} />}
            label={t('reports_profit', 'Прибыль')}
            value={`${periodStats.profit.toLocaleString()} ${t('currency', 'сом.')}`}
            sub={`${profitMargin}% ${t('reports_margin', 'маржа')}`}
            color={colors.success}
          />
        </View>

        {/* Топ-5 товаров */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Award size={18} color={colors.textOnPrimary} />
            <Text style={styles.sectionTitle}>
              {t('reports_topProducts', 'Топ-5 товаров')}
            </Text>
          </View>

          {topProducts.length === 0 ? (
            <Card variant="surface" style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {t('reports_noSalesInPeriod', 'Продаж за период не было')}
              </Text>
            </Card>
          ) : (
            <Card variant="white" style={styles.topCard}>
              {topProducts.map((product, index) => (
                <TopProductRow
                  key={product.id}
                  product={product}
                  rank={index + 1}
                  isLast={index === topProducts.length - 1}
                  maxRevenue={topProducts[0]?.revenue || 1}
                />
              ))}
            </Card>
          )}
        </View>

        {/* Остатки на складе */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Package size={18} color={colors.textOnPrimary} />
            <Text style={styles.sectionTitle}>
              {t('reports_stockSummary', 'Склад')}
            </Text>
          </View>
          <Card variant="white" style={styles.stockCard}>
            <View style={styles.stockGrid}>
              <StockItem
                label={t('reports_totalProducts', 'Наименований')}
                value={stockSummary.totalProducts}
              />
              <StockItem
                label={t('reports_totalUnits', 'Единиц товара')}
                value={stockSummary.totalUnits}
              />
              <StockItem
                label={t('reports_purchaseValue', 'По закупке')}
                value={`${stockSummary.purchaseValue.toLocaleString()} сом.`}
                small
              />
              <StockItem
                label={t('reports_sellingValue', 'По продаже')}
                value={`${stockSummary.sellingValue.toLocaleString()} сом.`}
                small
                color={colors.primary}
              />
            </View>
          </Card>
        </View>

        {/* Мёртвые остатки */}
        {deadStock.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <AlertTriangle size={18} color={colors.warning} />
              <Text style={styles.sectionTitle}>
                {t('reports_deadStock', 'Не продаётся 30+ дней')} ({deadStock.length})
              </Text>
            </View>
            <Card variant="surface" style={styles.deadCard}>
              {deadStock.slice(0, 5).map((product, index) => (
                <View
                  key={product.id}
                  style={[
                    styles.deadRow,
                    index < Math.min(deadStock.length, 5) - 1 && styles.deadRowBorder,
                  ]}
                >
                  <View style={styles.deadInfo}>
                    <Text style={styles.deadName} numberOfLines={1}>{product.name}</Text>
                    <Text style={styles.deadQty}>{product.quantity} {t('pieces_short', 'шт.')}</Text>
                  </View>
                  <Text style={styles.deadValue}>
                    {product.frozenValue.toLocaleString()} {t('currency', 'сом.')}
                  </Text>
                </View>
              ))}
              {deadStock.length > 5 && (
                <Text style={styles.moreText}>
                  + {deadStock.length - 5} {t('reports_moreItems', 'ещё')}
                </Text>
              )}
            </Card>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- Вспомогательные компоненты ----------

function MetricCard({ icon, label, value, sub, color, iconBg }) {
  return (
    <View style={[metricStyles.card, { borderLeftColor: color }]}>
      <View style={[metricStyles.iconBox, { backgroundColor: iconBg || (color + '22') }]}>
        {icon}
      </View>
      <Text style={metricStyles.label}>{label}</Text>
      <Text style={[metricStyles.value, { color }]}>{value}</Text>
      <Text style={metricStyles.sub}>{sub}</Text>
    </View>
  );
}

const metricStyles = StyleSheet.create({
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

// Цвета и эмодзи медалей для топ-3
const MEDAL_CONFIGS = [
  { bg: '#F5C842', text: '#7A5C00', emoji: '🥇' },
  { bg: '#C0C8D0', text: '#3A4A55', emoji: '🥈' },
  { bg: '#C8926A', text: '#5A2E00', emoji: '🥉' },
];

function TopProductRow({ product, rank, isLast, maxRevenue }) {
  const { t } = useTranslation();
  const barWidth = `${Math.round((product.revenue / maxRevenue) * 100)}%`;
  const isMedal = rank <= 3;
  const medal = isMedal ? MEDAL_CONFIGS[rank - 1] : null;
  const barColors = [colors.warning, colors.primaryLight, '#A0936A', colors.textSecondary, colors.textSecondary];

  return (
    <View style={[topRowStyles.row, !isLast && topRowStyles.rowBorder]}>
      {/* Ранг: медаль для топ-3, номер для остальных */}
      {isMedal ? (
        <View style={[topRowStyles.medalCircle, { backgroundColor: medal.bg }]}>
          <Text style={topRowStyles.medalEmoji}>{medal.emoji}</Text>
        </View>
      ) : (
        <View style={topRowStyles.rankCircle}>
          <Text style={topRowStyles.rankText}>{rank}</Text>
        </View>
      )}
      <View style={topRowStyles.info}>
        <Text style={topRowStyles.name} numberOfLines={1}>{product.name}</Text>
        <View style={topRowStyles.barBg}>
          <View style={[topRowStyles.bar, { width: barWidth, backgroundColor: barColors[rank - 1] }]} />
        </View>
        <Text style={topRowStyles.qty}>{product.qty} {t('pieces_short', 'шт.')} • +{product.profit.toLocaleString()} {t('reports_profit', 'Прибыль')}</Text>
      </View>
      <Text style={topRowStyles.revenue}>{product.revenue.toLocaleString()} {t('currency', 'сом.')}</Text>
    </View>
  );
}

const topRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  medalCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  medalEmoji: {
    fontSize: 18,
    lineHeight: 22,
  },
  rankCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  info: {
    flex: 1,
  },
  name: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  barBg: {
    height: 5,
    backgroundColor: colors.primaryTint,
    borderRadius: 3,
    marginBottom: 4,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 3,
  },
  qty: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  revenue: {
    ...typography.label,
    color: colors.primary,
    fontWeight: '700',
    textAlign: 'right',
  },
});

function StockItem({ label, value, small, color }) {
  return (
    <View style={stockItemStyles.item}>
      <Text style={[stockItemStyles.value, small && stockItemStyles.valueSmall, color ? { color } : null]}>
        {value}
      </Text>
      <Text style={stockItemStyles.label}>{label}</Text>
    </View>
  );
}

const stockItemStyles = StyleSheet.create({
  item: {
    width: '50%',
    padding: spacing.sm,
    alignItems: 'center',
  },
  value: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  valueSmall: {
    fontSize: 16,
    fontWeight: '700',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
  },

  // Вкладки
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryDark + '55',
    borderWidth: 1,
    borderColor: colors.borderOnDark,
  },
  tabActive: {
    backgroundColor: colors.surface,
    borderColor: colors.surface,
    ...shadows.card,
  },
  tabText: {
    ...typography.buttonSmall,
    color: colors.textLight,
    fontSize: 12,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Контент
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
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

  // Карточки
  topCard: {
    padding: 0,
    paddingHorizontal: spacing.lg,
  },
  stockCard: {},
  stockGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  // Мёртвые остатки
  deadCard: {
    padding: 0,
    overflow: 'hidden',
  },
  deadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  deadRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  deadInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  deadName: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  deadQty: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deadValue: {
    ...typography.label,
    color: colors.warning,
    fontWeight: '700',
  },
  moreText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    padding: spacing.md,
  },

  // Пустое
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
