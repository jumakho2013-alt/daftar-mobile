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
import { PlusCircle, MapPin, CheckCircle, ArrowLeft } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarToast } from '../../components';
import useStoreStore from '../../store/useStoreStore';

// Типы точек — статично, вынесено за компонент (rendering-hoist-jsx)
const TYPE_LABELS = {
  grocery: 'onboarding_type_grocery',
  household: 'onboarding_type_household',
  clothing: 'onboarding_type_clothing',
  other: 'onboarding_type_other',
};

/**
 * Экран списка торговых точек
 */
export default function StoreListScreen({ navigation }) {
  const { t } = useTranslation();
  const stores = useStoreStore((s) => s.stores);
  const activeStoreId = useStoreStore((s) => s.activeStoreId);
  const setActiveStore = useStoreStore((s) => s.setActiveStore);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const handleAdd = useCallback(() => {
    navigation.navigate('StoreForm', {});
  }, [navigation]);

  const handleTap = useCallback(
    (store) => {
      if (store.id !== activeStoreId) {
        setActiveStore(store.id);
        setToastMessage(t('stores_switched'));
        setToastVisible(true);
      }
    },
    [activeStoreId, setActiveStore, t]
  );

  const handleLongPress = useCallback(
    (store) => {
      navigation.navigate('StoreForm', { storeId: store.id });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item }) => (
      <StoreCard
        store={item}
        isActive={item.id === activeStoreId}
        onTap={handleTap}
        onLongPress={handleLongPress}
        t={t}
      />
    ),
    [activeStoreId, handleTap, handleLongPress, t]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('stores_title')}</Text>
        {stores.length > 0 ? (
          <TouchableOpacity style={styles.addButton} onPress={handleAdd} activeOpacity={0.8}>
            <PlusCircle size={18} color={colors.textOnPrimary} />
            <Text style={styles.addButtonText}>{t('stores_add')}</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 36 }} />}
      </View>

      {stores.length === 0 ? (
        <EmptyState onAdd={handleAdd} t={t} />
      ) : (
        <FlatList
          data={stores}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <DaftarToast
        visible={toastVisible}
        type="success"
        message={toastMessage}
        onHide={() => setToastVisible(false)}
      />
    </SafeAreaView>
  );
}

// ---------- Карточка точки ----------

function StoreCard({ store, isActive, onTap, onLongPress, t }) {
  const handleTap = useCallback(() => onTap(store), [onTap, store]);
  const handleLongPress = useCallback(() => onLongPress(store), [onLongPress, store]);

  const typeKey = TYPE_LABELS[store.type] || 'onboarding_type_other';

  return (
    <TouchableOpacity
      style={[styles.card, isActive && styles.cardActive]}
      onPress={handleTap}
      onLongPress={handleLongPress}
      activeOpacity={0.85}
      delayLongPress={400}
    >
      {/* Иконка */}
      <View style={[styles.storeIcon, isActive && styles.storeIconActive]}>
        <MapPin size={24} color={isActive ? colors.textOnPrimary : colors.primary} />
      </View>

      {/* Инфо */}
      <View style={styles.cardInfo}>
        <Text style={styles.storeName}>{store.name}</Text>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{t(typeKey)}</Text>
        </View>
        {store.address ? (
          <Text style={styles.storeAddress} numberOfLines={1}>{store.address}</Text>
        ) : null}
      </View>

      {/* Галочка активной точки */}
      {isActive && (
        <CheckCircle size={24} color={colors.primary} style={styles.checkIcon} />
      )}
    </TouchableOpacity>
  );
}

// ---------- Пустое состояние ----------

function EmptyState({ onAdd, t }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <MapPin size={48} color={colors.primaryLight} />
      </View>
      <Text style={styles.emptyText}>{t('stores_empty')}</Text>
      <TouchableOpacity style={styles.emptyAddButton} onPress={onAdd} activeOpacity={0.8}>
        <PlusCircle size={18} color={colors.textOnPrimary} />
        <Text style={styles.emptyAddText}>{t('stores_add')}</Text>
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
    ...typography.h2,
    color: colors.textOnPrimary,
    flex: 1,
    marginLeft: spacing.md,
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: {
    borderColor: colors.primaryLight,
  },
  storeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storeIconActive: {
    backgroundColor: colors.primaryLight,
  },
  cardInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  storeName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryTint,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  typeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  storeAddress: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  checkIcon: {
    marginLeft: spacing.sm,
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
