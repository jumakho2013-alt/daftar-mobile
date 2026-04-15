import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ChevronDown,
  Check,
  ScanLine,
} from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Input } from '../../components';
import useProductStore from '../../store/useProductStore';

/**
 * Экран добавления нового товара
 */
export default function AddProductScreen({ navigation, route }) {
  const { t } = useTranslation();
  const addProduct = useProductStore((s) => s.addProduct);
  const categories = useProductStore((s) => s.categories);

  const [form, setForm] = useState({
    name: '',
    category: '',
    purchase_price: '',
    selling_price: '',
    quantity: '',
    min_quantity: '',
    barcode: '',
  });

  const [errors, setErrors] = useState({});
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  // Штрихкод со сканера
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      const scannedBarcode = route?.params?.scannedBarcode;
      if (scannedBarcode) {
        setForm((prev) => ({ ...prev, barcode: scannedBarcode }));
        navigation.setParams({ scannedBarcode: undefined });
      }
    });
    return unsub;
  }, [navigation, route?.params?.scannedBarcode]);

  const updateField = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }, [errors]);

  const validate = useCallback(() => {
    const newErrors = {};
    if (!form.name.trim()) {
      newErrors.name = t('product_nameRequired', 'Введите название товара');
    }
    if (!form.purchase_price || Number(form.purchase_price) <= 0) {
      newErrors.purchase_price = t('product_priceRequired', 'Введите корректную цену');
    }
    if (!form.selling_price || Number(form.selling_price) <= 0) {
      newErrors.selling_price = t('product_priceRequired', 'Введите корректную цену');
    }
    if (!form.quantity || Number(form.quantity) < 0) {
      newErrors.quantity = t('product_quantityRequired', 'Введите количество');
    }
    if (Number(form.selling_price) > 0 && Number(form.purchase_price) > 0 &&
        Number(form.selling_price) < Number(form.purchase_price)) {
      newErrors.selling_price = t('product_priceLow', 'Цена продажи ниже закупочной!');
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form, t]);

  const handleSave = useCallback(async () => {
    if (!validate()) return;
    setSaving(true);

    const newProduct = {
      id: Date.now().toString(),
      name: form.name.trim(),
      category: form.category.trim() || null,
      purchase_price: Number(form.purchase_price),
      selling_price: Number(form.selling_price),
      quantity: Number(form.quantity),
      min_quantity: form.min_quantity ? Number(form.min_quantity) : 5,
      barcode: form.barcode.trim() || null,
      photo_url: null,
      is_pinned: false,
      sales_count: 0,
      created_at: new Date().toISOString(),
    };

    await new Promise((r) => setTimeout(r, 200));
    addProduct(newProduct);

    if (form.category.trim()) {
      const catName = form.category.trim();
      const exists = categories.some(
        (c) => {
          const name = typeof c === 'string' ? c : c.name;
          return (name || '').toLowerCase() === catName.toLowerCase();
        }
      );
      if (!exists) {
        useProductStore.getState().addCategory({
          id: Date.now().toString(),
          name: catName,
          created_at: new Date().toISOString(),
        });
      }
    }

    setSaving(false);
    navigation.goBack();
  }, [form, validate, addProduct, categories, navigation]);

  const profit = calcProfit(form.selling_price, form.purchase_price);

  const handleSelectCategory = useCallback((cat) => {
    updateField('category', cat);
    setCategoryModalVisible(false);
  }, [updateField]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Шапка — компактная, на одном уровне */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('product_new', 'Новый товар')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Название */}
          <Input
            label={t('product_name', 'Название') + ' *'}
            value={form.name}
            onChangeText={(v) => updateField('name', v)}
            placeholder={t('product_name', 'Название')}
            error={errors.name}
            maxLength={100}
          />

          {/* Категория */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('product_category', 'Категория')}</Text>
            <TouchableOpacity
              style={styles.picker}
              onPress={() => setCategoryModalVisible(true)}
            >
              <Text style={form.category ? styles.pickerValue : styles.pickerPlaceholder}>
                {form.category || t('product_category', 'Выберите категорию')}
              </Text>
              <ChevronDown size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {form.category === '' || (form.category && !categories.some((c) => (typeof c === 'string' ? c : c.name) === form.category)) ? (
            <Input
              value={form.category}
              onChangeText={(v) => updateField('category', v)}
              placeholder={t('cat_new', 'Новая категория')}
              style={styles.newCategoryInput}
            />
          ) : null}

          <View style={styles.divider} />

          {/* Цены */}
          <Input
            label={t('product_purchase_price', 'Цена закупки') + ' *'}
            value={form.purchase_price}
            onChangeText={(v) => updateField('purchase_price', v)}
            placeholder="0"
            keyboardType="decimal-pad"
            suffix={t('currency', 'сом.')}
            error={errors.purchase_price}
          />

          <Input
            label={t('product_selling_price', 'Цена продажи') + ' *'}
            value={form.selling_price}
            onChangeText={(v) => updateField('selling_price', v)}
            placeholder="0"
            keyboardType="decimal-pad"
            suffix={t('currency', 'сом.')}
            error={errors.selling_price}
          />

          {profit !== null && (
            <View style={[styles.profitRow, profit >= 0 ? styles.profitGreen : styles.profitRed]}>
              <Text style={[styles.profitText, profit >= 0 ? styles.profitTextGreen : styles.profitTextRed]}>
                {profit >= 0
                  ? `${t('reports_profit', 'Прибыль')}: +${profit} ${t('currency', 'сом.')} (${profitPercent(form)}%)`
                  : `${t('product_priceLow', 'Убыток')}: ${profit} ${t('currency', 'сом.')}`}
              </Text>
            </View>
          )}

          <View style={styles.divider} />

          {/* Количество */}
          <Input
            label={t('product_quantity', 'Количество') + ' *'}
            value={form.quantity}
            onChangeText={(v) => updateField('quantity', v)}
            placeholder="0"
            keyboardType="number-pad"
            suffix={t('pieces_short', 'шт.')}
            error={errors.quantity}
          />

          <Input
            label={t('product_min_quantity', 'Минимальный остаток')}
            value={form.min_quantity}
            onChangeText={(v) => updateField('min_quantity', v)}
            placeholder="5"
            keyboardType="number-pad"
            suffix={t('pieces_short', 'шт.')}
          />
          <Text style={styles.hint}>
            {t('product_min_quantity_hint', 'Уведомим когда останется меньше')}
          </Text>

          <View style={styles.divider} />

          {/* Штрих-код */}
          <View style={styles.barcodeRow}>
            <View style={styles.barcodeInputWrap}>
              <Input
                label={t('product_barcode', 'Штрих-код')}
                value={form.barcode}
                onChangeText={(v) => updateField('barcode', v)}
                placeholder="1234567890123"
                keyboardType="number-pad"
              />
            </View>
            <TouchableOpacity
              style={styles.barcodeScanBtn}
              onPress={() => navigation.navigate('BarcodeScanner', { mode: 'product' })}
              activeOpacity={0.8}
            >
              <ScanLine size={22} color={colors.textOnPrimary} />
            </TouchableOpacity>
          </View>

          {/* Сохранить */}
          <Button
            title={t('save', 'Сохранить')}
            onPress={handleSave}
            loading={saving}
            style={styles.saveButton}
          />

          {/* Отступ под клавиатуру */}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Модалка категорий */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={modalStyles.overlay}>
          <View style={modalStyles.sheet}>
            <View style={modalStyles.handle} />
            <Text style={modalStyles.title}>{t('product_category', 'Категория')}</Text>
            {categories.length === 0 ? (
              <Text style={modalStyles.empty}>{t('cat_empty', 'Категорий пока нет')}</Text>
            ) : (
              <FlatList
                data={categories}
                keyExtractor={(item) => (typeof item === 'string' ? item : item.id || item.name)}
                renderItem={({ item }) => {
                  const catName = typeof item === 'string' ? item : item.name;
                  return (
                    <TouchableOpacity
                      style={modalStyles.option}
                      onPress={() => handleSelectCategory(catName)}
                    >
                      <Text style={modalStyles.optionText}>{catName}</Text>
                      {form.category === catName && <Check size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
            <TouchableOpacity
              style={modalStyles.closeButton}
              onPress={() => setCategoryModalVisible(false)}
            >
              <Text style={modalStyles.closeText}>{t('close', 'Закрыть')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function calcProfit(selling, purchase) {
  const s = Number(selling);
  const p = Number(purchase);
  if (s > 0 && p > 0) return +(s - p).toFixed(2);
  return null;
}

function profitPercent(form) {
  const s = Number(form.selling_price);
  const p = Number(form.purchase_price);
  if (p <= 0) return 0;
  return Math.round(((s - p) / p) * 100);
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    maxHeight: '70%',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md, marginBottom: spacing.lg,
  },
  title: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.lg },
  option: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  optionText: { ...typography.body, color: colors.textPrimary },
  empty: {
    ...typography.bodySmall, color: colors.textSecondary,
    textAlign: 'center', paddingVertical: spacing.xxl,
  },
  closeButton: {
    marginTop: spacing.xl, alignItems: 'center',
    paddingVertical: spacing.md, borderRadius: borderRadius.md,
  },
  closeText: { ...typography.button, color: colors.textPrimary },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },

  // Шапка — компактная
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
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
    ...typography.h3,
    color: colors.textOnPrimary,
    flex: 1,
  },
  headerSpacer: {
    width: 36,
  },

  // Скролл
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  // Категория
  fieldGroup: { marginBottom: spacing.lg },
  fieldLabel: {
    ...typography.label, color: colors.textLight,
    marginBottom: spacing.sm,
  },
  picker: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    borderRadius: borderRadius.md, height: 48, paddingHorizontal: spacing.lg,
  },
  pickerValue: { ...typography.body, color: colors.textPrimary },
  pickerPlaceholder: { ...typography.body, color: colors.textSecondary },
  newCategoryInput: { marginTop: -spacing.sm },

  divider: {
    height: 1, backgroundColor: colors.borderOnDark,
    marginVertical: spacing.lg,
  },

  // Прибыль
  profitRow: {
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    marginTop: -spacing.sm, marginBottom: spacing.md,
  },
  profitGreen: { backgroundColor: 'rgba(107, 142, 90, 0.15)' },
  profitRed: { backgroundColor: 'rgba(196, 107, 90, 0.15)' },
  profitText: { ...typography.bodySmall, fontWeight: '600' },
  profitTextGreen: { color: colors.success },
  profitTextRed: { color: colors.error },

  hint: {
    ...typography.caption, color: colors.textLight,
    marginTop: -spacing.sm, marginBottom: spacing.lg,
  },

  // Штрих-код
  barcodeRow: {
    flexDirection: 'row', alignItems: 'flex-end',
    gap: spacing.sm,
  },
  barcodeInputWrap: { flex: 1 },
  barcodeScanBtn: {
    width: 48, height: 48, borderRadius: borderRadius.md,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: spacing.lg,
  },

  saveButton: { marginTop: spacing.lg },
});
