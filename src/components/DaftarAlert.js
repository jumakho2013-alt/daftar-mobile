import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react-native';
import { colors, typography, borderRadius, spacing, shadows } from '../theme';

/**
 * Кастомный алерт в стилистике Daftar
 *
 * type: 'success' | 'warning' | 'error' | 'info' | 'confirm'
 * visible: boolean
 * title: string
 * message: string
 * onClose: () => void
 * onConfirm: () => void (для confirm типа)
 * confirmText: string
 * cancelText: string
 */
export default function DaftarAlert({
  visible,
  type = 'info',
  title,
  message,
  onClose,
  onConfirm,
  confirmText,
  cancelText,
}) {
  const config = alertConfig[type] || alertConfig.info;
  const IconComponent = config.icon;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              {/* Иконка */}
              <View style={[styles.iconCircle, { backgroundColor: config.bgColor }]}>
                <IconComponent size={28} color={config.iconColor} />
              </View>

              {/* Заголовок */}
              <Text style={styles.title}>{title}</Text>

              {/* Сообщение */}
              {message ? <Text style={styles.message}>{message}</Text> : null}

              {/* Кнопки */}
              <View style={styles.buttons}>
                {type === 'confirm' ? (
                  <>
                    <TouchableOpacity
                      style={[styles.button, styles.cancelButton]}
                      onPress={onClose}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelText}>
                        {cancelText || 'Отмена'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.button, styles.confirmButton, { backgroundColor: config.buttonColor }]}
                      onPress={onConfirm}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.confirmText}>
                        {confirmText || 'Да'}
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.button, styles.okButton, { backgroundColor: config.buttonColor }]}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.okText}>
                      {confirmText || 'Хорошо'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const alertConfig = {
  success: {
    icon: CheckCircle,
    iconColor: '#4A7A3A',
    bgColor: '#EDF5E8',
    buttonColor: colors.primaryLight,
  },
  warning: {
    icon: AlertTriangle,
    iconColor: '#B8860B',
    bgColor: '#FFF8E7',
    buttonColor: colors.warning,
  },
  error: {
    icon: XCircle,
    iconColor: '#A14035',
    bgColor: '#FDECEB',
    buttonColor: colors.error,
  },
  info: {
    icon: Info,
    iconColor: colors.primary,
    bgColor: colors.primaryTint,
    buttonColor: colors.primaryLight,
  },
  confirm: {
    icon: AlertTriangle,
    iconColor: '#B8860B',
    bgColor: '#FFF8E7',
    buttonColor: colors.error,
  },
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xxl,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    ...shadows.large,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.sm,
  },
  button: {
    flex: 1,
    height: 44,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F0ECE3',
  },
  cancelText: {
    ...typography.buttonSmall,
    color: colors.textSecondary,
  },
  confirmButton: {},
  confirmText: {
    ...typography.buttonSmall,
    color: colors.white,
  },
  okButton: {
    flex: 1,
  },
  okText: {
    ...typography.buttonSmall,
    color: colors.textPrimary,
  },
});
