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
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Input } from '../../components';

// Типы бизнеса — статичные данные, вынесены за компонент (rendering-hoist-jsx / js best practices)
const BUSINESS_TYPES = [
  { key: 'products', labelKey: 'onboarding_type_grocery' },
  { key: 'household', labelKey: 'onboarding_type_household' },
  { key: 'clothes', labelKey: 'onboarding_type_clothing' },
  { key: 'other', labelKey: 'onboarding_type_other' },
];

/**
 * Экран настройки бизнеса (Шаг 2 онбординга)
 */
export default function BusinessSetupScreen({ navigation, route }) {
  const { t } = useTranslation();

  const [storeName, setStoreName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [nameError, setNameError] = useState('');

  const handleStoreName = useCallback((text) => {
    setStoreName(text);
    if (text.trim()) setNameError('');
  }, []);

  const handleSelectType = useCallback((key) => {
    setBusinessType(key);
  }, []);

  const handleContinue = useCallback(() => {
    if (!storeName.trim()) {
      setNameError(t('onboarding_business_name', 'Название магазина'));
      return;
    }
    navigation.navigate('AddFirstProducts', {
      storeName: storeName.trim(),
      businessType,
    });
  }, [storeName, businessType, navigation, t]);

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
              {t('onboarding_business_title', 'Расскажите о вашем бизнесе')}
            </Text>
            <Text style={styles.subtitle}>
              {t('onboarding_business_title', 'Расскажите о вашем бизнесе')}
            </Text>
          </View>

          {/* Форма */}
          <View style={styles.card}>
            {/* Название магазина */}
            <Text style={styles.fieldLabel}>
              {t('onboarding_business_name', 'Название магазина')}
            </Text>
            <Input
              value={storeName}
              onChangeText={handleStoreName}
              placeholder={t('onboarding_business_name', 'Название магазина')}
              error={nameError}
            />

            {/* Тип бизнеса */}
            <Text style={[styles.fieldLabel, styles.typeLabel]}>
              {t('onboarding_business_type', 'Тип')}
            </Text>
            <BusinessTypeGrid
              types={BUSINESS_TYPES}
              selected={businessType}
              onSelect={handleSelectType}
            />
          </View>

          {/* Кнопка */}
          <Button
            title={t('onboarding_continue', 'Продолжить →')}
            onPress={handleContinue}
            style={styles.button}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Вынесено в отдельный компонент, чтобы не переопределять его внутри родителя
// (соблюдаем rerender-no-inline-components)
function BusinessTypeGrid({ types, selected, onSelect }) {
  const { t } = useTranslation();
  return (
    <View style={styles.typesGrid}>
      {types.map((item) => (
        <TypeChip
          key={item.key}
          item={item}
          isSelected={selected === item.key}
          onSelect={onSelect}
          t={t}
        />
      ))}
    </View>
  );
}

function TypeChip({ item, isSelected, onSelect, t }) {
  const handlePress = useCallback(() => {
    onSelect(item.key);
  }, [item.key, onSelect]);

  return (
    <TouchableOpacity
      style={[styles.typeChip, isSelected && styles.typeChipSelected]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Text style={[styles.typeChipText, isSelected && styles.typeChipTextSelected]}>
        {t(item.labelKey)}
      </Text>
    </TouchableOpacity>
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
    justifyContent: 'center',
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
    marginBottom: spacing.xl,
    ...shadows.medium,
  },
  fieldLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typeLabel: {
    marginTop: spacing.lg,
  },

  // Сетка типов бизнеса
  typesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  typeChip: {
    width: '47%',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeChipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  typeChipText: {
    ...typography.body,
    fontWeight: '500',
    color: colors.primary,
  },
  typeChipTextSelected: {
    color: colors.textOnPrimary,
    fontWeight: '600',
  },

  // Кнопка
  button: {
    marginBottom: spacing.xl,
  },
});
