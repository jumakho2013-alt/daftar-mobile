import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarAlert, DaftarToast } from '../../components';
import useProductStore from '../../store/useProductStore';
import useSaleStore from '../../store/useSaleStore';

// ─── Period chips ────────────────────────────────────────────────────────────

const PERIODS = ['today', 'week', 'month', 'all'];

function filterSalesByPeriod(sales, period) {
  if (period === 'all') return sales;
  const now = new Date();
  return sales.filter((s) => {
    if (!s.created_at) return false;
    const d = new Date(s.created_at);
    if (period === 'today') {
      return d.toDateString() === now.toDateString();
    }
    if (period === 'week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);
      return d >= weekAgo;
    }
    if (period === 'month') {
      const monthAgo = new Date(now);
      monthAgo.setMonth(now.getMonth() - 1);
      return d >= monthAgo;
    }
    return true;
  });
}

function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('ru-RU');
}

// ─── CSV helpers ──────────────────────────────────────────────────────────────

function escapeCsv(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildSalesCsv(sales, t) {
  const header = [t('export_csv_date', 'Дата'), t('export_csv_product', 'Товар'), t('export_csv_qty', 'Кол-во'), t('export_csv_price', 'Цена'), t('export_csv_profit', 'Прибыль')].map(escapeCsv).join(',');
  const rows = [];
  sales.forEach((sale) => {
    (sale.items || []).forEach((item) => {
      rows.push([
        formatDate(sale.created_at),
        item.product_name,
        item.quantity,
        item.selling_price,
        item.profit ?? ((item.selling_price - item.purchase_price) * item.quantity),
      ].map(escapeCsv).join(','));
    });
  });
  return [header, ...rows].join('\n');
}

function buildProductsCsv(products, t) {
  const header = [t('export_csv_name', 'Название'), t('export_csv_category', 'Категория'), t('export_csv_purchase', 'Цена закупки'), t('export_csv_selling', 'Цена продажи'), t('export_csv_qty', 'Кол-во'), t('export_csv_barcode', 'Штрих-код')]
    .map(escapeCsv).join(',');
  const rows = products.map((p) => [
    p.name,
    p.category ?? '',
    p.purchase_price,
    p.selling_price,
    p.quantity,
    p.barcode ?? '',
  ].map(escapeCsv).join(','));
  return [header, ...rows].join('\n');
}

// ─── PDF HTML helper ──────────────────────────────────────────────────────────

function buildSummaryHtml({ sales, products, period, t }) {
  const totalRevenue = sales.reduce((s, x) => s + x.total_amount, 0);
  const totalProfit = sales.reduce((s, x) => s + x.total_profit, 0);
  const stockValue = products.reduce((s, p) => s + p.purchase_price * p.quantity, 0);

  // Top-5 products by quantity sold
  const productMap = {};
  sales.forEach((sale) => {
    (sale.items || []).forEach((item) => {
      if (!productMap[item.product_name]) productMap[item.product_name] = 0;
      productMap[item.product_name] += item.quantity;
    });
  });
  const topProducts = Object.entries(productMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topRows = topProducts.map(
    ([name, qty]) => `<tr><td>${name}</td><td style="text-align:right">${qty} шт.</td></tr>`
  ).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  body { font-family: Arial, sans-serif; margin: 32px; color: #2D2D2D; }
  h1 { color: #5F6F52; font-size: 24px; margin-bottom: 4px; }
  .subtitle { color: #6B6B6B; font-size: 14px; margin-bottom: 32px; }
  .card { background: #FEFAE0; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
  .label { font-size: 12px; color: #6B6B6B; margin-bottom: 4px; }
  .value { font-size: 24px; font-weight: bold; color: #5F6F52; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th { text-align: left; color: #6B6B6B; font-size: 12px; padding: 4px 0; border-bottom: 1px solid #D4D0C8; }
  td { padding: 6px 0; border-bottom: 1px solid #D4D0C8; font-size: 14px; }
  .row { display: flex; gap: 16px; }
  .col { flex: 1; }
</style>
</head>
<body>
  <h1>Daftar — Сводный отчёт</h1>
  <p class="subtitle">Дата: ${new Date().toLocaleDateString('ru-RU')} &nbsp;|&nbsp; Период: ${period}</p>

  <div class="row">
    <div class="col card">
      <div class="label">Выручка</div>
      <div class="value">${totalRevenue.toLocaleString()} сом.</div>
    </div>
    <div class="col card">
      <div class="label">Прибыль</div>
      <div class="value">${totalProfit.toLocaleString()} сом.</div>
    </div>
  </div>

  <div class="card">
    <div class="label">Стоимость склада</div>
    <div class="value">${stockValue.toLocaleString()} сом.</div>
  </div>

  <div class="card">
    <div class="label">Топ-5 товаров</div>
    ${topProducts.length > 0
      ? `<table><tbody>${topRows}</tbody></table>`
      : '<p style="color:#6B6B6B;font-size:14px">Продаж нет</p>'
    }
  </div>
</body>
</html>`;
}

// ─── Export button component ──────────────────────────────────────────────────

function ExportButton({ emoji, label, subtitle, onPress, loading }) {
  return (
    <TouchableOpacity
      style={[exportBtnStyles.card, loading && exportBtnStyles.cardLoading]}
      onPress={onPress}
      activeOpacity={0.75}
      disabled={loading}
    >
      <Text style={exportBtnStyles.emoji}>{emoji}</Text>
      <View style={exportBtnStyles.textWrap}>
        <Text style={exportBtnStyles.label}>{loading ? '...' : label}</Text>
        {subtitle ? <Text style={exportBtnStyles.subtitle}>{subtitle}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const exportBtnStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
    ...shadows.small,
  },
  cardLoading: {
    opacity: 0.6,
  },
  emoji: {
    fontSize: 28,
    lineHeight: 36,
    width: 36,
    textAlign: 'center',
  },
  textWrap: {
    flex: 1,
  },
  label: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ExportScreen({ navigation }) {
  const { t } = useTranslation();

  const products = useProductStore((s) => s.products);
  const sales = useSaleStore((s) => s.sales);

  const [period, setPeriod] = useState('all');
  const [loadingSales, setLoadingSales] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showError = useCallback((msg) => {
    setAlertConfig({
      type: 'error',
      title: t('export_error', 'Ошибка экспорта'),
      message: msg,
    });
    setAlertVisible(true);
  }, [t]);

  const showSuccess = useCallback(() => {
    setToastMessage(t('export_success', 'Файл создан'));
    setToastVisible(true);
  }, [t]);

  // ── Export sales CSV ────────────────────────────────────────────────────────
  const handleExportSales = useCallback(async () => {
    setLoadingSales(true);
    try {
      const filtered = filterSalesByPeriod(sales, period);
      const csv = buildSalesCsv(filtered, t);
      const fileName = `daftar_sales_${Date.now()}.csv`;
      const path = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: fileName });
        showSuccess();
      } else {
        showError('Sharing not available on this device');
      }
    } catch (e) {
      showError(e.message || t('export_error', 'Ошибка экспорта'));
    } finally {
      setLoadingSales(false);
    }
  }, [sales, period, showSuccess, showError, t]);

  // ── Export products CSV ─────────────────────────────────────────────────────
  const handleExportProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const csv = buildProductsCsv(products, t);
      const fileName = `daftar_products_${Date.now()}.csv`;
      const path = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: fileName });
        showSuccess();
      } else {
        showError('Sharing not available on this device');
      }
    } catch (e) {
      showError(e.message || t('export_error', 'Ошибка экспорта'));
    } finally {
      setLoadingProducts(false);
    }
  }, [products, showSuccess, showError, t]);

  // ── Export summary PDF ──────────────────────────────────────────────────────
  const handleExportSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const filtered = filterSalesByPeriod(sales, period);
      const periodLabel = period === 'all'
        ? t('export_all_time', 'Всё время')
        : period === 'today' ? t('reports_today', 'Сегодня')
        : period === 'week' ? t('reports_week', 'Неделя')
        : t('reports_month', 'Месяц');

      const html = buildSummaryHtml({ sales: filtered, products, period: periodLabel, t });
      const { uri } = await Print.printToFileAsync({ html });
      const fileName = `daftar_summary_${Date.now()}.pdf`;
      const dest = FileSystem.documentDirectory + fileName;
      await FileSystem.moveAsync({ from: uri, to: dest });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(dest, { mimeType: 'application/pdf', dialogTitle: fileName });
        showSuccess();
      } else {
        showError('Sharing not available on this device');
      }
    } catch (e) {
      showError(e.message || t('export_error', 'Ошибка экспорта'));
    } finally {
      setLoadingSummary(false);
    }
  }, [sales, products, period, showSuccess, showError, t]);

  const periodLabel = (key) => {
    const labels = {
      today: t('reports_today', 'Сегодня'),
      week: t('reports_week', 'Неделя'),
      month: t('reports_month', 'Месяц'),
      all: t('export_all_time', 'Всё время'),
    };
    return labels[key] || key;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('export_title', 'Экспорт данных')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Период */}
        <Text style={styles.sectionLabel}>{t('export_period', 'Период')}</Text>
        <View style={styles.chipRow}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.chip, period === p && styles.chipActive]}
              onPress={() => setPeriod(p)}
              activeOpacity={0.7}
            >
              <Text style={[styles.chipText, period === p && styles.chipTextActive]}>
                {periodLabel(p)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Кнопки экспорта */}
        <Text style={styles.sectionLabel}>{t('export_title', 'Экспорт данных')}</Text>

        <ExportButton
          emoji="📊"
          label={t('export_sales', 'Отчёт по продажам')}
          subtitle="Excel (CSV)"
          onPress={handleExportSales}
          loading={loadingSales}
        />

        <ExportButton
          emoji="📦"
          label={t('export_products', 'Список товаров')}
          subtitle="Excel (CSV)"
          onPress={handleExportProducts}
          loading={loadingProducts}
        />

        <ExportButton
          emoji="📄"
          label={t('export_summary', 'Сводка')}
          subtitle="PDF"
          onPress={handleExportSummary}
          loading={loadingSummary}
        />
      </ScrollView>

      <DaftarAlert
        visible={alertVisible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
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

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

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
    ...typography.h2,
    color: colors.textOnPrimary,
  },

  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },

  sectionLabel: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },

  // Чипы периода
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full ?? 100,
    backgroundColor: colors.primaryDark,
    borderWidth: 1,
    borderColor: colors.borderOnDark,
  },
  chipActive: {
    backgroundColor: colors.surface,
    borderColor: colors.surface,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.textLight,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
