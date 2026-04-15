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
import { ArrowLeft, Check, Gift, Zap } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarAlert } from '../../components';

/**
 * Экран подписки — пробный период + два тарифа (Месячный / Годовой)
 */

// Список фич — одинаковый для обоих тарифов (всё включено)
const FEATURES = [
  'sub_features_unlimited_products',
  'sub_features_unlimited_stores',
  'sub_features_staff',
  'sub_features_invoices',
  'sub_features_export',
  'sub_features_scanner',
  'sub_features_reports',
];

export default function SubscriptionScreen({ navigation }) {
  const { t } = useTranslation();
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSelectPlan = useCallback(() => {
    setAlertConfig({
      type: 'info',
      title: t('settings_coming_soon', 'Скоро будет доступно'),
      message: t('sub_payment_coming_soon', 'Оплата тарифов будет доступна в следующей версии'),
    });
    setAlertVisible(true);
  }, [t]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <ArrowLeft size={22} color={colors.textOnPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('sub_title', 'Подписка')}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Баннер пробного периода */}
        <View style={styles.trialBanner}>
          <View style={styles.trialIconBox}>
            <Gift size={22} color={colors.primary} />
          </View>
          <View style={styles.trialText}>
            <Text style={styles.trialTitle}>{t('sub_trial', '7 дней бесплатно')}</Text>
            <Text style={styles.trialSub}>{t('sub_trial_days_left', 'Осталось {{days}} дней').replace('{{days}}', '7')}</Text>
          </View>
        </View>

        {/* Заголовок секции */}
        <Text style={styles.sectionLabel}>{t('sub_all_included', 'Всё включено')}</Text>

        {/* Две карточки тарифов рядом */}
        <View style={styles.plansRow}>
          {/* Месячный */}
          <View style={styles.planCard}>
            <Text style={styles.planName}>{t('sub_monthly', 'Месячный')}</Text>
            <Text style={styles.planPrice}>{t('sub_monthly_price', '100 сом/мес')}</Text>
            <TouchableOpacity style={styles.chooseBtn} onPress={handleSelectPlan} activeOpacity={0.8}>
              <Text style={styles.chooseBtnText}>{t('sub_choose', 'Выбрать')}</Text>
            </TouchableOpacity>
          </View>

          {/* Годовой — выделен */}
          <View style={[styles.planCard, styles.planCardAnnual]}>
            <View style={styles.saveBadge}>
              <Zap size={10} color={colors.white} />
              <Text style={styles.saveBadgeText}>{t('sub_annual_save', 'Выгодно! Экономия 200 сом')}</Text>
            </View>
            <Text style={[styles.planName, styles.planNameAnnual]}>{t('sub_annual', 'Годовой')}</Text>
            <Text style={[styles.planPrice, styles.planPriceAnnual]}>{t('sub_annual_price', '1,000 сом/год')}</Text>
            <TouchableOpacity style={[styles.chooseBtn, styles.chooseBtnAnnual]} onPress={handleSelectPlan} activeOpacity={0.8}>
              <Text style={[styles.chooseBtnText, styles.chooseBtnTextAnnual]}>{t('sub_choose', 'Выбрать')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Список фич */}
        <View style={styles.featuresCard}>
          <Text style={styles.featuresTitle}>{t('sub_all_included', 'Всё включено')}</Text>
          <View style={styles.featureList}>
            {FEATURES.map((key) => (
              <View key={key} style={styles.featureRow}>
                <View style={styles.featureCheck}>
                  <Check size={12} color={colors.white} />
                </View>
                <Text style={styles.featureText}>{t(key)}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.footer}>{t('sub_footer', 'Все данные хранятся на вашем устройстве')}</Text>
      </ScrollView>

      <DaftarAlert
        visible={alertVisible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
  },

  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Баннер пробного периода
  trialBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    marginTop: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    gap: spacing.md,
    ...shadows.medium,
  },
  trialIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trialText: {
    flex: 1,
  },
  trialTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  trialSub: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },

  // Метка секции
  sectionLabel: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },

  // Ряд карточек тарифов
  plansRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },

  // Карточка тарифа
  planCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.medium,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  planCardAnnual: {
    borderColor: colors.primary,
    borderWidth: 2,
    position: 'relative',
  },

  // Бейдж «Выгодно»
  saveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    marginBottom: spacing.sm,
    alignSelf: 'center',
  },
  saveBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.2,
  },

  planName: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  planNameAnnual: {
    color: colors.primary,
  },
  planPrice: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  planPriceAnnual: {
    color: colors.primary,
  },

  // Кнопка выбора
  chooseBtn: {
    width: '100%',
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary + '55',
  },
  chooseBtnAnnual: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  chooseBtnText: {
    ...typography.buttonSmall,
    color: colors.primary,
    fontWeight: '700',
  },
  chooseBtnTextAnnual: {
    color: colors.textPrimary,
  },

  // Карточка фич
  featuresCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...shadows.medium,
  },
  featuresTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  featureList: {
    gap: spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  featureText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },

  // Футер
  footer: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
  },
});
