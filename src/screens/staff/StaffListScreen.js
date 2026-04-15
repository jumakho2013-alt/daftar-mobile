import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { UserPlus, Users, ArrowLeft } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import useStaffStore from '../../store/useStaffStore';

/**
 * Экран списка сотрудников
 */
export default function StaffListScreen({ navigation }) {
  const { t } = useTranslation();
  const staff = useStaffStore((s) => s.staff);

  const handleAdd = useCallback(() => {
    navigation.navigate('StaffForm', {});
  }, [navigation]);

  const handlePress = useCallback(
    (member) => {
      navigation.navigate('StaffForm', { staffId: member.id });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item }) => <StaffCard member={item} onPress={handlePress} />,
    [handlePress]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('staff_title')}</Text>
        {staff.length > 0 ? (
          <TouchableOpacity style={styles.addButton} onPress={handleAdd} activeOpacity={0.8}>
            <UserPlus size={18} color={colors.textOnPrimary} />
            <Text style={styles.addButtonText}>{t('staff_add')}</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 36 }} />}
      </View>

      {staff.length === 0 ? (
        <EmptyState onAdd={handleAdd} t={t} />
      ) : (
        <FlatList
          data={staff}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

// ---------- Карточка сотрудника ----------

function StaffCard({ member, onPress }) {
  const { t } = useTranslation();

  const handlePress = useCallback(() => {
    onPress(member);
  }, [onPress, member]);

  const roleLabel =
    member.role === 'owner' ? t('staff_role_owner') : t('staff_role_seller');

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      {/* Аватар */}
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {member.name.charAt(0).toUpperCase()}
        </Text>
      </View>

      {/* Инфо */}
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{member.name}</Text>
        <Text style={styles.cardPhone}>{member.phone}</Text>
      </View>

      {/* Правая часть: роль + статус */}
      <View style={styles.cardRight}>
        <View style={[styles.roleBadge, member.role === 'owner' && styles.roleBadgeOwner]}>
          <Text style={[styles.roleText, member.role === 'owner' && styles.roleTextOwner]}>
            {roleLabel}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, member.is_active ? styles.dotActive : styles.dotInactive]} />
          <Text style={styles.statusText}>
            {member.is_active ? t('staff_active') : t('staff_inactive')}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ---------- Пустое состояние ----------

function EmptyState({ onAdd, t }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Users size={48} color={colors.primaryLight} />
      </View>
      <Text style={styles.emptyText}>{t('staff_empty')}</Text>
      <TouchableOpacity style={styles.emptyAddButton} onPress={onAdd} activeOpacity={0.8}>
        <UserPlus size={18} color={colors.textOnPrimary} />
        <Text style={styles.emptyAddText}>{t('staff_add')}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- Стили ----------

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    marginLeft: spacing.md,
    ...typography.h2,
    color: colors.textOnPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  addButtonText: {
    ...typography.buttonSmall,
    color: colors.textOnPrimary,
    fontWeight: '600',
  },

  // Список
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
    paddingTop: spacing.sm,
  },

  // Карточка
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.small,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    ...typography.h3,
    color: colors.textOnPrimary,
    fontWeight: '700',
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardPhone: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  cardRight: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  roleBadge: {
    backgroundColor: colors.primaryTint,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  roleBadgeOwner: {
    backgroundColor: colors.primary + '20',
  },
  roleText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  roleTextOwner: {
    color: colors.primaryDark,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: '#4A9A5A',
  },
  dotInactive: {
    backgroundColor: colors.textSecondary,
  },
  statusText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  // Пустое состояние
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.lg,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  emptyAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
  },
  emptyAddText: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
});
