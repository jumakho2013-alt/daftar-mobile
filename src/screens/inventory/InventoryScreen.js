import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  Check,
  AlertTriangle,
  CheckCircle,
  Package,
  ArrowLeft,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, SearchBar, Card, DaftarAlert, DaftarToast } from '../../components';
import useProductStore from '../../store/useProductStore';

/**
 * Экран инвентаризации (пересчёта товаров)
 *
 * Логика:
 * - Показывает системное количество каждого товара
 * - Пользователь вводит фактическое количество
 * - Разница подсвечивается цветом (зелёный = совпадает, красный/оранжевый = расхождение)
 * - Кнопка «Применить» обновляет остатки в сторе
 */
export default function InventoryScreen({ navigation }) {
  const { t } = useTranslation();

  const products = useProductStore((s) => s.products);
  const updateProduct = useProductStore((s) => s.updateProduct);

  const [searchQuery, setSearchQuery] = useState('');
  const [actualCounts, setActualCounts] = useState({}); // { productId: string }
  const [saving, setSaving] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Фильтрация по поиску
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const lower = searchQuery.toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(lower));
  }, [searchQuery, products]);

  // Обновление фактического количества для конкретного товара
  const handleCountChange = useCallback((productId, value) => {
    const digits = value.replace(/\D/g, '');
    setActualCounts((prev) => ({ ...prev, [productId]: digits }));
  }, []);

  // Вычисление разницы для каждого товара
  const getDiff = useCallback((product) => {
    const actual = actualCounts[product.id];
    if (actual === undefined || actual === '') return null;
    const actualNum = parseInt(actual, 10);
    return actualNum - product.quantity;
  }, [actualCounts]);

  // Общая статистика расхождений
  const summary = useMemo(() => {
    let checked = 0;
    let matched = 0;
    let surplus = 0;  // товаров с излишком
    let shortage = 0; // товаров с недостачей
    let totalDiff = 0;

    products.forEach((p) => {
      const actual = actualCounts[p.id];
      if (actual === undefined || actual === '') return;
      checked++;
      const diff = parseInt(actual, 10) - p.quantity;
      totalDiff += diff;
      if (diff === 0) matched++;
      else if (diff > 0) surplus++;
      else shortage++;
    });

    return { checked, matched, surplus, shortage, totalDiff };
  }, [actualCounts, products]);

  // Применение инвентаризации — обновляем все заполненные позиции
  const handleApply = useCallback(() => {
    const changedProducts = products.filter((p) => {
      const actual = actualCounts[p.id];
      if (actual === undefined || actual === '') return false;
      return parseInt(actual, 10) !== p.quantity;
    });

    if (changedProducts.length === 0) {
      setAlertConfig({
        type: 'info',
        title: t('inventory_noChanges', 'Нет изменений'),
        message: t('inventory_noChangesDesc', 'Все введённые количества совпадают с системными данными'),
      });
      setAlertVisible(true);
      return;
    }

    setAlertConfig({
      type: 'confirm',
      title: t('inventory_confirmTitle', 'Применить инвентаризацию'),
      message:
        `${t('inventory_changedCount', 'Будет обновлено позиций')}: ${changedProducts.length}\n` +
        `${t('inventory_totalDiff', 'Общее расхождение')}: ${summary.totalDiff > 0 ? '+' : ''}${summary.totalDiff} ${t('pieces_short', 'шт.')}`,
      confirmText: t('inventory_apply', 'Применить'),
      onConfirm: () => {
        setAlertVisible(false);
        applyInventory(changedProducts);
      },
    });
    setAlertVisible(true);
  }, [actualCounts, products, summary, t]);

  // Выполнение применения — отдельная функция для чистоты
  const applyInventory = useCallback(async (changedProducts) => {
    setSaving(true);
    try {
      await new Promise((r) => setTimeout(r, 400));

      changedProducts.forEach((p) => {
        const newQty = parseInt(actualCounts[p.id], 10);
        updateProduct(p.id, { quantity: newQty });
      });

      setToastMessage(
        `${t('inventory_updated', 'Обновлено')}: ${changedProducts.length} ${t('inventory_positions', 'позиций')}`
      );
      setToastVisible(true);
    } catch {
      // В MVP данные локальные, ошибки маловероятны
    } finally {
      setSaving(false);
    }
  }, [actualCounts, updateProduct, t]);

  // Рендер строки товара
  const renderItem = useCallback(({ item: product }) => {
    const diff = getDiff(product);
    const actual = actualCounts[product.id] ?? '';

    return (
      <InventoryRow
        product={product}
        actualValue={actual}
        diff={diff}
        onChangeText={(v) => handleCountChange(product.id, v)}
      />
    );
  }, [actualCounts, getDiff, handleCountChange]);

  const keyExtractor = useCallback((item) => item.id, []);

  const checkedCount = summary.checked;
  const hasChanges = summary.shortage > 0 || summary.surplus > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Шапка */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color={colors.primary} />
          </TouchableOpacity>
          <ClipboardList size={24} color={colors.textOnPrimary} />
          <Text style={styles.headerTitle}>{t('inventory_title', 'Инвентаризация')}</Text>
        </View>

        {/* Подсказка */}
        <Text style={styles.hint}>
          {t('inventory_hint', 'Введите фактическое количество рядом с каждым товаром')}
        </Text>

        {/* Поиск */}
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('inventory_searchPlaceholder', 'Найти товар...')}
          />
        </View>

        {/* Прогресс */}
        {checkedCount > 0 && (
          <View style={styles.progressBar}>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                {t('inventory_checked', 'Проверено')}: {checkedCount}/{products.length}
              </Text>
              {summary.matched > 0 && (
                <View style={styles.matchBadge}>
                  <CheckCircle size={12} color={colors.success} />
                  <Text style={styles.matchText}>{summary.matched} {t('inventory_match', 'совпадают')}</Text>
                </View>
              )}
              {summary.shortage > 0 && (
                <View style={styles.shortageBadge}>
                  <AlertTriangle size={12} color={colors.error} />
                  <Text style={styles.shortageText}>{summary.shortage} {t('inventory_shortage', 'недостача')}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Список товаров */}
        <FlatList
          data={filteredProducts}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Package size={48} color={colors.primaryLight} />
              <Text style={styles.emptyText}>
                {t('inventory_noProducts', 'Нет товаров для инвентаризации')}
              </Text>
            </View>
          }
          ListFooterComponent={
            // Сводка внизу списка
            products.length > 0 ? (
              <SummaryCard summary={summary} t={t} />
            ) : null
          }
        />

        {/* Кнопка применить */}
        <View style={styles.bottomBar}>
          <Button
            title={t('inventory_apply', 'Применить изменения')}
            onPress={handleApply}
            loading={saving}
            disabled={checkedCount === 0}
            icon={<Check size={20} color={colors.textPrimary} />}
          />
        </View>
      </KeyboardAvoidingView>

      <DaftarAlert
        visible={alertVisible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        confirmText={alertConfig.confirmText}
        onConfirm={alertConfig.onConfirm}
        onClose={() => setAlertVisible(false)}
      />

      <DaftarToast
        visible={toastVisible}
        type="success"
        message={toastMessage}
        onHide={() => {
          setToastVisible(false);
          navigation.goBack();
        }}
      />
    </SafeAreaView>
  );
}

// ---------- Строка инвентаризации ----------

function InventoryRow({ product, actualValue, diff, onChangeText }) {
  const { t } = useTranslation();
  const hasDiff = diff !== null;
  const isMatch = hasDiff && diff === 0;
  const isSurplus = hasDiff && diff > 0;
  const isShortage = hasDiff && diff < 0;

  // Цвет разницы
  const diffColor = isMatch ? colors.success : isSurplus ? colors.warning : colors.error;

  return (
    <View style={rowStyles.row}>
      {/* Название товара */}
      <View style={rowStyles.info}>
        <Text style={rowStyles.name} numberOfLines={1}>{product.name}</Text>
        <View style={rowStyles.systemRow}>
          <Text style={rowStyles.systemLabel}>{t('inventory_system', 'Система')}:</Text>
          <Text style={rowStyles.systemQty}>{product.quantity} {t('pieces_short', 'шт.')}</Text>
        </View>
      </View>

      {/* Поле ввода фактического количества */}
      <View style={rowStyles.inputSection}>
        <Text style={rowStyles.inputLabel}>{t('inventory_actual', 'Факт')}</Text>
        <TextInput
          style={[
            rowStyles.input,
            hasDiff && !isMatch ? rowStyles.inputMismatch : null,
            isMatch ? rowStyles.inputMatch : null,
          ]}
          value={actualValue}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          placeholder="—"
          placeholderTextColor={colors.textSecondary}
          maxLength={6}
        />
      </View>

      {/* Разница */}
      <View style={rowStyles.diffSection}>
        {hasDiff ? (
          <>
            <Text style={[rowStyles.diffValue, { color: diffColor }]}>
              {diff > 0 ? `+${diff}` : diff === 0 ? '✓' : diff}
            </Text>
            {diff !== 0 && (
              <Text style={[rowStyles.diffLabel, { color: diffColor }]}>
                {isSurplus ? t('inventory_surplus', 'излишек') : t('inventory_shortage', 'недостача')}
              </Text>
            )}
          </>
        ) : (
          <Text style={rowStyles.diffPlaceholder}>—</Text>
        )}
      </View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.small,
  },
  info: {
    flex: 1,
    marginRight: spacing.sm,
  },
  name: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  systemRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 2,
  },
  systemLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  systemQty: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputSection: {
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  inputLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    width: 60,
    height: 40,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    textAlign: 'center',
    ...typography.label,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  inputMatch: {
    borderColor: colors.success,
    backgroundColor: '#F0F7EE',
  },
  inputMismatch: {
    borderColor: colors.warning,
    backgroundColor: '#FFF8F0',
  },
  diffSection: {
    width: 64,
    alignItems: 'center',
  },
  diffValue: {
    ...typography.label,
    fontWeight: '700',
  },
  diffLabel: {
    ...typography.caption,
    fontSize: 9,
    marginTop: 1,
    textAlign: 'center',
  },
  diffPlaceholder: {
    ...typography.body,
    color: colors.border,
  },
});

