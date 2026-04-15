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
import { Eye, EyeOff, ChevronLeft } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Input, Button, DaftarAlert, DaftarToast } from '../../components';
import useStaffStore from '../../store/useStaffStore';

// Чипы ролей — статичные данные, вынесены за компонент (rendering-hoist-jsx)
const ROLES = [
  { key: 'owner', labelKey: 'staff_role_owner' },
  { key: 'seller', labelKey: 'staff_role_seller' },
];

/**
 * Экран добавления / редактирования сотрудника
 * route.params.staffId → режим редактирования, иначе → добавление
 */
export default function StaffFormScreen({ navigation, route }) {
  const { t } = useTranslation();
  const staffId = route.params?.staffId || null;
  const isEdit = !!staffId;

  const staff = useStaffStore((s) => s.staff);
  const addStaff = useStaffStore((s) => s.addStaff);
  const updateStaff = useStaffStore((s) => s.updateStaff);
  const removeStaff = useStaffStore((s) => s.removeStaff);

  // Форма
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState('seller');
  const [pinVisible, setPinVisible] = useState(false);

  // Ошибки
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [pinError, setPinError] = useState('');

  // Алерт / тост
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Загрузить данные в режиме редактирования
  useEffect(() => {
    if (isEdit) {
      const member = staff.find((s) => s.id === staffId) || null;
      if (member) {
        setName(member.name);
        setPhone(member.phone);
        setPin(member.pin);
        setRole(member.role);
      }
    }
  }, [isEdit, staffId, staff]);

  const handleTogglePin = useCallback(() => {
    setPinVisible((prev) => !prev);
  }, []);

  const handleSelectRole = useCallback((key) => {
    setRole(key);
  }, []);

  const validate = useCallback(() => {
    let valid = true;

    if (!name.trim()) {
      setNameError(t('staff_name') + ' — ' + t('error', 'обязательно'));
      valid = false;
    } else {
      setNameError('');
    }

    if (!phone.trim()) {
      setPhoneError(t('staff_phone') + ' — ' + t('error', 'обязательно'));
      valid = false;
    } else {
      setPhoneError('');
    }

    if (!pin.trim() || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setPinError(t('staff_pin') + ' — 4 ' + t('digits', 'цифры'));
      valid = false;
    } else {
      setPinError('');
    }

    return valid;
  }, [name, phone, pin, t]);

  const handleSave = useCallback(() => {
    if (!validate()) return;

    if (isEdit) {
      updateStaff(staffId, { name: name.trim(), phone: phone.trim(), pin, role });
    } else {
      const newMember = {
        id: Date.now().toString(),
        name: name.trim(),
        phone: phone.trim(),
        pin,
        role,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      addStaff(newMember);
    }

    setToastMessage(t('save'));
    setToastVisible(true);
    setTimeout(() => navigation.goBack(), 1500);
  }, [validate, isEdit, staffId, name, phone, pin, role, updateStaff, addStaff, navigation, t]);

  const handleDelete = useCallback(() => {
    setAlertConfig({
      type: 'confirm',
      title: t('staff_delete'),
      message: t('staff_delete_confirm'),
      confirmText: t('delete'),
      onConfirm: () => {
        setAlertVisible(false);
        removeStaff(staffId);
        navigation.goBack();
      },
    });
    setAlertVisible(true);
  }, [staffId, removeStaff, navigation, t]);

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
            {isEdit ? t('edit') : t('staff_add')}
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
            {/* Имя */}
            <Text style={styles.fieldLabel}>{t('staff_name')}</Text>
            <Input
              value={name}
              onChangeText={setName}
              placeholder={t('staff_name')}
              error={nameError}
            />

            {/* Телефон */}
            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>{t('staff_phone')}</Text>
            <Input
              value={phone}
              onChangeText={setPhone}
              placeholder="+992 XX XXX XXXX"
              keyboardType="phone-pad"
              error={phoneError}
            />

            {/* ПИН */}
            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>{t('staff_pin')}</Text>
            <View style={styles.pinRow}>
              <View style={styles.pinInputWrap}>
                <Input
                  value={pin}
                  onChangeText={setPin}
                  placeholder="••••"
                  keyboardType="number-pad"
                  secureTextEntry={!pinVisible}
                  maxLength={4}
                  error={pinError}
                />
              </View>
              <TouchableOpacity
                style={styles.pinToggle}
                onPress={handleTogglePin}
                activeOpacity={0.7}
              >
                {pinVisible
                  ? <EyeOff size={22} color={colors.textSecondary} />
                  : <Eye size={22} color={colors.textSecondary} />
                }
              </TouchableOpacity>
            </View>

            {/* Роль */}
            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>{t('staff_role')}</Text>
            <RoleSelector roles={ROLES} selected={role} onSelect={handleSelectRole} t={t} />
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
              <Text style={styles.deleteButtonText}>{t('staff_delete')}</Text>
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
function RoleSelector({ roles, selected, onSelect, t }) {
  return (
    <View style={styles.chipsRow}>
      {roles.map((r) => (
        <RoleChip key={r.key} item={r} isSelected={selected === r.key} onSelect={onSelect} t={t} />
      ))}
    </View>
  );
}

function RoleChip({ item, isSelected, onSelect, t }) {
  const handlePress = useCallback(() => {
    onSelect(item.key);
  }, [item.key, onSelect]);

  return (
    <TouchableOpacity
      style={[styles.chip, isSelected && styles.chipSelected]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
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

  // ПИН
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pinInputWrap: {
    flex: 1,
  },
  pinToggle: {
    padding: spacing.sm,
    marginBottom: 2,
  },

  // Чипы ролей
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  chip: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  chipText: {
    ...typography.body,
    fontWeight: '500',
    color: colors.primary,
  },
  chipTextSelected: {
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
