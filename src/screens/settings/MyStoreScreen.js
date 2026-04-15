import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Store } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarToast } from '../../components';
import useStoreStore from '../../store/useStoreStore';

const BUSINESS_TYPES = [
  { key: 'grocery', labelKey: 'onboarding_type_grocery' },
  { key: 'household', labelKey: 'onboarding_type_household' },
  { key: 'clothing', labelKey: 'onboarding_type_clothing' },
  { key: 'other', labelKey: 'onboarding_type_other' },
];

/**
 * Экран «Мой магазин» — редактирование профиля торговой точки
 */
export default function MyStoreScreen({ navigation }) {
  const { t } = useTranslation();
  const updateStore = useStoreStore((s) => s.updateStore);
  const getActiveStore = useStoreStore((s) => s.getActiveStore);

  const activeStore = getActiveStore();

  const [name, setName] = useState(activeStore?.name || '');
  const [type, setType] = useState(activeStore?.type || 'grocery');
  const [address, setAddress] = useState(activeStore?.address || '');
  const [phone, setPhone] = useState(activeStore?.phone || '');

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSave = useCallback(() => {
    if (!activeStore) return;
    updateStore(activeStore.id, {
      name: name.trim(),
      type,
      address: address.trim(),
      phone: phone.trim(),
    });
    setToastMessage(t('my_store_saved', 'Магазин сохранён'));
    setToastVisible(true);
    setTimeout(() => navigation.goBack(), 1200);
  }, [activeStore, name, type, address, phone, updateStore, t, navigation]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Шапка */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <ArrowLeft size={22} color={colors.textOnPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('my_store_title', 'Мой магазин')}</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Иконка */}
          <View style={styles.iconBlock}>
            <View style={styles.storeIconBox}>
              <Store size={36} color={colors.primary} />
            </View>
          </View>

          {/* Форма */}
          <View style={styles.formCard}>
            {/* Название */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('stores_name', 'Название магазина')}</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder={t('stores_name', 'Название магазина')}
                placeholderTextColor={colors.textSecondary}
                returnKeyType="next"
                maxLength={60}
              />
            </View>

            <View style={styles.divider} />

            {/* Тип бизнеса */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('stores_type', 'Тип')}</Text>
              <View style={styles.chipsRow}>
                {BUSINESS_TYPES.map((bt) => (
                  <TouchableOpacity
                    key={bt.key}
                    style={[styles.chip, type === bt.key && styles.chipActive]}
                    onPress={() => setType(bt.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.chipText, type === bt.key && styles.chipTextActive]}>
                      {t(bt.labelKey)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            {/* Адрес */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('stores_address', 'Адрес')}</Text>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder={t('my_store_address_placeholder', 'г. Душанбе, ул. ...')}
                placeholderTextColor={colors.textSecondary}
                returnKeyType="next"
                maxLength={120}
              />
            </View>

            <View style={styles.divider} />

            {/* Телефон */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('onboarding_phone', 'Телефон')}</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+992 900 000 000"
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleSave}
                maxLength={20}
              />
            </View>
          </View>

          {/* Кнопка сохранить */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} activeOpacity={0.85}>
            <Text style={styles.saveButtonText}>{t('save', 'Сохранить')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <DaftarToast
        visible={toastVisible}
        type="success"
        message={toastMessage}
        onHide={() => setToastVisible(false)}
      />
    </SafeAreaView>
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

  // Скролл
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Иконка
  iconBlock: {
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  storeIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.medium,
  },

  // Форма
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    ...shadows.small,
    marginBottom: spacing.xl,
  },
  fieldGroup: {
    paddingVertical: spacing.md,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: spacing.sm,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  // Чипы типа бизнеса
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Кнопка сохранить
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    ...shadows.small,
  },
  saveButtonText: {
    ...typography.button,
    color: colors.white,
    fontWeight: '700',
  },
});
