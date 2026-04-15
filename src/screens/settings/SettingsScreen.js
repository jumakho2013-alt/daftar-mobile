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
import {
  Store,
  Users,
  MapPin,
  Tag,
  Bell,
  Globe,
  CreditCard,
  Download,
  HelpCircle,
  LogOut,
  ChevronRight,
  Crown,
  Settings,
  FileText,
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Card, DaftarAlert, DaftarToast } from '../../components';
import useAuthStore from '../../store/useAuthStore';

/**
 * Экран настроек / «Ещё»
 *
 * Разделы:
 * - Информация о магазине (план, срок)
 * - Управление: магазин, сотрудники, локации, категории
 * - Настройки: уведомления, язык, подписка
 * - Данные: экспорт, помощь
 * - Аккаунт: выход
 */
export default function SettingsScreen({ navigation }) {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isStaff = user?.role === 'seller';
  const currentLang = i18n.language; // 'tj' или 'ru'

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Выход из аккаунта с подтверждением
  const handleLogout = useCallback(() => {
    setAlertConfig({
      type: 'confirm',
      title: t('settings_logout_confirm', 'Выйти из аккаунта?'),
      message: t('settings_logout_desc', 'Данные сохранятся на устройстве'),
      confirmText: t('settings_logout', 'Выйти'),
      onConfirm: () => {
        setAlertVisible(false);
        logout();
        // Навигация сбросится автоматически через RootNavigator
      },
    });
    setAlertVisible(true);
  }, [logout, t]);

  // Навигация по пунктам меню
  const handleNavigate = useCallback((screen) => {
    if (screen) {
      navigation.navigate(screen);
    } else {
      setAlertConfig({
        type: 'info',
        title: t('settings_coming_soon', 'Скоро будет доступно'),
        message: t('settings_coming_soon', 'Скоро будет доступно'),
      });
      setAlertVisible(true);
    }
  }, [navigation, t]);

  // Переключение языка
  const handleLanguageToggle = useCallback(() => {
    const newLang = currentLang === 'ru' ? 'tj' : 'ru';
    i18n.changeLanguage(newLang);
    AsyncStorage.setItem('daftar_language', newLang);
    const langName = newLang === 'tj' ? 'Тоҷикӣ' : 'Русский';
    setToastMessage(langName);
    setToastVisible(true);
  }, [currentLang, i18n]);

  // Уведомления — простой алерт (полный экран настроек будет позже)
  const handleNotifications = useCallback(() => {
    setAlertConfig({
      type: 'info',
      title: t('notifications_title', 'Уведомления'),
      message: t('notifications_enabled', 'Уведомления включены'),
    });
    setAlertVisible(true);
  }, [t]);

  // Данные тарифа (MVP: заглушка — пробный период)
  const planInfo = {
    name: t('sub_trial', '7 дней бесплатно'),
    daysLeft: 7,
    isTrial: true,
  };

  const storeName = user?.store_name || t('settings_my_store', 'Мой магазин');
  const staffName = user?.name || '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <Settings size={24} color={colors.textOnPrimary} />
        <Text style={styles.headerTitle}>{t('settings_title', 'Настройки')}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Карточка магазина / сотрудника */}
        {isStaff ? (
          <Card variant="surface" style={styles.storeCard}>
            <View style={styles.storeHeader}>
              <View style={styles.storeIconBox}>
                <Users size={28} color={colors.primary} />
              </View>
              <View style={styles.storeInfo}>
                <Text style={styles.storeName}>{staffName}</Text>
                <Text style={styles.planName}>
                  {t('staff_working_at', 'Вы работаете в')} {storeName}
                </Text>
              </View>
            </View>
          </Card>
        ) : (
          <Card variant="surface" style={styles.storeCard}>
            <View style={styles.storeHeader}>
              <View style={styles.storeIconBox}>
                <Store size={28} color={colors.primary} />
              </View>
              <View style={styles.storeInfo}>
                <Text style={styles.storeName}>{storeName}</Text>
                <View style={styles.planRow}>
                  <Crown size={14} color={colors.primary} />
                  <Text style={styles.planName}>
                    {planInfo.name}
                  </Text>
                </View>
                {planInfo.isTrial && (
                  <Text style={styles.planExpiry}>
                    {t('sub_trial_days_left', 'Осталось {{days}} дней').replace('{{days}}', planInfo.daysLeft)}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.upgradeButton}
                onPress={() => handleNavigate('Subscription')}
              >
                <Crown size={14} color={colors.white} />
                <Text style={styles.upgradeText}>{t('settings_subscription', 'Подписка')}</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Секция «Управление» — только для владельца */}
        {!isStaff && (
          <SectionBlock title={t('settings_management', 'Управление')}>
            <MenuItem
              icon={<Store size={20} color={colors.primary} />}
              label={t('settings_my_store', 'Мой магазин')}
              onPress={() => handleNavigate('MyStore')}
            />
            <MenuItem
              icon={<Users size={20} color={colors.primary} />}
              label={t('settings_staff', 'Сотрудники')}
              onPress={() => handleNavigate('StaffList')}
            />
            <MenuItem
              icon={<MapPin size={20} color={colors.primary} />}
              label={t('settings_locations', 'Мои точки')}
              onPress={() => handleNavigate('StoreList')}
            />
            <MenuItem
              icon={<Tag size={20} color={colors.primary} />}
              label={t('settings_categories', 'Категории')}
              onPress={() => handleNavigate('Categories')}
            />
            <MenuItem
              icon={<FileText size={20} color={colors.primary} />}
              label={t('invoice_title', 'Накладные')}
              onPress={() => handleNavigate('InvoiceList')}
              isLast
            />
          </SectionBlock>
        )}

        {/* Секция «Настройки» — для владельца полная, для сотрудника только язык */}
        <SectionBlock title={t('settings_preferences', 'Настройки')}>
          {!isStaff && (
            <MenuItem
              icon={<Bell size={20} color={colors.primary} />}
              label={t('settings_notifications', 'Уведомления')}
              onPress={handleNotifications}
            />
          )}
          <MenuItem
            icon={<Globe size={20} color={colors.primary} />}
            label={t('settings_language', 'Язык')}
            value={currentLang === 'tj' ? 'Тоҷикӣ' : 'Русский'}
            onPress={handleLanguageToggle}
          />
          {!isStaff && (
            <MenuItem
              icon={<CreditCard size={20} color={colors.primary} />}
              label={t('settings_subscription', 'Подписка')}
              onPress={() => handleNavigate('Subscription')}
            />
          )}
        </SectionBlock>

        {/* Секция «Данные» */}
        <SectionBlock title={t('settings_data', 'Данные')}>
          <MenuItem
            icon={<Download size={20} color={colors.primary} />}
            label={t('settings_export', 'Экспорт данных')}
            onPress={() => handleNavigate('Export')}
          />
          <MenuItem
            icon={<HelpCircle size={20} color={colors.primary} />}
            label={t('settings_help', 'Помощь и поддержка')}
            onPress={() => handleNavigate('Help')}
            isLast
          />
        </SectionBlock>

        {/* Выход */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color={colors.error} />
          <Text style={styles.logoutText}>{t('settings_logout', 'Выйти из аккаунта')}</Text>
        </TouchableOpacity>

        {/* Версия приложения */}
        <Text style={styles.version}>Daftar v1.0.0 MVP</Text>
      </ScrollView>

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

// Блок секции с заголовком
function SectionBlock({ title, children }) {
  return (
    <View style={sectionStyles.block}>
      <Text style={sectionStyles.title}>{title}</Text>
      <View style={sectionStyles.card}>
        {children}
      </View>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  block: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    paddingLeft: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    ...shadows.medium,
    overflow: 'hidden',
  },
});

// Строка меню
function MenuItem({ icon, label, value, onPress, isLast }) {
  return (
    <TouchableOpacity
      style={[menuItemStyles.row, !isLast && menuItemStyles.rowBorder]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Иконка */}
      <View style={menuItemStyles.iconBox}>
        {icon}
      </View>

      {/* Лейбл */}
      <Text style={menuItemStyles.label}>{label}</Text>

      {/* Значение (например, выбранный язык) */}
      {value && (
        <Text style={menuItemStyles.value}>{value}</Text>
      )}

      {/* Стрелка */}
      <ChevronRight size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

const menuItemStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  label: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  value: {
    ...typography.bodySmall,
    color: colors.primary,
    marginRight: spacing.sm,
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
  },

  // Скролл
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Карточка магазина
  storeCard: {
    marginBottom: spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    ...shadows.medium,
  },
  storeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  storeIconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary + '30',
    ...shadows.card,
  },
  storeInfo: {
    flex: 1,
  },
  storeName: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    fontWeight: '700',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  planName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  planNamePro: {
    color: colors.primary,
  },
  planExpiry: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  upgradeText: {
    ...typography.buttonSmall,
    color: colors.white,
    fontWeight: '700',
  },

  // Выход
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
    ...shadows.small,
    borderWidth: 1,
    borderColor: colors.error + '30',
  },
  logoutText: {
    ...typography.button,
    color: colors.error,
  },

  // Версия
  version: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
});
