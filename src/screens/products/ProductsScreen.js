import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plus, Package } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { SearchBar, ProductCard } from '../../components';
import useProductStore from '../../store/useProductStore';
import useAuthStore from '../../store/useAuthStore';

// Вкладки фильтрации
const TABS = ['all', 'lowStock', 'categories'];

/**
 * Экран списка товаров с поиском и вкладками
 */
export default function ProductsScreen({ navigation }) {
  const { t } = useTranslation();

  const isStaff = useAuthStore((s) => s.user?.role === 'seller');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const products = useProductStore((s) => s.products);
  const categories = useProductStore((s) => s.categories);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.quantity <= (p.min_quantity || 5)),
    [products]
  );

  // Отфильтрованный список на основе вкладки и поиска
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim();

    if (activeTab === 'lowStock') {
      const low = lowStockProducts;
      if (!query) return low;
      const lower = query.toLowerCase();
      return low.filter((p) => p.name.toLowerCase().includes(lower));
    }

    if (query) {
      const lower = query.toLowerCase();
      return products.filter((p) =>
        p.name.toLowerCase().includes(lower) ||
        (p.barcode && p.barcode.includes(query))
      );
    }
    return products;
  }, [searchQuery, activeTab, products, lowStockProducts]);

  // Группировка по категориям (для вкладки «Категории»)
  const categoriesData = useMemo(() => {
    if (activeTab !== 'categories') return [];

    const query = searchQuery.trim().toLowerCase();
    const grouped = {};

    products.forEach((p) => {
      const cat = p.category || t('products_categories', 'Категории');
      if (!grouped[cat]) grouped[cat] = [];
      if (!query || p.name.toLowerCase().includes(query)) {
        grouped[cat].push(p);
      }
    });

    return Object.entries(grouped)
      .filter(([, items]) => items.length > 0)
      .map(([name, items]) => ({ name, items, key: name }));
  }, [activeTab, searchQuery, products, t]);

  const handleProductPress = useCallback((product) => {
    navigation.navigate('ProductDetail', { productId: product.id });
  }, [navigation]);

  const handleAddProduct = useCallback(() => {
    navigation.navigate('AddProduct');
  }, [navigation]);

  // Метки вкладок
  const tabLabels = {
    all: `${t('products_all', 'Все')} (${products.length})`,
    lowStock: `${t('products_low', 'Мало')} (${lowStockProducts.length})`,
    categories: t('products_categories', 'Категории'),
  };

  // Рендер одного товара
  const renderProduct = useCallback(({ item }) => (
    <ProductCard
      product={item}
      onPress={() => handleProductPress(item)}
      showPurchasePrice={!isStaff}
    />
  ), [handleProductPress, isStaff]);

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('products_title', 'Товары')}</Text>
        {!isStaff && (
          <TouchableOpacity style={styles.addButton} onPress={handleAddProduct}>
            <Plus size={20} color={colors.textPrimary} />
            <Text style={styles.addButtonText}>{t('products_add', 'Добавить')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Поиск */}
      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('search', 'Поиск...')}
        />
      </View>

      {/* Вкладки */}
      <View style={styles.tabsRow}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tabLabels[tab]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Список */}
      {activeTab === 'categories' ? (
        // Вид по категориям
        <FlatList
          data={categoriesData}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: category }) => (
            <View style={styles.categoryGroup}>
              <Text style={styles.categoryName}>{category.name}</Text>
              {category.items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onPress={() => handleProductPress(product)}
                  showPurchasePrice={!isStaff}
                />
              ))}
            </View>
          )}
          ListEmptyComponent={<EmptyState onAdd={handleAddProduct} t={t} />}
        />
      ) : (
        // Обычный список
        <FlatList
          data={filteredProducts}
          keyExtractor={keyExtractor}
          renderItem={renderProduct}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              onAdd={handleAddProduct}
              t={t}
              isSearch={searchQuery.trim().length > 0}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

// Пустое состояние — вынесено из основного компонента
function EmptyState({ onAdd, t, isSearch }) {
  return (
    <View style={emptyStyles.container}>
      <Package size={64} color={colors.primaryLight} />
      <Text style={emptyStyles.title}>
        {isSearch
          ? t('scanner_not_found', 'Товар не найден')
          : t('products_empty', 'Товаров пока нет')}
      </Text>
      {!isSearch && (
        <>
          <Text style={emptyStyles.subtitle}>
            {t('products_empty', 'Товаров пока нет')}
          </Text>
          <TouchableOpacity style={emptyStyles.addButton} onPress={onAdd}>
            <Plus size={20} color={colors.textPrimary} />
            <Text style={emptyStyles.addButtonText}>
              {t('products_add', 'Добавить')}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: spacing.xxxl,
    gap: spacing.md,
  },
  title: {
    ...typography.h3,
    color: colors.textOnPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 20,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  addButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Шапка
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textOnPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  addButtonText: {
    ...typography.buttonSmall,
    color: colors.textPrimary,
  },

  // Поиск
  searchContainer: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },

  // Вкладки
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryDark + '55',
    borderWidth: 1,
    borderColor: colors.borderOnDark,
  },
  tabActive: {
    backgroundColor: colors.surface,
    borderColor: colors.surface,
    ...shadows.card,
  },
  tabText: {
    ...typography.buttonSmall,
    color: colors.textLight,
    textAlign: 'center',
    fontSize: 12,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Список
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Группа категорий
  categoryGroup: {
    marginBottom: spacing.xl,
  },
  categoryName: {
    ...typography.h3,
    color: colors.textOnPrimary,
    marginBottom: spacing.md,
    paddingLeft: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.surface,
  },
});
