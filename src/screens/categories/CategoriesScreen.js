import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plus, Tag, Edit2, Trash2, Check, X, ArrowLeft } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { DaftarAlert, DaftarToast } from '../../components';
import useProductStore from '../../store/useProductStore';

// Android LayoutAnimation support
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Экран управления категориями (CRUD)
 */
export default function CategoriesScreen({ navigation }) {
  const { t } = useTranslation();
  const categories = useProductStore((s) => s.categories);
  const products = useProductStore((s) => s.products);
  const addCategory = useProductStore((s) => s.addCategory);
  const updateCategory = useProductStore((s) => s.updateCategory);
  const removeCategory = useProductStore((s) => s.removeCategory);

  // Состояние добавления новой категории
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');

  // Инлайн-редактирование
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Alert / Toast
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const addInputRef = useRef(null);
  const editInputRef = useRef(null);

  // Количество товаров в категории
  const getProductCount = useCallback(
    (categoryId) => products.filter((p) => p.categoryId === categoryId).length,
    [products]
  );

  // Показать поле добавления
  const handleShowAdd = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsAdding(true);
    setNewName('');
    setTimeout(() => addInputRef.current?.focus(), 100);
  }, []);

  // Сохранить новую категорию
  const handleSaveNew = useCallback(() => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const category = {
      id: Date.now().toString(),
      name: trimmed,
      created_at: new Date().toISOString(),
    };
    addCategory(category);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsAdding(false);
    setNewName('');
    setToastMessage(t('cat_added', 'Категория добавлена'));
    setToastVisible(true);
  }, [newName, addCategory, t]);

  // Отменить добавление
  const handleCancelAdd = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsAdding(false);
    setNewName('');
  }, []);

  // Начать редактирование
  const handleStartEdit = useCallback((category) => {
    setEditingId(category.id);
    setEditingName(category.name);
    setTimeout(() => editInputRef.current?.focus(), 100);
  }, []);

  // Сохранить редактирование
  const handleSaveEdit = useCallback(() => {
    const trimmed = editingName.trim();
    if (!trimmed || !editingId) return;
    updateCategory(editingId, { name: trimmed });
    setEditingId(null);
    setEditingName('');
    setToastMessage(t('cat_updated', 'Категория обновлена'));
    setToastVisible(true);
  }, [editingId, editingName, updateCategory, t]);

  // Отменить редактирование
  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingName('');
  }, []);

  // Удалить категорию с подтверждением
  const handleDelete = useCallback(
    (category) => {
      const count = getProductCount(category.id);
      setAlertConfig({
        type: 'confirm',
        title: t('cat_delete_title', 'Удалить категорию?'),
        message:
          count > 0
            ? t('cat_delete_desc_with_products', 'Товары ({{count}}) будут переведены в «Без категории»').replace('{{count}}', count)
            : t('cat_delete_desc', 'Это действие нельзя отменить'),
        confirmText: t('delete', 'Удалить'),
        onConfirm: () => {
          setAlertVisible(false);
          removeCategory(category.id);
          setToastMessage(t('cat_deleted', 'Категория удалена'));
          setToastVisible(true);
        },
      });
      setAlertVisible(true);
    },
    [getProductCount, removeCategory, t]
  );

  const renderItem = useCallback(
    ({ item }) => (
      <CategoryCard
        category={item}
        productCount={getProductCount(item.id)}
        isEditing={editingId === item.id}
        editingName={editingName}
        editInputRef={editInputRef}
        onEditNameChange={setEditingName}
        onStartEdit={handleStartEdit}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
        onDelete={handleDelete}
        t={t}
      />
    ),
    [
      editingId,
      editingName,
      getProductCount,
      handleStartEdit,
      handleSaveEdit,
      handleCancelEdit,
      handleDelete,
      t,
    ]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Шапка */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('cat_title', 'Категории')}</Text>
        <TouchableOpacity style={styles.addButton} onPress={handleShowAdd} activeOpacity={0.8}>
          <Plus size={18} color={colors.textOnPrimary} />
          <Text style={styles.addButtonText}>{t('cat_add', 'Добавить')}</Text>
        </TouchableOpacity>
      </View>

      {/* Поле добавления */}
      {isAdding ? (
        <View style={styles.addRow}>
          <TextInput
            ref={addInputRef}
            style={styles.addInput}
            value={newName}
            onChangeText={setNewName}
            placeholder={t('cat_name_placeholder', 'Название категории')}
            placeholderTextColor={colors.textSecondary}
            returnKeyType="done"
            onSubmitEditing={handleSaveNew}
            maxLength={40}
          />
          <TouchableOpacity style={styles.iconBtn} onPress={handleSaveNew} activeOpacity={0.8}>
            <Check size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleCancelAdd} activeOpacity={0.8}>
            <X size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Список */}
      {categories.length === 0 ? (
        <EmptyState onAdd={handleShowAdd} t={t} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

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

// ---------- Карточка категории ----------
function CategoryCard({
  category,
  productCount,
  isEditing,
  editingName,
  editInputRef,
  onEditNameChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  t,
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardIconBox}>
        <Tag size={18} color={colors.primary} />
      </View>

      <View style={styles.cardContent}>
        {isEditing ? (
          <TextInput
            ref={editInputRef}
            style={styles.editInput}
            value={editingName}
            onChangeText={onEditNameChange}
            returnKeyType="done"
            onSubmitEditing={onSaveEdit}
            maxLength={40}
            autoFocus
          />
        ) : (
          <>
            <Text style={styles.cardName}>{category.name}</Text>
            <Text style={styles.cardCount}>
              {productCount} {t('cat_products_count', 'товаров')}
            </Text>
          </>
        )}
      </View>

      <View style={styles.cardActions}>
        {isEditing ? (
          <>
            <TouchableOpacity style={styles.actionBtn} onPress={onSaveEdit} activeOpacity={0.7}>
              <Check size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={onCancelEdit} activeOpacity={0.7}>
              <X size={18} color={colors.error} />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onStartEdit(category)}
              activeOpacity={0.7}
            >
              <Edit2 size={18} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => onDelete(category)}
              activeOpacity={0.7}
            >
              <Trash2 size={18} color={colors.error} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

// ---------- Пустое состояние ----------
function EmptyState({ onAdd, t }) {
  return (
    <View style={styles.emptyState}>
      <Tag size={48} color={colors.borderOnDark} />
      <Text style={styles.emptyText}>{t('cat_empty', 'Категорий пока нет')}</Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAdd} activeOpacity={0.8}>
        <Text style={styles.emptyButtonText}>{t('cat_add_first', 'Добавить категорию')}</Text>
      </TouchableOpacity>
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
    marginLeft: spacing.sm,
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
  },

  // Поле добавления
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.small,
    gap: spacing.sm,
  },
  addInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  iconBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Список
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // Карточка
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.small,
    gap: spacing.md,
  },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  cardCount: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  editInput: {
    ...typography.body,
    color: colors.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
    paddingVertical: 2,
  },

  // Пустое состояние
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  emptyText: {
    ...typography.body,
    color: colors.textLight,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
  },
  emptyButtonText: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
});
