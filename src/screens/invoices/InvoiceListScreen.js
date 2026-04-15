import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, FilePlus, FileText, AlertCircle } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import useInvoiceStore from '../../store/useInvoiceStore';

// Форматирование суммы
const formatAmount = (num) =>
  (num || 0).toLocaleString('ru-TJ', { maximumFractionDigits: 2 });

// Форматирование даты
const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-TJ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

// Цвета и метки статуса оплаты — вынесены на уровень модуля (не пересоздаются)
const PAYMENT_BADGE = {
  unpaid: {
    bg: '#FDECEA',
    border: '#E8A09A',
    text: '#C0392B',
    key: 'invoice_unpaid',
  },
  partial: {
    bg: '#FEF3E2',
    border: '#E8C478',
    text: '#A0640A',
    key: 'invoice_partial',
  },
  paid: {
    bg: '#E8F5E2',
    border: '#A8D8A0',
    text: '#3A6A2A',
    key: 'invoice_paid',
  },
};

/**
 * Экран списка накладных
 */
export default function InvoiceListScreen({ navigation }) {
  const { t } = useTranslation();
  const invoices = useInvoiceStore((s) => s.invoices);
  const [activeTab, setActiveTab] = useState('incoming');

  const filtered = useMemo(
    () => invoices.filter((inv) => inv.type === activeTab),
    [invoices, activeTab]
  );

  // Общий долг: сумма незакрытых входящих накладных
  const totalDebt = useMemo(() => {
    return invoices
      .filter(
        (inv) =>
          inv.type === 'incoming' &&
          (inv.payment_status === 'unpaid' || inv.payment_status === 'partial')
      )
      .reduce((sum, inv) => {
        const remaining = (inv.total_amount || 0) - (inv.amount_paid || 0);
        return sum + remaining;
      }, 0);
  }, [invoices]);

  const hasDebt = totalDebt > 0;

  const handleCreate = useCallback(() => {
    navigation.navigate('CreateInvoice');
  }, [navigation]);

  const handlePress = useCallback(
    (invoice) => {
      navigation.navigate('InvoiceDetail', { invoiceId: invoice.id });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item }) => <InvoiceCard invoice={item} onPress={handlePress} t={t} />,
    [handlePress, t]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  // Карточка долга — статичный JSX, зависит от totalDebt и t
  const debtCard = hasDebt ? (
    <View style={styles.debtCard}>
      <View style={styles.debtIconWrap}>
        <AlertCircle size={20} color='#C0392B' />
      </View>
      <View style={styles.debtInfo}>
        <Text style={styles.debtLabel}>{t('invoice_total_debt')}</Text>
        <Text style={styles.debtValue}>
          {formatAmount(totalDebt)} {t('currency')}
        </Text>
      </View>
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('invoice_title')}</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleCreate}
          activeOpacity={0.8}
        >
          <FilePlus size={18} color={colors.textOnPrimary} />
          <Text style={styles.addButtonText}>{t('invoice_create')}</Text>
        </TouchableOpacity>
      </View>

      {/* Карточка долга — всегда над табами */}
      {debtCard}

      {/* Табы */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'incoming' && styles.tabActive]}
          onPress={() => setActiveTab('incoming')}
          activeOpacity={0.75}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'incoming' && styles.tabTextActive,
            ]}
          >
            {t('invoice_tab_incoming')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'outgoing' && styles.tabActive]}
          onPress={() => setActiveTab('outgoing')}
          activeOpacity={0.75}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'outgoing' && styles.tabTextActive,
            ]}
          >
            {t('invoice_tab_outgoing')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Список */}
      {filtered.length === 0 ? (
        <EmptyState onCreate={handleCreate} t={t} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

// ---------- Карточка накладной ----------

function InvoiceCard({ invoice, onPress, t }) {
  const handlePress = useCallback(() => onPress(invoice), [onPress, invoice]);

  const isIncoming = invoice.type === 'incoming';
  const typeBadgeStyle = isIncoming ? styles.badgeIncoming : styles.badgeOutgoing;
  const typeBadgeTextStyle = isIncoming ? styles.badgeTextIncoming : styles.badgeTextOutgoing;
  const typeLabel = isIncoming ? t('invoice_incoming') : t('invoice_outgoing');

  // Статус оплаты
  const payStatus = invoice.payment_status || 'unpaid';
  const payBadgeDef = PAYMENT_BADGE[payStatus] || PAYMENT_BADGE.unpaid;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      {/* Иконка */}
      <View style={[styles.cardIcon, isIncoming ? styles.cardIconIncoming : styles.cardIconOutgoing]}>
        <FileText
          size={22}
          color={isIncoming ? '#4A7A3A' : '#3A5A8A'}
        />
      </View>

      {/* Основная информация */}
      <View style={styles.cardInfo}>
        <Text style={styles.cardSupplier} numberOfLines={1}>
          {invoice.supplier || '—'}
        </Text>
        <Text style={styles.cardDate}>{formatDate(invoice.date)}</Text>
        <Text style={styles.cardItems}>
          {invoice.items?.length || 0} {t('invoice_items')}
        </Text>
      </View>

      {/* Правая часть */}
      <View style={styles.cardRight}>
        {/* Тип: Приходная / Расходная */}
        <View style={typeBadgeStyle}>
          <Text style={typeBadgeTextStyle}>{typeLabel}</Text>
        </View>
        {/* Статус оплаты */}
        <View
          style={[
            styles.payBadge,
            { backgroundColor: payBadgeDef.bg, borderColor: payBadgeDef.border },
          ]}
        >
          <Text style={[styles.payBadgeText, { color: payBadgeDef.text }]}>
            {t(payBadgeDef.key)}
          </Text>
        </View>
        <Text style={styles.cardTotal}>
          {formatAmount(invoice.total_amount)} {t('currency')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ---------- Пустое состояние ----------

function EmptyState({ onCreate, t }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <FileText size={48} color={colors.primaryLight} />
      </View>
      <Text style={styles.emptyText}>{t('invoice_empty')}</Text>
      <TouchableOpacity
        style={styles.emptyAddButton}
        onPress={onCreate}
        activeOpacity={0.8}
      >
        <FilePlus size={18} color={colors.textOnPrimary} />
        <Text style={styles.emptyAddText}>{t('invoice_create')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- Стили ----------

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    marginLeft: spacing.md,
    ...typography.h2,
    color: colors.textOnPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  addButtonText: {
    ...typography.buttonSmall,
    color: colors.textOnPrimary,
    fontWeight: '600',
  },

  // Карточка долга
  debtCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.sm,
    backgroundColor: '#FDECEA',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E8A09A',
    ...shadows.small,
  },
  debtIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FACDCA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  debtInfo: {
    flex: 1,
  },
  debtLabel: {
    ...typography.caption,
    color: '#9B2335',
    fontWeight: '600',
  },
  debtValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#C0392B',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },

  // Табы
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    backgroundColor: colors.primaryDark,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  tabActive: {
    backgroundColor: colors.surface,
  },
  tabText: {
    ...typography.bodySmall,
    color: colors.tabInactive,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },

  // Список
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
    paddingTop: spacing.sm,
  },

  // Карточка
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.small,
  },
  cardIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardIconIncoming: {
    backgroundColor: '#E8F5E2',
  },
  cardIconOutgoing: {
    backgroundColor: '#E2EAF5',
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardSupplier: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  cardDate: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardItems: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  badgeIncoming: {
    backgroundColor: '#E8F5E2',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#A8D8A0',
  },
  badgeOutgoing: {
    backgroundColor: '#E2EAF5',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#A0B8D8',
  },
  badgeTextIncoming: {
    ...typography.caption,
    fontWeight: '700',
    color: '#3A6A2A',
  },
  badgeTextOutgoing: {
    ...typography.caption,
    fontWeight: '700',
    color: '#2A4A6A',
  },
  // Бейдж статуса оплаты
  payBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  payBadgeText: {
    ...typography.caption,
    fontWeight: '700',
  },
  cardTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },

  // Пустое состояние
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.lg,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  emptyAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
  },
  emptyAddText: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
});
