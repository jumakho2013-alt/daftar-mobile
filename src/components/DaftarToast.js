import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react-native';
import { colors, typography, borderRadius, spacing, shadows } from '../theme';

/**
 * Тост-уведомление — появляется сверху и пропадает через 2 секунды
 *
 * type: 'success' | 'warning' | 'error'
 * message: string
 * visible: boolean
 * onHide: () => void
 */
export default function DaftarToast({ visible, type = 'success', message, onHide, duration = 2000 }) {
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Показать
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Скрыть через duration
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (onHide) onHide();
        });
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration, onHide, translateY, opacity]);

  if (!visible) return null;

  const config = toastConfig[type] || toastConfig.success;
  const IconComponent = config.icon;

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: config.bg },
        { transform: [{ translateY }], opacity },
      ]}
    >
      <IconComponent size={20} color={config.iconColor} />
      <Text style={[styles.text, { color: config.textColor }]}>{message}</Text>
    </Animated.View>
  );
}

const toastConfig = {
  success: {
    icon: CheckCircle,
    bg: '#E8F5E2',
    iconColor: '#4A7A3A',
    textColor: '#2D5A1E',
  },
  warning: {
    icon: AlertTriangle,
    bg: '#FFF8E7',
    iconColor: '#B8860B',
    textColor: '#8B6914',
  },
  error: {
    icon: XCircle,
    bg: '#FDECEB',
    iconColor: '#A14035',
    textColor: '#8B2020',
  },
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    gap: spacing.md,
    zIndex: 9999,
    ...shadows.medium,
  },
  text: {
    ...typography.bodySmall,
    fontWeight: '600',
    flex: 1,
  },
});
