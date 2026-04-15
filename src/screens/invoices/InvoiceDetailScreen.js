import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Download, Share2, Trash2, X, Phone, CheckCircle } from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarAlert, DaftarToast } from '../../components';
import useInvoiceStore from '../../store/useInvoiceStore';

// Форматирование суммы
const formatAmount = (num) =>
  (num || 0).toLocaleString('ru-TJ', { maximumFractionDigits: 2 });

// Форматирование даты
const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ru-TJ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

// Короткий ID для заголовка
const shortId = (id) => (id ? id.slice(-6).toUpperCase() : '');

// Конфиг статуса оплаты — на уровне модуля, не пересоздаётся
const PAYMENT_CONFIG = {
  unpaid: { bg: '#FDECEA', border: '#E8A09A', text: '#C0392B', key: 'invoice_unpaid' },
  partial: { bg: '#FEF3E2', border: '#E8C478', text: '#A0640A', key: 'invoice_partial' },
  paid: { bg: '#E8F5E2', border: '#A8D8A0', text: '#3A6A2A', key: 'invoice_paid' },
};

// Генерация HTML для PDF (вынесена за компонент — не пересоздаётся)
function buildPdfHtml(invoice, t) {
  const typeLabel = invoice.type === 'incoming'
    ? t('invoice_incoming')
    : t('invoice_outgoing');
  const supplierLabel = invoice.type === 'incoming'
    ? t('invoice_supplier')
    : t('invoice_buyer');

  const payStatus = invoice.payment_status || 'unpaid';
  const payLabel = t(PAYMENT_CONFIG[payStatus]?.key || 'invoice_unpaid');

  const rows = (invoice.items || [])
    .map(
      (item) => `
      <tr>
        <td>${item.product_name}</td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:right">${formatAmount(item.price)}</td>
        <td style="text-align:right">${formatAmount(item.total)}</td>
      </tr>`
    )
    .join('');

  const payStatusColor = payStatus === 'paid' ? '#3A6A2A' : payStatus === 'partial' ? '#A0640A' : '#C0392B';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #2D2D2D; }
    h1 { color: #5F6F52; margin-bottom: 4px; }
    .subtitle { color: #6B6B6B; margin-bottom: 24px; font-size: 14px; }
    .meta { margin-bottom: 24px; }
    .meta p { margin: 4px 0; font-size: 14px; }
    .pay-badge { display: inline-block; padding: 4px 12px; border-radius: 4px; font-size: 13px; font-weight: bold; color: ${payStatusColor}; background: ${PAYMENT_CONFIG[payStatus]?.bg || '#FDECEA'}; border: 1px solid ${PAYMENT_CONFIG[payStatus]?.border || '#E8A09A'}; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th { background: #5F6F52; color: white; padding: 10px 8px; text-align: left; font-size: 13px; }
    th:nth-child(2), th:nth-child(3), th:nth-child(4) { text-align: center; }
    td { padding: 9px 8px; border-bottom: 1px solid #D4D0C8; font-size: 13px; }
    tr:nth-child(even) td { background: #F9EBC7; }
    .total-row { font-size: 16px; font-weight: bold; color: #5F6F52; margin-top: 16px; text-align: right; }
    .note { margin-top: 20px; font-size: 13px; color: #6B6B6B; }
  </style>
</head>
<body>
  <h1>НАКЛАДНАЯ №${shortId(invoice.id)}</h1>
  <div class="subtitle">Daftar</div>
  <div class="meta">
    <p><b>Тип:</b> ${typeLabel}</p>
    <p><b>Дата:</b> ${formatDate(invoice.date)}</p>
    <p><b>${supplierLabel}:</b> ${invoice.supplier || '—'}</p>
    <p><b>Статус оплаты:</b> <span class="pay-badge">${payLabel}</span></p>
    ${invoice.amount_paid > 0 && invoice.payment_status !== 'paid'
      ? `<p><b>${t('invoice_amount_paid')}:</b> ${formatAmount(invoice.amount_paid)} сом.</p>`
      : ''}
  </div>
  <table>
    <thead>
      <tr>
        <th>Товар</th>
        <th>Кол-во</th>
        <th>Цена</th>
        <th>Сумма</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  <div class="total-row">ИТОГО: ${formatAmount(invoice.total_amount)} сомони</div>
  ${invoice.note ? `<div class="note"><b>Примечание:</b> ${invoice.note}</div>` : ''}
</body>
</html>`;
}

/**
 * Экран детального просмотра накладной
 */
export default function InvoiceDetailScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { invoiceId } = route.params || {};

  const invoices = useInvoiceStore((s) => s.invoices);
  const removeInvoice = useInvoiceStore((s) => s.removeInvoice);
  const updatePaymentStatus = useInvoiceStore((s) => s.updatePaymentStatus);

  const invoice = useMemo(
    () => invoices.find((inv) => inv.id === invoiceId) || null,
    [invoices, invoiceId]
  );

  const [deleteAlertVisible, setDeleteAlertVisible] = useState(false);
  const [markPaidAlertVisible, setMarkPaidAlertVisible] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const handleDelete = useCallback(() => {
    setDeleteAlertVisible(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    setDeleteAlertVisible(false);
    removeInvoice(invoiceId);
    setToastMessage(t('invoice_deleted'));
    setToastVisible(true);
    setTimeout(() => {
      navigation.goBack();
    }, 1200);
  }, [removeInvoice, invoiceId, t, navigation]);

  const handleMarkPaid = useCallback(() => {
    setMarkPaidAlertVisible(true);
  }, []);

  const handleMarkPaidConfirm = useCallback(() => {
    setMarkPaidAlertVisible(false);
    if (!invoice) return;
    updatePaymentStatus(invoiceId, 'paid', invoice.total_amount);
    setToastMessage(t('invoice_paid'));
    setToastVisible(true);
  }, [invoice, invoiceId, updatePaymentStatus, t]);

  const handleCallSupplier = useCallback(() => {
    if (invoice?.supplier_phone) {
      Linking.openURL(`tel:${invoice.supplier_phone}`);
    }
  }, [invoice]);

  const handleDownloadPdf = useCallback(async () => {
    if (!invoice) return;
    setPdfLoading(true);
    try {
      const html = buildPdfHtml(invoice, t);
      const { uri } = await Print.printToFileAsync({ html });
      setToastMessage(t('invoice_download_pdf'));
      setToastVisible(true);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: t('invoice_share'),
        });
      }
    } catch {
      setToastMessage(t('error'));
      setToastVisible(true);
    } finally {
      setPdfLoading(false);
    }
  }, [invoice, t]);

  const handleShare = useCallback(async () => {
    if (!invoice) return;
    setPdfLoading(true);
    try {
      const html = buildPdfHtml(invoice, t);
      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: t('invoice_share'),
        });
      }
    } catch {
      setToastMessage(t('error'));
      setToastVisible(true);
    } finally {
      setPdfLoading(false);
    }
  }, [invoice, t]);

  if (!invoice) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>—</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>{t('product_detail_not_found')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isIncoming = invoice.type === 'incoming';
  const supplierLabel = isIncoming ? t('invoice_supplier') : t('invoice_buyer');

  const payStatus = invoice.payment_status || 'unpaid';
  const payConfig = PAYMENT_CONFIG[payStatus] || PAYMENT_CONFIG.unpaid;
  const canMarkPaid = payStatus === 'unpaid' || payStatus === 'partial';

  // Телефон поставщика: берём из объекта накладной (если был сохранён при создании)
  const supplierPhone = invoice.supplier_phone || null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {t('invoice_title')} #{shortId(invoice.id)}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Основная карточка */}
        <View style={styles.card}>
          {/* Бейджи типа и статуса оплаты */}
          <View style={styles.badgeRow}>
            <View style={[styles.badge, isIncoming ? styles.badgeIncoming : styles.badgeOutgoing]}>
              <Text style={[styles.badgeText, isIncoming ? styles.badgeTextIn : styles.badgeTextOut]}>
                {isIncoming ? t('invoice_incoming') : t('invoice_outgoing')}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: payConfig.bg, borderColor: payConfig.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: payConfig.text }]}>
                {t(payConfig.key)}
              </Text>
            </View>
          </View>

          {/* Поставщик */}
          <DetailRow label={supplierLabel} value={invoice.supplier || '—'} />

          {/* Телефон поставщика — кнопка-ссылка */}
          {supplierPhone ? (
            <View style={styles.phoneRow}>
              <Text style={styles.phoneLabel}>{t('supplier_phone')}</Text>
              <TouchableOpacity
                style={styles.phoneBtn}
                onPress={handleCallSupplier}
                activeOpacity={0.75}
              >
                <Phone size={14} color={colors.primary} />
                <Text style={styles.phoneBtnText}>{supplierPhone}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Дата */}
          <DetailRow label={t('invoice_date')} value={formatDate(invoice.date)} />

          {/* Оплачено (если частично) */}
          {payStatus === 'partial' && invoice.amount_paid > 0 ? (
            <DetailRow
              label={t('invoice_amount_paid')}
              value={`${formatAmount(invoice.amount_paid)} ${t('currency')}`}
            />
          ) : null}

          {/* Разделитель */}
          <View style={styles.divider} />

          {/* Таблица товаров */}
          <Text style={styles.sectionTitle}>{t('invoice_items')}</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.colName, styles.tableHeaderText]}>{t('product_name')}</Text>
            <Text style={[styles.colQty, styles.tableHeaderText]}>{t('product_quantity')}</Text>
            <Text style={[styles.colPrice, styles.tableHeaderText]}>{t('product_selling_price')}</Text>
            <Text style={[styles.colTotal, styles.tableHeaderText]}>{t('invoice_total')}</Text>
          </View>
          {invoice.items.map((item, idx) => (
            <View
              key={item.product_id + idx}
              style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
            >
              <Text style={[styles.colName, styles.cellText]} numberOfLines={2}>
                {item.product_name}
              </Text>
              <Text style={[styles.colQty, styles.cellTextCenter]}>{item.quantity}</Text>
              <Text style={[styles.colPrice, styles.cellTextRight]}>
                {formatAmount(item.price)}
              </Text>
              <Text style={[styles.colTotal, styles.cellTextRight, styles.cellTotalText]}>
                {formatAmount(item.total)}
              </Text>
            </View>
          ))}

          {/* Итого */}
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>{t('invoice_total')}</Text>
            <Text style={styles.grandTotalValue}>
              {formatAmount(invoice.total_amount)} {t('currency')}
            </Text>
          </View>

          {/* Фото */}
          {invoice.photo_uri ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>{t('invoice_photo')}</Text>
              <TouchableOpacity
                onPress={() => setPhotoModalVisible(true)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: invoice.photo_uri }}
                  style={styles.photo}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            </>
          ) : null}

          {/* Примечание */}
          {invoice.note ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>{t('invoice_note')}</Text>
              <Text style={styles.noteText}>{invoice.note}</Text>
            </>
          ) : null}
        </View>

        {/* Кнопка "Отметить как оплачено" */}
        {canMarkPaid ? (
          <TouchableOpacity
            style={styles.markPaidButton}
            onPress={handleMarkPaid}
            activeOpacity={0.85}
          >
            <CheckCircle size={18} color={colors.textOnPrimary} />
            <Text style={styles.markPaidText}>{t('invoice_mark_paid')}</Text>
          </TouchableOpacity>
        ) : null}

        {/* Кнопки действий */}
        <View style={styles.actionsRow}>
          <ActionButton
            icon={<Download size={18} color={colors.textOnPrimary} />}
            label={t('invoice_download_pdf')}
            onPress={handleDownloadPdf}
            loading={pdfLoading}
            style={styles.btnPdf}
          />
          <ActionButton
            icon={<Share2 size={18} color={colors.textOnPrimary} />}
            label={t('invoice_share')}
            onPress={handleShare}
            loading={pdfLoading}
            style={styles.btnShare}
          />
        </View>

        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
          <Trash2 size={18} color={colors.error} />
          <Text style={styles.deleteText}>{t('invoice_delete')}</Text>
        </TouchableOpacity>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Полноэкранный просмотр фото */}
      <Modal
        visible={photoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoModalVisible(false)}
      >
        <View style={styles.photoModal}>
          <TouchableOpacity
            style={styles.photoModalClose}
            onPress={() => setPhotoModalVisible(false)}
          >
            <X size={26} color={colors.white} />
          </TouchableOpacity>
          {invoice.photo_uri ? (
            <Image
              source={{ uri: invoice.photo_uri }}
              style={styles.photoFull}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>

      {/* Подтверждение удаления */}
      <DaftarAlert
        visible={deleteAlertVisible}
        type="confirm"
        title={t('invoice_delete')}
        message={t('invoice_delete_confirm')}
        confirmText={t('delete')}
        cancelText={t('cancel')}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteAlertVisible(false)}
      />

      {/* Подтверждение "Отметить как оплачено" */}
      <DaftarAlert
        visible={markPaidAlertVisible}
        type="confirm"
        title={t('invoice_mark_paid')}
        message={t('invoice_mark_paid') + '?'}
        confirmText={t('confirm')}
        cancelText={t('cancel')}
        onConfirm={handleMarkPaidConfirm}
        onClose={() => setMarkPaidAlertVisible(false)}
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

// Строка с лейблом и значением
function DetailRow({ label, value }) {
  return (
    <View style={detailRowStyles.row}>
      <Text style={detailRowStyles.label}>{label}</Text>
      <Text style={detailRowStyles.value}>{value}</Text>
    </View>
  );
}

const detailRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },
  value: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 2,
    textAlign: 'right',
  },
});

// Кнопка действия
function ActionButton({ icon, label, onPress, loading, style }) {
  return (
    <TouchableOpacity
      style={[actionStyles.btn, style]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.textOnPrimary} />
      ) : icon}
      <Text style={actionStyles.btnText}>{label}</Text>
    </TouchableOpacity>
  );
}

const actionStyles = StyleSheet.create({
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    ...shadows.small,
  },
  btnText: {
    ...typography.buttonSmall,
    color: colors.textOnPrimary,
    fontWeight: '600',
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

  // Бейджи
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  badgeIncoming: {
    backgroundColor: '#E8F5E2',
    borderColor: '#A8D8A0',
  },
  badgeOutgoing: {
    backgroundColor: '#E2EAF5',
    borderColor: '#A0B8D8',
  },
  badgeText: {
    ...typography.bodySmall,
    fontWeight: '700',
  },
  badgeTextIn: {
    color: '#3A6A2A',
  },
  badgeTextOut: {
    color: '#2A4A6A',
  },

  // Телефон поставщика
  phoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  phoneLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },
  phoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 2,
    justifyContent: 'flex-end',
  },
  phoneBtnText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.primary,
    textDecorationLine: 'underline',
  },

  // Разделитель
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  // Заголовок секции
  sectionTitle: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },

  // Таблица
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    marginBottom: 2,
  },
  tableHeaderText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textOnPrimary,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableRowAlt: {
    backgroundColor: colors.primaryTint,
  },
  colName: {
    flex: 3,
  },
  colQty: {
    flex: 1,
  },
  colPrice: {
    flex: 2,
  },
  colTotal: {
    flex: 2,
  },
  cellText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  cellTextCenter: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cellTextRight: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  cellTotalText: {
    fontWeight: '700',
  },

  // Итого
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.primary,
  },
  grandTotalLabel: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  grandTotalValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },

  // Фото
  photo: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.md,
    backgroundColor: colors.border,
  },

  // Примечание
  noteText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Кнопка "Отметить как оплачено"
  markPaidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#4A8A3A',
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    ...shadows.small,
  },
  markPaidText: {
    ...typography.button,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },

  // Кнопки действий
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  btnPdf: {
    backgroundColor: colors.primary,
  },
  btnShare: {
    backgroundColor: colors.primaryLight,
  },

  // Удалить
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.error + '30',
    ...shadows.small,
  },
  deleteText: {
    ...typography.button,
    color: colors.error,
  },

  // Фото модал
  photoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoModalClose: {
    position: 'absolute',
    top: 50,
    right: spacing.xl,
    zIndex: 10,
    padding: spacing.sm,
  },
  photoFull: {
    width: '100%',
    height: '80%',
  },

  // Не найдено
  notFound: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notFoundText: {
    ...typography.body,
    color: colors.textLight,
  },

  bottomPadding: {
    height: 32,
  },
});
