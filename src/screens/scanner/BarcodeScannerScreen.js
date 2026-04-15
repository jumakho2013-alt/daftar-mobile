import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTranslation } from 'react-i18next';
import { X, ShoppingCart, Check } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, DaftarAlert } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';

const { width, height } = Dimensions.get('window');
const SCAN_WINDOW_SIZE = width * 0.65;
const SCAN_WINDOW_TOP = (height - SCAN_WINDOW_SIZE) / 2 - 60;

const SUPPORTED_BARCODE_TYPES = [
  'ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39',
];

/**
 * Сканер штрихкодов
 *
 * mode='sale': сканируем → товар добавляется в чек → сканер остаётся открытым
 *              Внизу показываем мини-чек. Кнопка "Готово" → обратно на экран продажи.
 * mode='product': сканируем → возвращаем штрихкод → закрываем сканер
 */
export default function BarcodeScannerScreen({ navigation, route }) {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lastScanned, setLastScanned] = useState(null); // {name, qty} — показать что добавили
  const [notFoundAlert, setNotFoundAlert] = useState({ visible: false, barcode: '' });

  const products = useProductStore((s) => s.products);
  const cart = useSaleStore((s) => s.cart);
  const cartTotal = useSaleStore((s) => s.cartTotal);
  const addToCart = useSaleStore((s) => s.addToCart);

  const mode = route?.params?.mode || 'sale';

  // Найти товар по штрихкоду
  const findByBarcode = useCallback(
    (barcode) => products.find((p) => p.barcode && p.barcode === barcode) || null,
    [products]
  );

  // Количество товаров в чеке
  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleBarcodeScanned = useCallback(
    ({ data }) => {
      if (scanned) return;
      setScanned(true);

      if (mode === 'product') {
        // Режим добавления товара — вернуть штрихкод и закрыть
        navigation.navigate('AddProduct', { scannedBarcode: data });
        return;
      }

      // Режим продажи — добавить в чек, НЕ закрывать сканер
      const found = findByBarcode(data);

      if (found) {
        addToCart(found);
        setLastScanned({ name: found.name, price: found.selling_price });

        // Через 1.5 сек убираем баннер и разрешаем сканировать снова
        setTimeout(() => {
          setLastScanned(null);
          setScanned(false);
        }, 1500);
      } else {
        setNotFoundAlert({ visible: true, barcode: data });
      }
    },
    [scanned, mode, findByBarcode, addToCart, navigation]
  );

  // Сброс при возврате на экран
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      setScanned(false);
      setLastScanned(null);
    });
    return unsub;
  }, [navigation]);

  // Кнопка "Готово" — вернуться на экран продажи
  const handleDone = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // === Экран без разрешения ===
  if (!permission) {
    return <View style={styles.safe} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TouchableOpacity style={styles.closeAbsolute} onPress={() => navigation.goBack()}>
          <X size={24} color={colors.textOnPrimary} />
        </TouchableOpacity>
        <View style={styles.permissionContainer}>
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>
              {t('scanner_permission', 'Нужен доступ к камере')}
            </Text>
            <Text style={styles.permissionDesc}>
              {t('scanner_permission_desc', 'Для сканирования штрихкодов нужен доступ к камере')}
            </Text>
            <Button
              title={t('scanner_grant', 'Разрешить камеру')}
              onPress={requestPermission}
              style={styles.grantButton}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // === Камера готова ===
  return (
    <View style={styles.safe}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: SUPPORTED_BARCODE_TYPES }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      {/* Оверлей */}
      <View style={styles.overlayTop} />
      <View style={styles.overlayRow}>
        <View style={styles.overlaySide} />
        <View style={styles.scanWindow}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
        </View>
        <View style={styles.overlaySide} />
      </View>
      <View style={styles.overlayBottom} />

      {/* Верхняя панель */}
      <SafeAreaView style={styles.topBar} edges={['top']}>
        <View style={styles.topBarInner}>
          <Text style={styles.hintText}>
            {t('scanner_hint', 'Наведите камеру на штрихкод')}
          </Text>
          <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
            <X size={22} color={colors.white} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Баннер: товар добавлен */}
      {lastScanned && (
        <View style={styles.addedBanner}>
          <Check size={18} color="#4A7A3A" />
          <Text style={styles.addedText}>
            {lastScanned.name} · {lastScanned.price} {t('currency', 'сом.')}
          </Text>
        </View>
      )}

      {/* Нижняя панель: мини-чек + кнопка Готово (только в режиме продажи) */}
      {mode === 'sale' && (
        <SafeAreaView style={styles.bottomBar} edges={['bottom']}>
          <View style={styles.bottomInner}>
            {/* Мини-чек */}
            <View style={styles.miniCart}>
              <ShoppingCart size={20} color={colors.primary} />
              <Text style={styles.miniCartText}>
                {cartItemsCount} {t('pieces_short', 'шт.')}
              </Text>
              <Text style={styles.miniCartTotal}>
                {cartTotal.toLocaleString()} {t('currency', 'сом.')}
              </Text>
            </View>

            {/* Кнопка Готово */}
            <TouchableOpacity
              style={[styles.doneButton, cartItemsCount === 0 && styles.doneButtonDisabled]}
              onPress={handleDone}
              activeOpacity={0.7}
            >
              <Text style={styles.doneButtonText}>
                {t('done', 'Готово')} →
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      )}

      {/* Алерт: товар не найден */}
      <DaftarAlert
        visible={notFoundAlert.visible}
        type="confirm"
        title={t('scanner_not_found', 'Товар не найден')}
        message={`${t('scanner_not_found_desc', 'Создать новый товар с этим штрихкодом?')}\n\n${notFoundAlert.barcode}`}
        confirmText={t('scanner_create', 'Создать товар')}
        cancelText={t('cancel', 'Отмена')}
        onClose={() => {
          setNotFoundAlert({ visible: false, barcode: '' });
          setTimeout(() => setScanned(false), 500);
        }}
        onConfirm={() => {
          setNotFoundAlert({ visible: false, barcode: '' });
          navigation.navigate('AddProduct', { scannedBarcode: notFoundAlert.barcode });
        }}
      />
    </View>
  );
}

