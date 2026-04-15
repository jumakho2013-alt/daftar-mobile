import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Camera,
  Search,
  X,
  ChevronDown,
  Barcode,
  User,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarToast } from '../../components';
import useInvoiceStore from '../../store/useInvoiceStore';
import useProductStore from '../../store/useProductStore';

// Генерация ID (вынесено на уровень модуля — не пересоздаётся)
const generateId = () =>
  'inv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Генерация ID для поставщика
const generateSupplierId = () =>
  'sup_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Получить сегодняшнюю дату в формате YYYY-MM-DD
const todayIso = () => new Date().toISOString().slice(0, 10);

// Форматирование суммы
const formatAmount = (num) =>
  (num || 0).toLocaleString('ru-TJ', { maximumFractionDigits: 2 });

/**
 * Экран создания накладной
 */
export default function CreateInvoiceScreen({ navigation }) {
  const { t } = useTranslation();
  const addInvoice = useInvoiceStore((s) => s.addInvoice);
  const suppliers = useInvoiceStore((s) => s.suppliers);
  const addSupplier = useInvoiceStore((s) => s.addSupplier);
  const products = useProductStore((s) => s.products);
  const increaseStock = useProductStore((s) => s.increaseStock);
  const decreaseStock = useProductStore((s) => s.decreaseStock);

  const [type, setType] = useState('incoming');

  // Поставщик — хранит выбранного (объект) или null
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  // Для нового поставщика, вводимого инлайн
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [supplierPickerVisible, setSupplierPickerVisible] = useState(false);
  const [addingNewSupplier, setAddingNewSupplier] = useState(false);

  const [date, setDate] = useState(todayIso());
  const [items, setItems] = useState([]);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState(null);

  // Статус оплаты
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [amountPaid, setAmountPaid] = useState('');

  const [pickerVisible, setPickerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Итоговая сумма
  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + (item.total || 0), 0),
    [items]
  );

  // Фильтрация товаров по поиску
  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;
    const lower = searchQuery.toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(lower));
  }, [products, searchQuery]);

  // Имя поставщика для отображения
  const supplierDisplayName = selectedSupplier
    ? selectedSupplier.name
    : '';

  // Открыть пикер поставщика
  const handleOpenSupplierPicker = useCallback(() => {
    setAddingNewSupplier(false);
    setNewSupplierName('');
    setNewSupplierPhone('');
    setSupplierPickerVisible(true);
  }, []);

  // Выбрать поставщика из списка
  const handleSelectSupplier = useCallback((supplier) => {
    setSelectedSupplier(supplier);
    setSupplierPickerVisible(false);
  }, []);

  // Сохранить нового поставщика
  const handleSaveNewSupplier = useCallback(() => {
    if (!newSupplierName.trim()) return;
    const supplier = {
      id: generateSupplierId(),
      name: newSupplierName.trim(),
      phone: newSupplierPhone.trim(),
      note: '',
      created_at: new Date().toISOString(),
    };
    addSupplier(supplier);
    setSelectedSupplier(supplier);
    setSupplierPickerVisible(false);
    setAddingNewSupplier(false);
    setNewSupplierName('');
    setNewSupplierPhone('');
  }, [newSupplierName, newSupplierPhone, addSupplier]);

  // Выбрать товар из пикера
  const handleSelectProduct = useCallback((product) => {
    setItems((prev) => {
      // Если уже есть — не дублируем
      if (prev.find((i) => i.product_id === product.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          quantity: 1,
          price: type === 'incoming'
            ? (product.purchase_price || 0)
            : (product.selling_price || 0),
          total: type === 'incoming'
            ? (product.purchase_price || 0)
            : (product.selling_price || 0),
        },
      ];
    });
    setPickerVisible(false);
    setSearchQuery('');
  }, [type]);

  // Сканер штрихкода — ищем товар по штрихкоду и добавляем
  const handleBarcodeScan = useCallback(() => {
    navigation.navigate('BarcodeScanner', {
      onBarcodeScanned: (barcode) => {
        const found = products.find((p) => p.barcode === barcode);
        if (found) {
          handleSelectProduct(found);
        } else {
          // Товар не найден — ничего не делаем, навигация уже вернула нас назад
        }
      },
    });
  }, [navigation, products, handleSelectProduct]);

  // Изменить количество строки
  const handleQuantityChange = useCallback((productId, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        const qty = parseFloat(value) || 0;
        return { ...item, quantity: qty, total: qty * item.price };
      })
    );
  }, []);

  // Изменить цену строки
  const handlePriceChange = useCallback((productId, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        const price = parseFloat(value) || 0;
        return { ...item, price, total: item.quantity * price };
      })
    );
  }, []);

  // Удалить строку
  const handleRemoveItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  }, []);

  // Выбрать фото
  const handlePhoto = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.length > 0) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      // нет доступа к галерее — игнорируем тихо
    }
  }, []);

  // Сохранить накладную
  const handleSave = useCallback(() => {
    // Поставщик обязателен только если нет выбранного — допускаем пустую строку для StockIn
    const supplierName = selectedSupplier ? selectedSupplier.name : '';
    if (!supplierName && type === 'incoming') {
      setToastMessage(t('supplier_select'));
      setToastVisible(true);
      return;
    }
    if (items.length === 0) {
      setToastMessage(t('invoice_add_item'));
      setToastVisible(true);
      return;
    }

    const paid = paymentStatus === 'paid'
      ? totalAmount
      : paymentStatus === 'partial'
        ? (parseFloat(amountPaid) || 0)
        : 0;

    const invoice = {
      id: generateId(),
      type,
      supplier: supplierName,
      supplier_id: selectedSupplier?.id || null,
      supplier_phone: selectedSupplier?.phone || '',
      date,
      items,
      total_amount: totalAmount,
      payment_status: paymentStatus,
      amount_paid: paid,
      photo_uri: photoUri,
      note: note.trim(),
      created_at: new Date().toISOString(),
    };

    addInvoice(invoice);

    // Обновить остатки
    items.forEach((item) => {
      if (type === 'incoming') {
        increaseStock(item.product_id, item.quantity);
      } else {
        decreaseStock(item.product_id, item.quantity);
      }
    });

    setToastMessage(t('invoice_saved'));
    setToastVisible(true);

    setTimeout(() => {
      navigation.goBack();
    }, 1200);
  }, [
    selectedSupplier,
    items,
    type,
    date,
    totalAmount,
    paymentStatus,
    amountPaid,
    photoUri,
    note,
    addInvoice,
    increaseStock,
    decreaseStock,
    t,
    navigation,
  ]);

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
        <Text style={styles.headerTitle}>{t('invoice_new')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Карточка формы */}
        <View style={styles.card}>
          {/* Тип: Приходная / Расходная */}
          <Text style={styles.fieldLabel}>{t('invoice_incoming')} / {t('invoice_outgoing')}</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity
              style={[styles.chip, type === 'incoming' && styles.chipActive]}
              onPress={() => setType('incoming')}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, type === 'incoming' && styles.chipTextActive]}>
                {t('invoice_incoming')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, type === 'outgoing' && styles.chipActiveOutgoing]}
              onPress={() => setType('outgoing')}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, type === 'outgoing' && styles.chipTextActiveOutgoing]}>
                {t('invoice_outgoing')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Поставщик — пикер */}
          <Text style={styles.fieldLabel}>
            {type === 'incoming' ? t('invoice_supplier') : t('invoice_buyer')} *
          </Text>
          <TouchableOpacity
            style={styles.supplierPicker}
            onPress={handleOpenSupplierPicker}
            activeOpacity={0.75}
          >
            <User size={16} color={selectedSupplier ? colors.primary : colors.textSecondary} />
            <Text
              style={[
                styles.supplierPickerText,
                !selectedSupplier && styles.supplierPickerPlaceholder,
              ]}
              numberOfLines={1}
            >
              {selectedSupplier ? selectedSupplier.name : t('supplier_select')}
            </Text>
            <ChevronDown size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          {selectedSupplier?.phone ? (
            <TouchableOpacity
              style={styles.supplierPhoneRow}
              onPress={() => Linking.openURL(`tel:${selectedSupplier.phone}`)}
              activeOpacity={0.75}
            >
              <Text style={styles.supplierPhoneText}>{selectedSupplier.phone}</Text>
            </TouchableOpacity>
          ) : null}

          {/* Дата */}
          <Text style={styles.fieldLabel}>{t('invoice_date')}</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textSecondary}
          />

          {/* Статус оплаты */}
          <Text style={styles.fieldLabel}>{t('invoice_unpaid')} / {t('invoice_partial')} / {t('invoice_paid')}</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity
              style={[styles.chip, paymentStatus === 'unpaid' && styles.chipUnpaid]}
              onPress={() => setPaymentStatus('unpaid')}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, paymentStatus === 'unpaid' && styles.chipTextUnpaid]}>
                {t('invoice_unpaid')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, paymentStatus === 'partial' && styles.chipPartial]}
              onPress={() => setPaymentStatus('partial')}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, paymentStatus === 'partial' && styles.chipTextPartial]}>
                {t('invoice_partial')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, paymentStatus === 'paid' && styles.chipPaid]}
              onPress={() => setPaymentStatus('paid')}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, paymentStatus === 'paid' && styles.chipTextPaid]}>
                {t('invoice_paid')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Поле "оплачено" — только при частичной оплате */}
          {paymentStatus === 'partial' ? (
            <>
              <Text style={styles.fieldLabel}>{t('invoice_amount_paid')}</Text>
              <TextInput
                style={styles.input}
                value={amountPaid}
                onChangeText={setAmountPaid}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
              />
            </>
          ) : null}

          {/* Товары */}
          <View style={styles.sectionRow}>
            <Text style={styles.fieldLabel}>{t('invoice_items')}</Text>
            <View style={styles.itemBtnsRow}>
              <TouchableOpacity
                style={styles.barcodeBtn}
                onPress={handleBarcodeScan}
                activeOpacity={0.75}
              >
                <Barcode size={16} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addItemBtn}
                onPress={() => setPickerVisible(true)}
                activeOpacity={0.75}
              >
                <Plus size={16} color={colors.textOnPrimary} />
                <Text style={styles.addItemBtnText}>{t('invoice_add_item')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {items.map((item) => (
            <ItemRow
              key={item.product_id}
              item={item}
              onQuantityChange={handleQuantityChange}
              onPriceChange={handlePriceChange}
              onRemove={handleRemoveItem}
              t={t}
            />
          ))}

          {/* Итого */}
          {items.length > 0 ? (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t('invoice_total')}</Text>
              <Text style={styles.totalValue}>
                {formatAmount(totalAmount)} {t('currency')}
              </Text>
            </View>
          ) : null}

          {/* Примечание */}
          <Text style={styles.fieldLabel}>{t('invoice_note')}</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={note}
            onChangeText={setNote}
            placeholder={t('invoice_note')}
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {/* Фото */}
          <Text style={styles.fieldLabel}>{t('invoice_photo')}</Text>
          <TouchableOpacity
            style={styles.photoBtn}
            onPress={handlePhoto}
            activeOpacity={0.75}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
            ) : (
              <>
                <Camera size={24} color={colors.primary} />
                <Text style={styles.photoBtnText}>{t('invoice_photo')}</Text>
              </>
            )}
          </TouchableOpacity>
          {photoUri ? (
            <TouchableOpacity
              style={styles.photoRemove}
              onPress={() => setPhotoUri(null)}
            >
              <X size={16} color={colors.error} />
              <Text style={styles.photoRemoveText}>{t('delete')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Кнопка сохранить */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Text style={styles.saveButtonText}>{t('invoice_save')}</Text>
        </TouchableOpacity>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Пикер поставщика */}
      <SupplierPickerModal
        visible={supplierPickerVisible}
        suppliers={suppliers}
        addingNew={addingNewSupplier}
        newName={newSupplierName}
        newPhone={newSupplierPhone}
        onNewName={setNewSupplierName}
        onNewPhone={setNewSupplierPhone}
        onStartNew={() => setAddingNewSupplier(true)}
        onSaveNew={handleSaveNewSupplier}
        onSelect={handleSelectSupplier}
        onClose={() => setSupplierPickerVisible(false)}
        t={t}
      />

      {/* Пикер товаров */}
      <ProductPickerModal
        visible={pickerVisible}
        products={filteredProducts}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        onSelect={handleSelectProduct}
        onClose={() => {
          setPickerVisible(false);
          setSearchQuery('');
        }}
        t={t}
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

// ---------- Строка товара ----------

function ItemRow({ item, onQuantityChange, onPriceChange, onRemove, t }) {
  const handleQtyChange = useCallback(
    (v) => onQuantityChange(item.product_id, v),
    [onQuantityChange, item.product_id]
  );
  const handlePriceChange = useCallback(
    (v) => onPriceChange(item.product_id, v),
    [onPriceChange, item.product_id]
  );
  const handleRemove = useCallback(
    () => onRemove(item.product_id),
    [onRemove, item.product_id]
  );

  return (
    <View style={itemStyles.row}>
      <View style={itemStyles.nameRow}>
        <Text style={itemStyles.name} numberOfLines={1}>{item.product_name}</Text>
        <TouchableOpacity onPress={handleRemove} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <Trash2 size={16} color={colors.error} />
        </TouchableOpacity>
      </View>
      <View style={itemStyles.inputsRow}>
        <View style={itemStyles.inputGroup}>
          <Text style={itemStyles.inputLabel}>{t('product_quantity')}</Text>
          <TextInput
            style={itemStyles.input}
            value={String(item.quantity)}
            onChangeText={handleQtyChange}
            keyboardType="decimal-pad"
            selectTextOnFocus
          />
        </View>
        <View style={itemStyles.inputGroup}>
          <Text style={itemStyles.inputLabel}>{t('product_selling_price')}</Text>
          <TextInput
            style={itemStyles.input}
            value={String(item.price)}
            onChangeText={handlePriceChange}
            keyboardType="decimal-pad"
            selectTextOnFocus
          />
        </View>
        <View style={itemStyles.totalGroup}>
          <Text style={itemStyles.inputLabel}>{t('invoice_total')}</Text>
          <Text style={itemStyles.totalText}>
            {(item.total || 0).toLocaleString('ru-TJ', { maximumFractionDigits: 2 })}
          </Text>
        </View>
      </View>
    </View>
  );
}

const itemStyles = StyleSheet.create({
  row: {
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  name: {
    flex: 1,
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginRight: spacing.sm,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  inputGroup: {
    flex: 1,
  },
  totalGroup: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  inputLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    ...typography.bodySmall,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
  },
  totalText: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    paddingVertical: spacing.xs,
  },
});

// ---------- Модальный пикер поставщика ----------

function SupplierPickerModal({
  visible, suppliers, addingNew,
  newName, newPhone, onNewName, onNewPhone,
  onStartNew, onSaveNew, onSelect, onClose, t,
}) {
  const renderItem = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={suppPickerStyles.item}
        onPress={() => onSelect(item)}
        activeOpacity={0.75}
      >
        <View style={suppPickerStyles.itemIcon}>
          <User size={16} color={colors.primary} />
        </View>
        <View style={suppPickerStyles.itemInfo}>
          <Text style={suppPickerStyles.itemName}>{item.name}</Text>
          {item.phone ? (
            <Text style={suppPickerStyles.itemPhone}>{item.phone}</Text>
          ) : null}
        </View>
      </TouchableOpacity>
    ),
    [onSelect]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={suppPickerStyles.overlay}>
        <View style={suppPickerStyles.sheet}>
          {/* Шапка */}
          <View style={suppPickerStyles.header}>
            <Text style={suppPickerStyles.title}>{t('supplier_select')}</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Форма нового поставщика */}
          {addingNew ? (
            <View style={suppPickerStyles.newForm}>
              <TextInput
                style={suppPickerStyles.newInput}
                value={newName}
                onChangeText={onNewName}
                placeholder={t('supplier_name')}
                placeholderTextColor={colors.textSecondary}
                autoFocus
              />
              <TextInput
                style={suppPickerStyles.newInput}
                value={newPhone}
                onChangeText={onNewPhone}
                placeholder={t('supplier_phone')}
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
              />
              <TouchableOpacity
                style={suppPickerStyles.saveNewBtn}
                onPress={onSaveNew}
                activeOpacity={0.8}
              >
                <Text style={suppPickerStyles.saveNewBtnText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Кнопка добавить нового */}
              <TouchableOpacity
                style={suppPickerStyles.addNewBtn}
                onPress={onStartNew}
                activeOpacity={0.75}
              >
                <Plus size={16} color={colors.primary} />
                <Text style={suppPickerStyles.addNewBtnText}>{t('supplier_new')}</Text>
              </TouchableOpacity>

              {/* Список поставщиков */}
              {suppliers.length === 0 ? (
                <View style={suppPickerStyles.emptyState}>
                  <Text style={suppPickerStyles.emptyText}>{t('supplier_select')}</Text>
                </View>
              ) : (
                <FlatList
                  data={suppliers}
                  keyExtractor={keyExtractor}
                  renderItem={renderItem}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={suppPickerStyles.list}
                />
              )}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const suppPickerStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '70%',
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  addNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderStyle: 'dashed',
  },
  addNewBtnText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.primary,
  },
  newForm: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  newInput: {
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveNewBtn: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  saveNewBtnText: {
    ...typography.button,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  itemPhone: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});

// ---------- Модальный пикер товаров ----------

function ProductPickerModal({ visible, products, searchQuery, onSearch, onSelect, onClose, t }) {
  const renderItem = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={pickerStyles.item}
        onPress={() => onSelect(item)}
        activeOpacity={0.75}
      >
        <Text style={pickerStyles.itemName}>{item.name}</Text>
        <Text style={pickerStyles.itemStock}>
          {item.quantity} {t('pieces_short')}
        </Text>
      </TouchableOpacity>
    ),
    [onSelect, t]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={pickerStyles.overlay}>
        <View style={pickerStyles.sheet}>
          {/* Шапка */}
          <View style={pickerStyles.header}>
            <Text style={pickerStyles.title}>{t('invoice_add_item')}</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Поиск */}
          <View style={pickerStyles.searchRow}>
            <Search size={18} color={colors.textSecondary} />
            <TextInput
              style={pickerStyles.searchInput}
              value={searchQuery}
              onChangeText={onSearch}
              placeholder={t('search')}
              placeholderTextColor={colors.textSecondary}
              autoFocus
            />
          </View>

          {/* Список */}
          <FlatList
            data={products}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={pickerStyles.list}
          />
        </View>
      </View>
    </Modal>
  );
}

const pickerStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '75%',
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.md,
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemName: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  itemStock: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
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

  // Скролл
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },

  // Карточка
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.medium,
    marginBottom: spacing.xl,
  },

  // Поля
  fieldLabel: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputMultiline: {
    minHeight: 72,
    paddingTop: spacing.sm,
  },

  // Пикер поставщика
  supplierPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  supplierPickerText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  supplierPickerPlaceholder: {
    color: colors.textSecondary,
  },
  supplierPhoneRow: {
    marginTop: spacing.xs,
    paddingLeft: spacing.xs,
  },
  supplierPhoneText: {
    ...typography.caption,
    color: colors.primary,
    textDecorationLine: 'underline',
  },

  // Тип (чипы)
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  chip: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primaryTint,
  },
  chipActive: {
    backgroundColor: '#E8F5E2',
    borderColor: '#A8D8A0',
  },
  chipActiveOutgoing: {
    backgroundColor: '#E2EAF5',
    borderColor: '#A0B8D8',
  },
  // Статус оплаты — чипы
  chipUnpaid: {
    backgroundColor: '#FDECEA',
    borderColor: '#E8A09A',
  },
  chipPartial: {
    backgroundColor: '#FEF3E2',
    borderColor: '#E8C478',
  },
  chipPaid: {
    backgroundColor: '#E8F5E2',
    borderColor: '#A8D8A0',
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#3A6A2A',
  },
  chipTextActiveOutgoing: {
    color: '#2A4A6A',
  },
  chipTextUnpaid: {
    color: '#C0392B',
  },
  chipTextPartial: {
    color: '#A0640A',
  },
  chipTextPaid: {
    color: '#3A6A2A',
  },

  // Секция товаров
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  itemBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  barcodeBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  addItemBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textOnPrimary,
  },

  // Итого
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },

  // Фото
  photoBtn: {
    height: 100,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryTint,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  photoBtnText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  photoRemove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
  photoRemoveText: {
    ...typography.caption,
    color: colors.error,
  },

  // Кнопка сохранить
  saveButton: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.medium,
  },
  saveButtonText: {
    ...typography.button,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },

  bottomPadding: {
    height: 32,
  },
});
