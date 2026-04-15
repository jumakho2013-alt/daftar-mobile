import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronDown, HelpCircle } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// Android LayoutAnimation support
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FAQ_ITEMS = [
  { questionKey: 'faq_q1', answerKey: 'faq_a1' },
  { questionKey: 'faq_q2', answerKey: 'faq_a2' },
  { questionKey: 'faq_q3', answerKey: 'faq_a3' },
  { questionKey: 'faq_q4', answerKey: 'faq_a4' },
  { questionKey: 'faq_q5', answerKey: 'faq_a5' },
  { questionKey: 'faq_q6', answerKey: 'faq_a6' },
  { questionKey: 'faq_q7', answerKey: 'faq_a7' },
  { questionKey: 'faq_q8', answerKey: 'faq_a8' },
];

/**
 * Экран помощи и FAQ с анимированным раскрытием
 */
export default function HelpScreen({ navigation }) {
  const { t } = useTranslation();
  const [expandedIndex, setExpandedIndex] = useState(null);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleToggle = useCallback((index) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIndex((prev) => (prev === index ? null : index));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <ArrowLeft size={22} color={colors.textOnPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('help_title', 'Помощь')}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Иконка */}
        <View style={styles.iconBlock}>
          <View style={styles.helpIconBox}>
            <HelpCircle size={40} color={colors.primary} />
          </View>
          <Text style={styles.subtitle}>{t('help_subtitle', 'Частые вопросы')}</Text>
        </View>

        {/* FAQ список */}
        {FAQ_ITEMS.map((item, index) => (
          <FaqItem
            key={item.questionKey}
            question={t(item.questionKey)}
            answer={t(item.answerKey)}
            isExpanded={expandedIndex === index}
            onToggle={() => handleToggle(index)}
          />
        ))}

        <Text style={styles.footer}>
          {t('help_footer', 'Если вопрос не найден — напишите в поддержку')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- Элемент FAQ ----------
function FaqItem({ question, answer, isExpanded, onToggle }) {
  const rotateAnim = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;

  const handlePress = useCallback(() => {
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    onToggle();
  }, [isExpanded, onToggle, rotateAnim]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={[styles.faqCard, isExpanded && styles.faqCardExpanded]}>
      <TouchableOpacity
        style={styles.faqHeader}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <Text style={styles.faqQuestion}>{question}</Text>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <ChevronDown size={20} color={colors.primary} />
        </Animated.View>
      </TouchableOpacity>

      {isExpanded ? (
        <View style={styles.faqBody}>
          <View style={styles.faqDivider} />
          <Text style={styles.faqAnswer}>{answer}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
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

  // Иконка + подзаголовок
  iconBlock: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  helpIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.small,
  },
  subtitle: {
    ...typography.h3,
    color: colors.textOnPrimary,
  },

  // Карточка FAQ
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    ...shadows.small,
    overflow: 'hidden',
  },
  faqCardExpanded: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  faqQuestion: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  faqBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  faqDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  faqAnswer: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Футер
  footer: {
    ...typography.caption,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