const OVERLAY_COLOR = 'rgba(47, 56, 40, 0.78)';
const CORNER_SIZE = 24;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.primaryDark,
  },

  // Оверлей
  overlayTop: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: SCAN_WINDOW_TOP,
    backgroundColor: OVERLAY_COLOR,
  },
  overlayRow: {
    position: 'absolute', top: SCAN_WINDOW_TOP, left: 0, right: 0,
    height: SCAN_WINDOW_SIZE,
    flexDirection: 'row',
  },
  overlaySide: { flex: 1, backgroundColor: OVERLAY_COLOR },
  overlayBottom: {
    position: 'absolute', top: SCAN_WINDOW_TOP + SCAN_WINDOW_SIZE, left: 0, right: 0, bottom: 0,
    backgroundColor: OVERLAY_COLOR,
  },

  // Окно сканирования
  scanWindow: { width: SCAN_WINDOW_SIZE, height: SCAN_WINDOW_SIZE, position: 'relative' },

  // Уголки
  corner: {
    position: 'absolute', width: CORNER_SIZE, height: CORNER_SIZE,
    borderColor: colors.surface, borderWidth: CORNER_THICKNESS,
  },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 4 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 4 },

  // Верхняя панель
  topBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBarInner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
  },
  hintText: { ...typography.bodySmall, color: colors.white, flex: 1, marginRight: spacing.md },
  closeButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },
  closeAbsolute: {
    position: 'absolute', top: spacing.xxxl, right: spacing.xl, zIndex: 10,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Баннер "Товар добавлен"
  addedBanner: {
    position: 'absolute',
    top: SCAN_WINDOW_TOP - 50,
    left: spacing.xl, right: spacing.xl,
    backgroundColor: '#E8F5E2',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    ...shadows.medium,
  },
  addedText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: '#2D5A1E',
    flex: 1,
  },

  // Нижняя панель с мини-чеком
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    ...shadows.large,
  },
  bottomInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  miniCart: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  miniCartText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  miniCartTotal: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: 'auto',
  },
  doneButton: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  doneButtonDisabled: {
    opacity: 0.5,
  },
  doneButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },

  // Разрешение камеры
  permissionContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  permissionCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.lg,
    padding: spacing.xl, width: '100%', alignItems: 'center',
    ...shadows.large,
  },
  permissionTitle: {
    ...typography.h3, color: colors.textPrimary,
    textAlign: 'center', marginBottom: spacing.md,
  },
  permissionDesc: {
    ...typography.bodySmall, color: colors.textSecondary,
    textAlign: 'center', marginBottom: spacing.xl, lineHeight: 22,
  },
  grantButton: { width: '100%' },
});
