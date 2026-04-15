import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, sizes } from '../../theme';
import { Button, Input, DaftarAlert } from '../../components';
import { isFirebaseAvailable, signInWithPhone } from '../../services/firebaseAuth';
import { authAPI } from '../../services/api';
import useAuthStore from '../../store/useAuthStore';

/**
 * Экран ввода номера телефона (первый шаг авторизации)
 * Формат: +992 XX XXX XXXX (Таджикистан)
 * Поддерживает два режима: Владелец (owner) и Сотрудник (staff)
 */
export default function PhoneScreen({ navigation }) {
  const { t } = useTranslation();
  const login = useAuthStore((s) => s.login);

  // Режим входа: 'owner' — обычный, 'staff' — по PIN
  const [loginMode, setLoginMode] = useState('owner');

  // Общие поля
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  // Поле PIN (только для режима сотрудника)
  const [pin, setPin] = useState('');

  // Форматирование номера по мере ввода
  const handlePhoneChange = (text) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 9) {
      setPhone(digits);
      setError('');
    }
  };

  const handlePinChange = (text) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 4) {
      setPin(digits);
      setError('');
    }
  };

  // Форматированное отображение: XX XXX XXXX
  const formatDisplay = (digits) => {
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  };

  const switchMode = (mode) => {
    setLoginMode(mode);
    setError('');
    setPin('');
  };

  // Вход для владельца — отправляем OTP-код
  const handleGetCode = async () => {
    if (phone.length < 9) {
      setError(t('auth_phone_error', 'Введите полный номер телефона'));
      return;
    }

    setLoading(true);

    const fullPhone = `+992${phone}`;
    const displayPhone = `+992 ${formatDisplay(phone)}`;

    try {
      if (isFirebaseAvailable()) {
        const confirmation = await signInWithPhone(fullPhone);
        navigation.navigate('Code', { phone: displayPhone, confirmation });
      } else {
        await authAPI.sendCode(fullPhone);
        navigation.navigate('Code', { phone: displayPhone });
      }
    } catch (err) {
      const isNetworkError =
        !err.response || err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK';

      if (isNetworkError) {
        navigation.navigate('Code', { phone: displayPhone });
      } else {
        const message =
          err.response?.data?.message || err.message ||
          t('auth_send_code_error', 'Не удалось отправить код');
        setAlertMessage(message);
        setAlertVisible(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Вход для сотрудника — по номеру владельца + PIN
  const handleStaffLogin = async () => {
    if (phone.length < 9) {
      setError(t('auth_phone_error', 'Введите полный номер телефона'));
      return;
    }
    if (pin.length < 4) {
      setError(t('auth_enter_pin', 'PIN-код'));
      return;
    }

    setLoading(true);
    const fullPhone = `+992${phone}`;

    try {
      const response = await authAPI.staffLogin(fullPhone, pin);
      const { data } = response.data;
      await login(data.user, data.access_token);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        t('auth_staff_login_error', 'Неверный PIN или номер');
      setAlertMessage(message);
      setAlertVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const isPhoneValid = phone.length === 9;
  const isStaffValid = isPhoneValid && pin.length === 4;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Лого и заголовок */}
          <View style={styles.logoContainer}>
            <View style={styles.logoGlowWrap}>
              <Image
                source={require('../../../assets/icon.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.tagline}>
              {t('auth_tagline', 'Управление магазином в кармане')}
            </Text>
          </View>

          {/* Форма */}
          <View style={styles.form}>
            {/* Переключатель режима входа */}
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[styles.modeChip, loginMode === 'owner' && styles.modeChipActive]}
                onPress={() => switchMode('owner')}
                activeOpacity={0.75}
              >
                <Text style={[styles.modeChipText, loginMode === 'owner' && styles.modeChipTextActive]}>
                  {t('auth_role_owner', 'Владелец')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeChip, loginMode === 'staff' && styles.modeChipActive]}
                onPress={() => switchMode('staff')}
                activeOpacity={0.75}
              >
                <Text style={[styles.modeChipText, loginMode === 'staff' && styles.modeChipTextActive]}>
                  {t('auth_role_employee', 'Сотрудник')}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.title}>
              {t('auth_enter_phone', 'Номер телефона')}
            </Text>
            <Text style={styles.subtitle}>
              {loginMode === 'owner'
                ? t('auth_subtitle', 'Мы отправим вам SMS с кодом')
                : t('auth_subtitle_staff', 'Номер телефона владельца магазина')}
            </Text>

            {/* Поле ввода с префиксом +992 */}
            <View style={styles.phoneRow}>
              <View style={styles.prefixBox}>
                <Phone size={16} color={colors.primary} />
                <Text style={styles.prefixText}>+992</Text>
              </View>
              <View style={[styles.inputBox, error ? styles.inputBoxError : null]}>
                <Input
                  value={formatDisplay(phone)}
                  onChangeText={handlePhoneChange}
                  placeholder="XX XXX XXXX"
                  keyboardType="phone-pad"
                  style={styles.phoneInput}
                />
              </View>
            </View>

            {/* PIN поле — только для сотрудника */}
            {loginMode === 'staff' && (
              <View style={styles.pinBox}>
                <Input
                  value={pin}
                  onChangeText={handlePinChange}
                  placeholder={t('auth_enter_pin', 'PIN-код')}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                />
              </View>
            )}

            {/* Ошибка */}
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {/* Кнопка */}
            {loginMode === 'owner' ? (
              <Button
                title={t('auth_get_code', 'Получить код →')}
                onPress={handleGetCode}
                disabled={!isPhoneValid}
                loading={loading}
                style={styles.button}
              />
            ) : (
              <Button
                title={t('auth_login', 'Войти')}
                onPress={handleStaffLogin}
                disabled={!isStaffValid}
                loading={loading}
                style={styles.button}
              />
            )}
          </View>

          {/* Соглашение */}
          {loginMode === 'owner' && (
            <Text style={styles.agreement}>
              {t('auth_agreement', 'Нажимая «Получить код», вы соглашаетесь с условиями использования')}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <DaftarAlert
        visible={alertVisible}
        type="error"
        title={t('auth_error', 'Ошибка')}
        message={alertMessage}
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
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Лого
  logoContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxxl * 2,
    paddingBottom: spacing.xxxl,
  },
  // Обёртка для свечения — работает на Android через border + padding
  logoGlowWrap: {
    borderRadius: borderRadius.xl + 8,
    marginBottom: spacing.lg,
    padding: 6,
    backgroundColor: 'rgba(169, 179, 136, 0.25)',
    borderWidth: 2,
    borderColor: 'rgba(169, 179, 136, 0.35)',
  },
  logoImage: {
    width: 140,
    height: 140,
    borderRadius: borderRadius.xl,
  },
  tagline: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
    letterSpacing: 0.2,
  },

  // Форма
  form: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.xl,
    shadowColor: '#1A2A14',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 20,
  },

  // Поле телефона
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: sizes.inputHeight,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primaryTint,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary + '40',
  },
  prefixText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  inputBox: {
    flex: 1,
  },
  inputBoxError: {
    // Ошибка подсвечивается через Input компонент
  },
  phoneInput: {
    marginBottom: 0,
  },

  // Переключатель режима
  modeToggle: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
    backgroundColor: colors.primaryTint,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  modeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  modeChipActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  modeChipText: {
    ...typography.buttonSmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  modeChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  // PIN поле
  pinBox: {
    marginTop: spacing.sm,
  },

  error: {
    ...typography.caption,
    color: colors.error,
    marginBottom: spacing.md,
    marginTop: -spacing.sm,
  },

  button: {
    marginTop: spacing.md,
  },

  // Соглашение
  agreement: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xl,
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
});
