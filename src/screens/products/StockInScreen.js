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
import { ArrowLeft, Package, TrendingUp, Plus } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Input, Card, DaftarToast } from '../../components';
import useProductStore from '../../store/useProductStore';
import useInvoiceStore from '../../store/useInvoiceStore';

// Генерация ID для накладной
const generateInvoiceId = () =>
  'inv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/**
 * Экран прихода товара (увеличение остатка на складе)
 *
 * - Показывает текущий остаток товара
 * - Позволяет ввести количество прихода и новую закупочную цену
 * - Показывает итоговый новый остаток
 */
export default function StockInScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { productId } = route.params || {};

  const products = useProductStore((s) => s.products);
  const increaseStock = useProductStore((s) => s.increaseStock);
  const updateProduct = useProductStore((s) => s.updateProduct);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);

  // Находим товар по ID
  const product = useMemo(
    () => (productId ? products.find((p) => p.id === productId) : null),
    [products, productId]
  );

  // Поля формы
  const [incomingQty, setIncomingQty] = useState('');
  const [newPurchasePrice, setNewPurchasePrice] = useState(
    product ? String(product.purchase_price ?? '') : ''
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Вычисляем новый итоговый остаток
  const newTotal = useMemo(() => {
    const incoming = parseInt(incomingQty, 10);
    if (!product || isNaN(incoming) || incoming <= 0) return null;
    return product.quantity + incoming;
  }, [incomingQty, product]);

  // Средняя закупочная цена (по входящей партии)
  const avgPrice = useMemo(() => {
    if (!product) return null;
    const incoming = parseInt(incomingQty, 10);
    const newPrice = parseFloat(newPurchasePrice);
    if (isNaN(incoming) || incoming <= 0 || isNaN(newPrice) || newPrice <= 0) return null;

    // Средневзвешенная цена
    const totalItems = product.quantity + incoming;
    const totalCost = product.purchase_price * product.quantity + newPrice * incoming;
    return totalItems > 0 ? +(totalCost / totalItems).toFixed(2) : newPrice;
  }, [incomingQty, newPurchasePrice, product]);

  // Валидация
  const validate = useCallback(() => {
    const newErrors = {};
    const qty = parseInt(incomingQty, 10);
    const price = parseFloat(newPurchasePrice);

    if (!incomingQty || isNaN(qty) || qty <= 0) {
      newErrors.incomingQty = t('stock_in_qtyRequired', 'Введите количество товара');
    }
    if (!newPurchasePrice || isNaN(price) || price <= 0) {
      newErrors.newPurchasePrice = t('stock_in_priceRequired', 'Введите корректную цену');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [incomingQty, newPurchasePrice, t]);

  // Подтверждение прихода
  const handleConfirm = useCallback(async () => {
    if (!validate()) return;

    const incoming = parseInt(incomingQty, 10);

    setSaving(true);
    try {
      await new Promise((r) => setTimeout(r, 300));

      // Увеличиваем остаток
      increaseStock(productId, incoming);

      // Обновляем закупочную цену (средневзвешенную)
      if (avgPrice !== null) {
        updateProduct(productId, { purchase_price: avgPrice });
      }

      // Автоматически создаём входящую накладную
      const price = parseFloat(newPurchasePrice) || 0;
      const invoiceTotal = incoming * price;
      addInvoice({
        id: generateInvoiceId(),
        type: 'incoming',
        supplier: '',
        supplier_id: null,
        date: new Date().toISOString().slice(0, 10),
        items: [
          {
            product_id: productId,
            product_name: product.name,
            quantity: incoming,
            price,
            total: invoiceTotal,
          },
        ],
        total_amount: invoiceTotal,
        payment_status: 'paid',
        amount_paid: invoiceTotal,
        photo_uri: null,
        note: '',
        created_at: new Date().toISOString(),
      });

      setToastMessage(
        `${t('stock_in_added', 'Добавлено')}: ${incoming} ${t('pieces_short', 'шт.')} · ` +
        `${t('stock_in_newTotal', 'Новый остаток')}: ${newTotal} ${t('pieces_short', 'шт.')}`
      );
      setToastVisible(true);
    } catch {
      // В случае ошибки просто завершаем — в MVP данные локальные
    } finally {
      setSaving(false);
    }
  }, [validate, incomingQty, increaseStock, updateProduct, productId, avgPrice, newTotal, t, addInvoice, product, newPurchasePrice]);

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>{t('product_detail_not_found', 'Товар не найден')}</Text>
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('stock_in_title', 'Приход товара')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Карточка товара */}
        <Card variant="surface" style={styles.productCard}>
          <View style={styles.productHeader}>
            <View style={styles.productIcon}>
              <Package size={24} color={colors.primary} />
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{product.name}</Text>
              {product.category && (
                <Text style={styles.productCategory}>{product.category}</Text>
              )}
            </View>
          </View>

          {/* Текущий остаток */}
          <View style={styles.currentStockRow}>
            <Text style={styles.currentStockLabel}>
              {t('stock_in_currentStock', 'Текущий остаток')}
            </Text>
            <Text style={styles.currentStockValue}>
              {product.quantity} {t('pieces_short', 'шт.')}
            </Text>
          </View>

          {/* Текущая закупочная цена */}
          <View style={styles.currentStockRow}>
            <Text style={styles.currentStockLabel}>
              {t('stock_in_currentPrice', 'Закупочная цена')}
            </Text>
            <Text style={styles.currentPriceValue}>
              {(Number(product.purchase_price) || 0).toLocaleString()} {t('currency', 'сом.')}
            </Text>
          </View>
        </Card>

        <View style={styles.formSection}>
          {/* Количество прихода */}
          <Input
            label={t('stock_in_incomingQty', 'Количество прихода *')}
            value={incomingQty}
            onChangeText={(v) => {
              setIncomingQty(v);
              if (errors.incomingQty) setErrors((e) => ({ ...e, incomingQty: '' }));
            }}
            placeholder="0"
            keyboardType="number-pad"
            suffix={t('pieces_short', 'шт.')}
            error={errors.incomingQty}
          />

          {/* Новая закупочная цена */}
          <Input
            label={t('stock_in_newPurchasePrice', 'Закупочная цена этой партии *')}
            value={newPurchasePrice}
            onChangeText={(v) => {
              setNewPurchasePrice(v);
              if (errors.newPurchasePrice) setErrors((e) => ({ ...e, newPurchasePrice: '' }));
            }}
            placeholder={String(product.purchase_price)}
            keyboardType="decimal-pad"
            suffix={t('currency', 'сом.')}
            error={errors.newPurchasePrice}
          />

          {/* Итоговая информация */}
          {newTotal !== null && (
            <Card variant="surface" style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  {t('stock_in_newTotal', 'Новый остаток')}
                </Text>
                <Text style={styles.summaryValue}>
                  {newTotal} {t('pieces_short', 'шт.')}
                </Text>
              </View>

              {avgPrice !== null && avgPrice !== product.purchase_price && (
                <View style={styles.summaryRow}>
                  <View style={styles.summaryLabelRow}>
                    <TrendingUp size={14} color={colors.textSecondary} />
                    <Text style={styles.summaryLabel}>
                      {t('stock_in_avgPrice', 'Средняя закупочная')}
                    </Text>
                  </View>
                  <Text style={styles.summaryValueSecondary}>
                    {avgPrice.toLocaleString()} {t('currency', 'сом.')}
                  </Text>
                </View>
              )}

              <Text style={styles.summaryHint}>
                {t('stock_in_avgPriceHint', 'Закупочная цена будет пересчитана как средневзвешенная')}
              </Text>
            </Card>
          )}

          {/* Кнопка подтверждения */}
          <Button
            title={t('stock_in_confirm', 'Оформить приход')}
            onPress={handleConfirm}
            loading={saving}
            disabled={!incomingQty || !newPurchasePrice}
            icon={<Plus size={20} color={colors.textPrimary} />}
            style={styles.confirmButton}
          />

          {/* Кнопка отмены */}
          <Button
            title={t('cancel', 'Отмена')}
            onPress={() => navigation.goBack()}
            variant="ghost"
            style={styles.cancelButton}
          />
        </View>
      </ScrollView>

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
    ...typography.h2,
    color: colors.textOnPrimary,
  },

  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Карточка товара
  productCard: {
    marginBottom: spacing.xl,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  productIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  productCategory: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  currentStockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  currentStockLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  currentStockValue: {
    ...typography.label,
    fontWeight: '700',
    color: colors.primary,
  },
  currentPriceValue: {
    ...typography.label,
    color: colors.textPrimary,
  },

  // Форма
  formSection: {},

  // Итоговая карточка
  summaryCard: {
    marginBottom: spacing.xl,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  summaryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  summaryValue: {
    ...typography.h3,
    color: colors.primary,
  },
  summaryValueSecondary: {
    ...typography.label,
    color: colors.textPrimary,
  },
  summaryHint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    lineHeight: 16,
  },

  confirmButton: {
    marginBottom: spacing.sm,
  },
  cancelButton: {},
});
