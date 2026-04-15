import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  CheckCircle,
  Scan,
  ArrowLeft,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows, sizes } from '../../theme';
import { SearchBar, QuickSellButton, Button, DaftarAlert, DaftarToast } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';

const { width } = Dimensions.get('window');

// Ширина кнопки быстрой продажи: 3 колонки с отступами
const QUICK_BTN_WIDTH = (width - spacing.xl * 2 - spacing.md * 2) / 3;

/**
 * Экран продажи — главный рабочий экран кассира
 *
 * Логика:
 * - Без поиска: показываем сетку QuickSellButton (закреплённые/популярные)
 * - С текстом в поиске: показываем список всех подходящих товаров
 * - Корзина всегда внизу экрана
 */
export default function SaleScreen({ navigation, route }) {
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = useState('');
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [processing, setProcessing] = useState(false);

  // Данные из сторов
  // Подписываемся на products напрямую, чтобы экран обновлялся при добавлении/изменении товаров
  const products = useProductStore((s) => s.products);
  const decreaseStock = useProductStore((s) => s.decreaseStock);

  const cart = useSaleStore((s) => s.cart);
  const cartTotal = useSaleStore((s) => s.cartTotal);
  const cartProfit = useSaleStore((s) => s.cartProfit);
  const addToCart = useSaleStore((s) => s.addToCart);
  const removeFromCart = useSaleStore((s) => s.removeFromCart);
  const setCartItemQuantity = useSaleStore((s) => s.setCartItemQuantity);
  const clearCart = useSaleStore((s) => s.clearCart);
  const completeSale = useSaleStore((s) => s.completeSale);

  // Добавление товара в чек — определяем до useEffect чтобы использовать как зависимость
  const handleAddProduct = useCallback((product) => {
    if (product.quantity <= 0) {
      setAlertConfig({
        type: 'error',
        title: t('sale_out_of_stock', 'Недостаточно товара'),
        message: t('sale_out_of_stock', 'Недостаточно товара'),
      });
      setAlertVisible(true);
      return;
    }
    addToCart(product);
  }, [addToCart, t]);

  // Обработка возврата со сканера — добавляем найденный товар в корзину
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      const scannedProduct = route?.params?.scannedProduct;
      if (scannedProduct) {
        handleAddProduct(scannedProduct);
        // Сбрасываем параметр чтобы не добавлять повторно при повторном фокусе
        navigation.setParams({ scannedProduct: undefined });
      }
    });
    return unsub;
  }, [navigation, route?.params?.scannedProduct, handleAddProduct]);

  // Товары для отображения (зависят от строки поиска)
  const displayProducts = useMemo(() => {
    if (searchQuery.trim()) {
      const lower = searchQuery.toLowerCase();
      return products.filter((p) =>
        p.name.toLowerCase().includes(lower) ||
        (p.barcode && p.barcode.includes(searchQuery))
      );
    }
    // Быстрая продажа: закреплённые + топ по продажам
    const pinned = products.filter((p) => p.is_pinned && p.quantity > 0);
    const rest = products
      .filter((p) => !p.is_pinned && p.quantity > 0)
      .sort((a, b) => (b.sales_count || 0) - (a.sales_count || 0))
      .slice(0, 12 - pinned.length);
    return [...pinned, ...rest];
  }, [searchQuery, products]);

  // Завершение продажи — без лишнего подтверждения, сразу завершаем и показываем тост
  const handleCompleteSale = useCallback(() => {
    if (cart.length === 0 || processing) return;

    setProcessing(true);

    // Уменьшаем остатки на складе
    cart.forEach((item) => {
      decreaseStock(item.product.id, item.quantity);
    });

    // Завершаем продажу и записываем в историю
    const sale = completeSale();

    if (sale) {
      setToastMessage(
        `${t('sale_success', 'Продажа оформлена!')} · ${sale.total_amount.toLocaleString()} ${t('currency', 'сом.')}`
      );
      setToastVisible(true);
    }

    // Сбрасываем через небольшую задержку после завершения анимации тоста
    setTimeout(() => setProcessing(false), 500);
  }, [cart, decreaseStock, completeSale, t, processing]);

  // Очистка корзины
  const handleClearCart = useCallback(() => {
    if (cart.length === 0) return;
    setAlertConfig({
      type: 'confirm',
      title: t('sale_clear_cart', 'Очистить чек?'),
      message: t('sale_clear_cart_desc', 'Все товары будут удалены из чека'),
      confirmText: t('sale_clear_cart', 'Очистить чек?'),
      onConfirm: () => {
        setAlertVisible(false);
        clearCart();
      },
    });
    setAlertVisible(true);
  }, [cart.length, clearCart, t]);

  const isSearchMode = searchQuery.trim().length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('sale_title', 'Продажа')}</Text>
        {cart.length > 0 && (
          <TouchableOpacity onPress={handleClearCart} style={styles.clearButton}>
            <Trash2 size={20} color={colors.error} />
          </TouchableOpacity>
        )}
      </View>

      {/* Поиск + кнопка сканера */}
      <View style={styles.searchContainer}>
        <View style={styles.searchRow}>
          <View style={styles.searchBarWrap}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('sale_title', 'Продажа') + '...'}
            />
          </View>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => navigation.navigate('BarcodeScanner', { mode: 'sale' })}
            activeOpacity={0.7}
          >
            <Scan size={22} color={colors.textOnPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {/* Сетка быстрых продаж или список поиска */}
        <View style={styles.productsSection}>
          {isSearchMode ? (
            // Режим поиска — вертикальный список
            <FlatList
              data={displayProducts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <SearchProductRow
                  product={item}
                  onPress={() => handleAddProduct(item)}
                  cartItem={cart.find((c) => c.product.id === item.id)}
                />
              )}
              contentContainerStyle={styles.searchList}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchText}>
                    {t('sale_no_products', 'Нет товаров для продажи')}
                  </Text>
                </View>
              }
            />
          ) : (
            // Режим быстрых продаж — сетка 3 колонки
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.quickGrid}
            >
              {displayProducts.length === 0 ? (
                <View style={styles.emptyQuick}>
                  <ShoppingCart size={40} color={colors.primaryLight} />
                  <Text style={styles.emptyQuickText}>
                    {t('sale_no_products', 'Нет товаров для продажи')}
                  </Text>
                </View>
              ) : (
                <View style={styles.gridRow}>
                  {displayProducts.map((product) => (
                    <View key={product.id} style={styles.gridItem}>
                      <QuickSellButton
                        name={product.name}
                        price={product.selling_price}
                        quantity={product.quantity}
                        onPress={() => handleAddProduct(product)}
                      />
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Корзина */}
        {cart.length > 0 && (
          <View style={styles.cartSection}>
            <View style={styles.cartHeader}>
              <ShoppingCart size={18} color={colors.primary} />
              <Text style={styles.cartTitle}>
                {t('sale_receipt', 'Чек:')} ({cart.reduce((s, i) => s + i.quantity, 0)} {t('pieces_short', 'шт.')})
              </Text>
            </View>

            <ScrollView
              style={styles.cartList}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {cart.map((item) => (
                <CartItem
                  key={item.product.id}
                  item={item}
                  onIncrease={() => addToCart(item.product)}
                  onDecrease={() => removeFromCart(item.product.id)}
                  onRemove={() => setCartItemQuantity(item.product.id, 0)}
                />
              ))}
            </ScrollView>

            {/* Итог */}
            <View style={styles.totalRow}>
              <View>
                <Text style={styles.totalLabel}>{t('sale_total', 'ИТОГО:')}</Text>
                <Text style={styles.profitText}>
                  {t('reports_profit', 'Прибыль')}: +{cartProfit.toLocaleString()} {t('currency', 'сом.')}
                </Text>
              </View>
              <Text style={styles.totalAmount}>{cartTotal.toLocaleString()} {t('currency', 'сом.')}</Text>
            </View>

            {/* Кнопка ПРОДАТЬ */}
            <Button
              title={t('sale_confirm', 'ПРОДАТЬ')}
              onPress={handleCompleteSale}
              loading={processing}
              style={styles.sellButton}
              icon={<CheckCircle size={20} color={colors.textPrimary} />}
            />
          </View>
        )}
      </View>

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
        onHide={() => setToastVisible(false)}
      />
    </SafeAreaView>
  );
}

// ---------- Вспомогательные компоненты ----------

// Строка товара в режиме поиска
function SearchProductRow({ product, onPress, cartItem }) {
  const { t } = useTranslation();
  const inCart = cartItem ? cartItem.quantity : 0;
  const sellingPrice = Number(product.selling_price) || 0;

  return (
    <TouchableOpacity style={searchRowStyles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={searchRowStyles.info}>
        <Text style={searchRowStyles.name} numberOfLines={1}>{product.name}</Text>
        <Text style={searchRowStyles.stock}>
          {t('sale_stock', 'Остаток')}: {product.quantity} {t('pieces_short', 'шт.')}
        </Text>
      </View>
      <View style={searchRowStyles.right}>
        <Text style={searchRowStyles.price}>{sellingPrice.toLocaleString()} {t('currency', 'сом.')}</Text>
        {inCart > 0 && (
          <View style={searchRowStyles.inCartBadge}>
            <Text style={searchRowStyles.inCartText}>{t('sale_in_cart', 'в чеке')}: {inCart}</Text>
          </View>
        )}
      </View>
      <View style={searchRowStyles.addBtn}>
        <Plus size={20} color={colors.textPrimary} />
      </View>
    </TouchableOpacity>
  );
}

const searchRowStyles = StyleSheet.create({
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
  stock: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
    marginRight: spacing.sm,
  },
  price: {
    ...typography.label,
    color: colors.primary,
  },
  inCartBadge: {
    backgroundColor: colors.primaryLight + '44',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  inCartText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// Элемент корзины с кнопками +/-
function CartItem({ item, onIncrease, onDecrease, onRemove }) {
  const { t } = useTranslation();
  const { product, quantity, selling_price } = item;
  const lineTotal = selling_price * quantity;

  return (
    <View style={cartItemStyles.row}>
      <View style={cartItemStyles.info}>
        <Text style={cartItemStyles.name} numberOfLines={1}>{product.name}</Text>
        <Text style={cartItemStyles.price}>{selling_price.toLocaleString()} {t('currency', 'сом.')} × {quantity}</Text>
      </View>

      {/* Кнопки количества */}
      <View style={cartItemStyles.controls}>
        <TouchableOpacity
          style={cartItemStyles.btn}
          onPress={quantity === 1 ? onRemove : onDecrease}
          activeOpacity={0.6}
        >
          {quantity === 1 ? (
            <Trash2 size={18} color={colors.error} />
          ) : (
            <Minus size={18} color={colors.textPrimary} />
          )}
        </TouchableOpacity>

        <Text style={cartItemStyles.qty}>{quantity}</Text>

        <TouchableOpacity style={[cartItemStyles.btn, cartItemStyles.btnPlus]} onPress={onIncrease} activeOpacity={0.6}>
          <Plus size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <Text style={cartItemStyles.lineTotal}>{lineTotal.toLocaleString()} {t('currency', 'сом.')}</Text>
    </View>
  );
}

const cartItemStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
  price: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginRight: spacing.sm,
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  btnPlus: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  qty: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
    minWidth: 28,
    textAlign: 'center',
  },
  lineTotal: {
    ...typography.label,
    color: colors.textPrimary,
    minWidth: 70,
    textAlign: 'right',
  },
});

// ---------- Основные стили ----------

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
  },
  clearButton: {
    padding: spacing.sm,
  },

  searchContainer: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchBarWrap: {
    flex: 1,
  },
  scanButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  content: {
    flex: 1,
    flexDirection: 'column',
  },

  // Секция товаров (быстрые или поиск)
  productsSection: {
    flex: 1,
  },
  quickGrid: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridItem: {
    width: QUICK_BTN_WIDTH,
  },
  searchList: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },

  // Пустые состояния
  emptyQuick: {
    alignItems: 'center',
    paddingTop: spacing.xxxl * 2,
    gap: spacing.md,
  },
  emptyQuickText: {
    ...typography.bodySmall,
    color: colors.textLight,
    textAlign: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  emptySearch: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
  },
  emptySearchText: {
    ...typography.bodySmall,
    color: colors.textLight,
  },

  // Корзина
  cartSection: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    maxHeight: '55%',
    shadowColor: '#1A2A14',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 12,
  },
  cartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cartTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1,
  },
  cartList: {
    maxHeight: 180,
  },

  // Итог
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  totalLabel: {
    ...typography.label,
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  profitText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
    marginTop: 2,
  },
  totalAmount: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },

  // Кнопка продажи
  sellButton: {
    backgroundColor: colors.primaryLight,
    minHeight: 56,
    borderRadius: borderRadius.lg,
    ...shadows.medium,
  },
});
