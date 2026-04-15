import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Input } from '../../components';
import useProductStore from '../../store/useProductStore';
import useAuthStore from '../../store/useAuthStore';

const ONBOARDING_KEY = 'daftar_onboarding_complete';
const ONBOARDING_VERSION_KEY = 'daftar_onboarding_version';
const ONBOARDING_VERSION = 'v2';

/**
 * Экран добавления первых товаров (Шаг 3 онбординга)
 * После нажатия "Готово" сохраняет данные и переходит в приложение
 */
export default function AddFirstProductsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { storeName = '', businessType = '' } = route.params || {};

  const addProduct = useProductStore((s) => s.addProduct);
  const login = useAuthStore((s) => s.login);

  // Поля мини-формы
  const [productName, setProductName] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [quantity, setQuantity] = useState('');

  // Список добавленных товаров (локально, до финального сохранения)
  const [addedProducts, setAddedProducts] = useState([]);

  const [finishing, setFinishing] = useState(false);

  // Сброс мини-формы
  const resetForm = useCallback(() => {
    setProductName('');
    setBuyPrice('');
    setSellPrice('');
    setQuantity('');
  }, []);

  // Добавить товар в локальный список
  const handleAddProduct = useCallback(() => {
    const name = productName.trim();
    if (!name) return;

    const product = {
      id: Date.now().toString(),
      name,
      purchase_price: parseFloat(buyPrice) || 0,
      selling_price: parseFloat(sellPrice) || 0,
      quantity: parseInt(quantity, 10) || 0,
      min_quantity: 5,
      sales_count: 0,
      is_pinned: false,
      created_at: new Date().toISOString(),
    };

    setAddedProducts((prev) => [...prev, product]);
    resetForm();
  }, [productName, buyPrice, sellPrice, quantity, resetForm]);

  // Завершить онбординг: сохранить всё и войти
  const handleFinish = useCallback(async () => {
    setFinishing(true);
    try {
      // Сохраняем товары в стор
      addedProducts.forEach((p) => addProduct(p));

      // Создаём базового пользователя с именем магазина из онбординга
      const mockUser = {
        id: 'onboarding-user',
        phone: '',
        name: t('auth_default_user', 'Пользователь'),
        store_name: storeName || t('auth_default_store', 'Мой магазин'),
        business_type: businessType,
      };
      await login(mockUser, 'onboarding-token');

      // Отмечаем онбординг как пройденный
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      await AsyncStorage.setItem(ONBOARDING_VERSION_KEY, ONBOARDING_VERSION);

      // Навигация сбрасывается автоматически через AppNavigator
      // (isAuthenticated станет true → показывается MainStack)
    } catch (e) {
      // Даже при ошибке идём дальше — не блокируем пользователя
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      await AsyncStorage.setItem(ONBOARDING_VERSION_KEY, ONBOARDING_VERSION);
      const mockUser = {
        id: 'onboarding-user',
        phone: '',
        name: t('auth_default_user', 'Пользователь'),
        store_name: storeName || t('auth_default_store', 'Мой магазин'),
      };
      await login(mockUser, 'onboarding-token');
    } finally {
      setFinishing(false);
    }
  }, [addedProducts, addProduct, login, storeName, businessType]);

  const canAddProduct = productName.trim().length > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Заголовок */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {t('onboarding_add_products_title', '3-5 мол илова кунед')}
            </Text>
            <Text style={styles.subtitle}>
              {t('onboarding_add_products_subtitle', 'Остальные добавите позже')}
            </Text>
          </View>

          {/* Форма добавления */}
          <View style={styles.card}>
            <Input
              value={productName}
              onChangeText={setProductName}
              placeholder={t('product_name', 'Название')}
            />

            <View style={styles.priceRow}>
              <View style={styles.priceField}>
                <Input
                  value={buyPrice}
                  onChangeText={setBuyPrice}
                  placeholder={t('product_purchase_price', 'Цена закупки')}
                  keyboardType="numeric"
                  suffix={t('currency', 'сом.')}
                  style={styles.halfInput}
                />
              </View>
              <View style={styles.priceField}>
                <Input
                  value={sellPrice}
                  onChangeText={setSellPrice}
                  placeholder={t('product_selling_price', 'Цена продажи')}
                  keyboardType="numeric"
                  suffix={t('currency', 'сом.')}
                  style={styles.halfInput}
                />
              </View>
            </View>

            <View style={styles.quantityRow}>
              <View style={styles.quantityField}>
                <Input
                  value={quantity}
                  onChangeText={setQuantity}
                  placeholder={t('product_quantity', 'Количество')}
                  keyboardType="numeric"
                  suffix={t('pieces_short', 'шт.')}
                />
              </View>
              <TouchableOpacity
                style={[styles.addBtn, !canAddProduct && styles.addBtnDisabled]}
                onPress={handleAddProduct}
                disabled={!canAddProduct}
                activeOpacity={0.7}
              >
                <Text style={[styles.addBtnText, !canAddProduct && styles.addBtnTextDisabled]}>
                  {t('onboarding_add_button', 'Добавить')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Список добавленных товаров */}
          {addedProducts.length > 0 && (
            <View style={styles.productsList}>
              {addedProducts.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </View>
          )}

          {/* Нижняя кнопка */}
          <Button
            title={t('onboarding_done', 'Готово, начинаем →')}
            onPress={handleFinish}
            loading={finishing}
            style={styles.finishButton}
          />

          {addedProducts.length === 0 && (
            <Text style={styles.skipHint}>
              {t('onboarding_add_products_subtitle', 'Остальные добавите позже')}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Отдельный компонент строки товара (rerender-no-inline-components)
function ProductRow({ product }) {
  const { t } = useTranslation();
  return (
    <View style={styles.productRow}>
      <Text style={styles.productName} numberOfLines={1}>
        {product.name}
      </Text>
      <Text style={styles.productPrice}>
        {product.selling_price > 0 ? `${product.selling_price} ${t('currency', 'сом.')}` : '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Заголовок
  header: {
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
  },
  title: {
    ...typography.h1,
    color: colors.textOnPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    lineHeight: 22,
  },

  // Карточка формы
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.medium,
  },

  // Строка цен
  priceRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priceField: {
    flex: 1,
  },
  halfInput: {
    marginBottom: 0,
  },

  // Строка количества + кнопка
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  quantityField: {
    flex: 1,
  },
  addBtn: {
    height: 48,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  addBtnDisabled: {
    backgroundColor: colors.border,
  },
  addBtnText: {
    ...typography.buttonSmall,
    color: colors.textOnPrimary,
    fontWeight: '600',
  },
  addBtnTextDisabled: {
    color: colors.textSecondary,
  },

  // Список добавленных товаров
  productsList: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  productRow: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.small,
  },
  productName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
    flex: 1,
    marginRight: spacing.md,
  },
  productPrice: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },

  // Нижние элементы
  finishButton: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  skipHint: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 18,
  },
});
