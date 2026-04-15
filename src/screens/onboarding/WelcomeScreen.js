import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button } from '../../components';

/**
 * Экран приветствия (Шаг 1 онбординга)
 * Показывается только при первом запуске приложения
 */
export default function WelcomeScreen({ navigation }) {
  const { t } = useTranslation();

  const features = [
    {
      icon: '📦',
      text: t('onboarding_feature_1', 'Все товары в одном месте'),
    },
    {
      icon: '💰',
      text: t('onboarding_feature_2', 'Точный учёт прибыли'),
    },
    {
      icon: '📊',
      text: t('onboarding_feature_3', 'Отчёты за секунду'),
    },
  ];

  // Анимации для плавного появления (staggered fade-in)
  const logoAnim = useRef(new Animated.Value(0)).current;
  const featureAnims = useRef(features.map(() => new Animated.Value(0))).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Лого появляется первым
    Animated.timing(logoAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Карточки фич появляются с задержкой по очереди
    const featureSequence = featureAnims.map((anim, i) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 350,
        delay: 300 + i * 120,
        useNativeDriver: true,
      })
    );

    // Кнопка — последняя
    const buttonSeq = Animated.timing(buttonAnim, {
      toValue: 1,
      duration: 350,
      delay: 300 + features.length * 120 + 100,
      useNativeDriver: true,
    });

    Animated.parallel([...featureSequence, buttonSeq]).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Лого */}
        <Animated.View
          style={[
            styles.logoSection,
            { opacity: logoAnim, transform: [{ translateY: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] },
          ]}
        >
          <View style={styles.logoGlow}>
            <Image
              source={require('../../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.subtitle}>
            {t('welcome_subtitle', 'Учёт товаров и продаж для вашего бизнеса')}
          </Text>
        </Animated.View>

        {/* Карточка с возможностями */}
        <View style={styles.featuresCard}>
          {features.map((item, index) => (
            <Animated.View
              key={index}
              style={[
                styles.featureRow,
                index < features.length - 1 && styles.featureRowBorder,
                {
                  opacity: featureAnims[index],
                  transform: [{ translateX: featureAnims[index].interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
                },
              ]}
            >
              <Text style={styles.featureIcon}>{item.icon}</Text>
              <Text style={styles.featureText}>{item.text}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Кнопка */}
        <Animated.View style={{ opacity: buttonAnim }}>
          <Button
            title={t('lets_start', 'Начнём →')}
            onPress={() => navigation.navigate('BusinessSetup')}
            style={styles.button}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    justifyContent: 'center',
  },

  // Секция лого
  logoSection: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxxl,
  },
  // Обёртка для свечения — работает на Android через border + padding
  logoGlow: {
    borderRadius: borderRadius.xl + 8,
    marginBottom: spacing.md,
    padding: 8,
    backgroundColor: 'rgba(169, 179, 136, 0.25)',
    borderWidth: 2,
    borderColor: 'rgba(169, 179, 136, 0.35)',
  },
  logoImage: {
    width: 180,
    height: 180,
    borderRadius: borderRadius.xl,
  },
  subtitle: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.md,
  },

  // Карточка с фичами
  featuresCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xxxl,
    shadowColor: '#3A4A2F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.lg,
  },
  featureRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  featureIcon: {
    fontSize: 28,
    width: 40,
    textAlign: 'center',
  },
  featureText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
    flex: 1,
  },

  // Кнопка
  button: {
    marginBottom: spacing.xl,
  },
});
