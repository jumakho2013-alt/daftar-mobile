import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, MessageSquare } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, sizes, shadows } from '../../theme';
import { Button, DaftarToast, DaftarAlert } from '../../components';
import { authAPI } from '../../services/api';
import { confirmCode as firebaseConfirmCode, isFirebaseAvailable } from '../../services/firebaseAuth';
import useAuthStore from '../../store/useAuthStore';

// MVP: правильный код для проверки
const VALID_CODE = '1234';
// Время ожидания повторной отправки (секунды)
const RESEND_TIMEOUT = 60;

/**
 * Экран подтверждения SMS-кода
 * 4 отдельных поля ввода для цифр кода
 */
export default function CodeScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { phone } = route.params || {};
  const login = useAuthStore((s) => s.login);

  // Массив из 4 цифр кода
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  // Таймер обратного отсчёта для повторной отправки
  const [timer, setTimer] = useState(RESEND_TIMEOUT);
  const [canResend, setCanResend] = useState(false);

  // Ссылки на поля ввода для автоперехода фокуса
  const inputRefs = useRef([null, null, null, null]);
  const timerRef = useRef(null);

  // Запуск таймера при монтировании
  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startTimer = useCallback(() => {
    setTimer(RESEND_TIMEOUT);
    setCanResend(false);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Firebase confirmation объект (если Firebase отправил SMS)
  const firebaseConfirmation = route?.params?.confirmation || null;

  // Проверка кода
  const verifyCode = useCallback(async (code) => {
    setLoading(true);

    try {
      if (firebaseConfirmation) {
        // Firebase путь — проверяем код через Firebase
        const userCredential = await firebaseConfirmCode(firebaseConfirmation, code);
        const fbUser = userCredential.user;

        // Логиним через наш backend с Firebase данными
        try {
          const response = await authAPI.verifyCode(phone, VALID_CODE);
          const { user, token, access_token } = response.data || {};
          login(user || { id: fbUser.uid, phone }, token || access_token || 'firebase-token');
        } catch {
          // Backend недоступен — логиним с Firebase данными
          login({ id: fbUser.uid, phone, name: null }, 'firebase-token');
        }
      } else {
        // Backend путь — наш сервер проверяет код
        const response = await authAPI.verifyCode(phone, code);
        const { user, token, access_token } = response.data || {};
        const authToken = token || access_token || 'api-token';
        const authUser = user || {
          id: '1',
          phone,
          name: t('auth_default_user', 'Пользователь'),
          store_name: t('auth_default_store', 'Мой магазин'),
        };
        login(authUser, authToken);
      }
    } catch (err) {
      const isNetworkError =
        !err.response || err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK';

      if (!firebaseConfirmation && isNetworkError && code === VALID_CODE) {
        const mockUser = {
          id: '1',
          phone,
          name: t('auth_default_user', 'Пользователь'),
          store_name: t('auth_default_store', 'Мой магазин'),
        };
        login(mockUser, 'mock-token');
      } else {
        const message = err.message || t('auth_wrong_code', 'Неверный код');
        setAlertMessage(message);
        setAlertVisible(true);
        setDigits(['', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } finally {
      setLoading(false);
    }
  }, [phone, login, t, firebaseConfirmation]);

  // Ввод цифры в поле
  const handleDigitChange = useCallback((text, index) => {
    // Берём только последнюю цифру
    const digit = text.replace(/\D/g, '').slice(-1);
    setError('');

    setDigits((prev) => {
      const next = [...prev];
      next[index] = digit;

      // Если введена последняя цифра — автоматически проверяем
      if (digit && index === 3 && next.every((d) => d !== '')) {
        setTimeout(() => verifyCode(next.join('')), 100);
      }

      return next;
    });

    // Автоматически переходим к следующему полю
    if (digit && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  }, [verifyCode]);

  // Обработка Backspace — возврат фокуса назад
  const handleKeyPress = useCallback((e, index) => {
    if (e.nativeEvent.key === 'Backspace' && index > 0) {
      // Check current digits state to decide if we should move focus back
      setDigits((prev) => {
        if (!prev[index]) {
          inputRefs.current[index - 1]?.focus();
        }
        return prev; // no state change
      });
    }
  }, []);

  // Кнопка "Проверить" (если пользователь не заполнил автоматически)
  const handleVerify = () => {
    const code = digits.join('');
    if (code.length < 4) {
      setError(t('auth_enter_code', 'Введите код'));
      return;
    }
    verifyCode(code);
  };

  // Повторная отправка кода
  const handleResend = useCallback(() => {
    if (!canResend) return;
    // MVP: просто перезапускаем таймер
    setDigits(['', '', '', '']);
    setError('');
    startTimer();
    inputRefs.current[0]?.focus();
    setToastMessage(t('auth_code_sent_desc', 'Новый код отправлен') + ' ' + phone);
    setToastVisible(true);
  }, [canResend, startTimer, phone, t]);

  const codeComplete = digits.every((d) => d !== '');

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Шапка */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ArrowLeft size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Иконка */}
          <View style={styles.iconContainer}>
            <MessageSquare size={40} color={colors.primary} />
          </View>

          {/* Заголовок */}
          <Text style={styles.title}>
            {t('auth_enter_code', 'Введите код')}
          </Text>
          <Text style={styles.subtitle}>
            {t('auth_code_sent_to', 'Код отправлен на номер')}
          </Text>
          <Text style={styles.phoneNumber}>{phone}</Text>

          {/* 4 поля для цифр */}
          <View style={styles.digitsRow}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => { inputRefs.current[index] = ref; }}
                style={[
                  styles.digitInput,
                  digit ? styles.digitFilled : null,
                  error ? styles.digitError : null,
                ]}
                value={digit}
                onChangeText={(text) => handleDigitChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                caretHidden
              />
            ))}
          </View>

          {/* Сообщение об ошибке */}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {/* Кнопка проверки */}
          <Button
            title={t('auth_verify', 'Подтвердить')}
            onPress={handleVerify}
            disabled={!codeComplete}
            loading={loading}
            style={styles.button}
          />

          {/* Повторная отправка */}
          <View style={styles.resendRow}>
            {canResend ? (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendActive}>
                  {t('auth_resend_code', 'Отправить код повторно')}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.resendTimer}>
                {t('auth_resend_in', 'Повторная отправка через')} {timer} {t('auth_seconds', 'сек.')}
              </Text>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      <DaftarToast
        visible={toastVisible}
        type="success"
        message={toastMessage}
        onHide={() => setToastVisible(false)}
      />

      <DaftarAlert
        visible={alertVisible}
        type="error"
        title={t('auth_wrong_code_title', 'Неверный код')}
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

  // Шапка с кнопкой назад
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.small,
  },

  // Контент
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h1,
    color: colors.textOnPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  phoneNumber: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textOnPrimary,
    marginBottom: spacing.xxxl,
    textAlign: 'center',
  },

  // Поля ввода цифр
  digitsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  digitInput: {
    width: 60,
    height: 68,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.borderOnDark,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    ...shadows.small,
  },
  digitFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  digitError: {
    borderColor: colors.error,
    backgroundColor: '#FFF5F3',
  },

  error: {
    ...typography.bodySmall,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },

  button: {
    width: '100%',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },

  // Повторная отправка
  resendRow: {
    alignItems: 'center',
  },
  resendTimer: {
    ...typography.bodySmall,
    color: colors.textLight,
  },
  resendActive: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.surface,
    textDecorationLine: 'underline',
  },
});
