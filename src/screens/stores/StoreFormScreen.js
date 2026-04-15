import React, { useState, useCallback, useEffect } from 'react';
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
import { ChevronLeft } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Input, Button, DaftarAlert, DaftarToast } from '../../components';
import useStoreStore from '../../store/useStoreStore';

// Типы точек — статично, вынесено за компонент (rendering-hoist-jsx)
const STORE_TYPES = [
  { key: 'grocery', labelKey: 'onboarding_type_grocery' },
  { key: 'household', labelKey: 'onboarding_type_household' },
  { key: 'clothing', labelKey: 'onboarding_type_clothing' },
  { key: 'other', labelKey: 'onboarding_type_other' },
];

/**
 * Экран добавления / редактирования торговой точки
 * route.params.storeId → режим редактирования, иначе → добавление
 */
export default function StoreFormScreen({ navigation, route }) {
  const { t } = useTranslation();
  const storeId = route.params?.storeId || null;
  const isEdit = !!storeId;

  const stores = useStoreStore((s) => s.stores);
  const addStore = useStoreStore((s) => s.addStore);
  const updateStore = useStoreStore((s) => s.updateStore);
  const removeStore = useStoreStore((s) => s.removeStore);

  // Форма
  const [name, setName] = useState('');
  const [type, setType] = useState('grocery');
  const [address, setAddress] = useState('');

  // Ошибки
  const [nameError, setNameError] = useState('');

  // Алерт / тост
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Загрузить данные в режиме редактирования
  useEffect(() => {
    if (isEdit) {
      const store = stores.find((s) => s.id === storeId);
      if (store) {
        setName(store.name);
        setType(store.type);
        setAddress(store.address || '');
      }
    }
  }, [isEdit, storeId, stores]);

  const handleSelectType = useCallback((key) => {
    setType(key);
  }, []);

  const validate = useCallback(() => {
    if (!name.trim()) {
      setNameError(t('stores_name') + ' — ' + t('error', 'обязательно'));
      return false;
    }
    setNameError('');
    return true;
  }, [name, t]);

  const handleSave = useCallback(() => {
    if (!validate()) return;

    if (isEdit) {
      updateStore(storeId, {
        name: name.trim(),
        type,
        address: address.trim(),
      });
    } else {
      const newStore = {
        id: Date.now().toString(),
        name: name.trim(),
        type,
        address: address.trim(),
        created_at: new Date().toISOString(),
      };
      addStore(newStore);
    }

    setToastMessage(t('save'));
    setToastVisible(true);
    setTimeout(() => navigation.goBack(), 1500);
  }, [validate, isEdit, storeId, name, type, address, updateStore, addStore, navigation, t]);

  const handleDelete = useCallback(() => {
    setAlertConfig({
      type: 'confirm',
      title: t('stores_delete'),
      message: t('staff_delete_confirm'),
      confirmText: t('delete'),
      onConfirm: () => {
        setAlertVisible(false);
        removeStore(storeId);
        navigation.goBack();
      },
    });
    setAlertVisible(true);
  }, [storeId, removeStore, navigation, t]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Шапка */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
            <ChevronLeft size={24} color={colors.textOnPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEdit ? t('edit') : t('stores_add')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Карточка формы */}
          <View style={styles.card}>
            {/* Название */}
            <Text style={styles.fieldLabel}>{t('stores_name')}</Text>
            <Input
              value={name}
              onChangeText={setName}
              placeholder={t('stores_name')}
              error={nameError}
            />

            {/* Тип */}
            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>{t('stores_type')}</Text>
            <StoreTypeGrid types={STORE_TYPES} selected={type} onSelect={handleSelectType} t={t} />

            {/* Адрес */}
            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>{t('stores_address')}</Text>
            <Input
              value={address}
              onChangeText={setAddress}
              placeholder={t('stores_address')}
            />
          </View>

          {/* Кнопка сохранения */}
          <Button
            title={t('save')}
            onPress={handleSave}
            style={styles.saveButton}
          />

          {/* Кнопка удаления (только в режиме редактирования) */}
          {isEdit && (
            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
              <Text style={styles.deleteButtonText}>{t('stores_delete')}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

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

// Вынесен за пределы родителя (rerender-no-inline-components)
function StoreTypeGrid({ types, selected, onSelect, t }) {
  return (
    <View style={styles.typesGrid}>
      {types.map((item) => (
        <TypeChip key={item.key} item={item} isSelected={selected === item.key} onSelect={onSelect} t={t} />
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

// ---------- Стили ----------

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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    flex: 1,
    ...typography.h3,
    color: colors.textOnPrimary,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },

  // Скролл
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    paddingTop: spacing.sm,
  },

  // Карточка формы
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.medium,
  },
  fieldLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  fieldLabelSpaced: {
    marginTop: spacing.lg,
  },

  // Чипы типов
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

  // Кнопки
  saveButton: {
    marginBottom: spacing.md,
  },
  deleteButton: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.error + '50',
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.xl,
    ...shadows.small,
  },
  deleteButtonText: {
    ...typography.button,
    color: colors.error,
  },
});