// ---------- Сводная карточка ----------

function SummaryCard({ summary, t }) {
  if (summary.checked === 0) return null;

  return (
    <Card variant="surface" style={summaryStyles.card}>
      <Text style={summaryStyles.title}>
        {t('inventory_summaryTitle', 'Итог инвентаризации')}
      </Text>
      <View style={summaryStyles.row}>
        <SummaryItem label={t('inventory_checked', 'Проверено')} value={summary.checked} color={colors.textPrimary} />
        <SummaryItem label={t('inventory_matched', 'Совпадают')} value={summary.matched} color={colors.success} />
        <SummaryItem label={t('inventory_shortage', 'Недостача')} value={summary.shortage} color={colors.error} />
        <SummaryItem label={t('inventory_surplus', 'Излишек')} value={summary.surplus} color={colors.warning} />
      </View>
      {summary.checked > 0 && (
        <View style={summaryStyles.totalRow}>
          <Text style={summaryStyles.totalLabel}>
            {t('inventory_totalDiff', 'Общее расхождение')}:
          </Text>
          <Text style={[summaryStyles.totalValue, {
            color: summary.totalDiff === 0 ? colors.success
              : summary.totalDiff > 0 ? colors.warning
              : colors.error
          }]}>
            {summary.totalDiff > 0 ? '+' : ''}{summary.totalDiff} {t('pieces_short', 'шт.')}
          </Text>
        </View>
      )}
    </Card>
  );
}

function SummaryItem({ label, value, color }) {
  return (
    <View style={summaryStyles.item}>
      <Text style={[summaryStyles.value, { color }]}>{value}</Text>
      <Text style={summaryStyles.label}>{label}</Text>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
    marginTop: spacing.md,
  },
  title: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  item: {
    alignItems: 'center',
  },
  value: {
    ...typography.h2,
    fontWeight: '700',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  totalValue: {
    ...typography.h3,
    fontWeight: '700',
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
    ...typography.h2,
    color: colors.textOnPrimary,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textLight,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },

  // Поиск
  searchContainer: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },

  // Прогресс
  progressBar: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  progressText: {
    ...typography.bodySmall,
    color: colors.textLight,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.success + '18',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  matchText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
  },
  shortageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.error + '18',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  shortageText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
  },

  // Список
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },

  // Пустое состояние
  emptyContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxxl * 2,
    gap: spacing.md,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textLight,
  },

  // Нижняя панель с кнопкой
  bottomBar: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.borderOnDark,
  },
});
