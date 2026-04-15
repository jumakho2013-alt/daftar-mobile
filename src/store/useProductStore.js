import { create } from 'zustand';
import { saveStore, loadStore } from './persistence';
import { syncToServer } from '../services/sync';

const STORE_KEY = 'products';

/**
 * Стор товаров с автосохранением на телефоне
 */
const useProductStore = create((set, get) => ({
  // Данные
  products: [],
  categories: [],
  isLoading: true,

  // Загрузить из памяти телефона при старте
  hydrate: async () => {
    const data = await loadStore(STORE_KEY);
    if (data) {
      set({
        products: data.products || [],
        categories: data.categories || [],
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
  },

  // Сохранить текущее состояние
  _save: () => {
    const { products, categories } = get();
    saveStore(STORE_KEY, { products, categories });
  },

  // Добавить товар
  addProduct: (product) => {
    set((state) => ({ products: [product, ...state.products] }));
    get()._save();
    // Синхронизировать с сервером (фоново, не блокирует UI)
    syncToServer().catch(() => {});
  },

  // Обновить товар
  updateProduct: (id, updates) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
    get()._save();
    // Синхронизировать с сервером (фоново, не блокирует UI)
    syncToServer().catch(() => {});
  },

  // Удалить товар
  removeProduct: (id) => {
    set((state) => ({
      products: state.products.filter((p) => p.id !== id),
    }));
    get()._save();
  },

  // Уменьшить остаток при продаже
  decreaseStock: (id, quantity) => {
    const qty = Number(quantity) || 0;
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, quantity: Math.max(0, (Number(p.quantity) || 0) - qty) } : p
      ),
    }));
    get()._save();
  },

  // Увеличить остаток при приходе
  increaseStock: (id, quantity) => {
    const qty = Number(quantity) || 0;
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, quantity: (Number(p.quantity) || 0) + qty } : p
      ),
    }));
    get()._save();
  },

  // Получить товары с низким остатком
  getLowStockProducts: () => {
    const { products } = get();
    return products.filter((p) => p.quantity <= (p.min_quantity || 5));
  },

  // Получить топ продаваемые (закреплённые + по частоте)
  getQuickSellProducts: () => {
    const { products } = get();
    const pinned = products.filter((p) => p.is_pinned);
    const rest = products
      .filter((p) => !p.is_pinned && p.quantity > 0)
      .sort((a, b) => (b.sales_count || 0) - (a.sales_count || 0))
      .slice(0, 12 - pinned.length);
    return [...pinned, ...rest];
  },

  // Поиск
  searchProducts: (query) => {
    const { products } = get();
    if (!query) return products;
    const lower = query.toLowerCase();
    return products.filter((p) =>
      p.name.toLowerCase().includes(lower) ||
      (p.barcode && p.barcode.includes(query))
    );
  },

  // Добавить категорию
  addCategory: (category) => {
    set((state) => ({
      categories: [...state.categories, category],
    }));
    get()._save();
  },

  // Обновить категорию
  updateCategory: (id, updates) => {
    set((state) => ({
      categories: state.categories.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
    get()._save();
  },

  // Удалить категорию (переназначает товары в "Без категории")
  removeCategory: (id) => {
    set((state) => ({
      categories: state.categories.filter((c) => c.id !== id),
      products: state.products.map((p) =>
        p.categoryId === id ? { ...p, categoryId: null, category: null } : p
      ),
    }));
    get()._save();
  },

  // Установить данные (для загрузки)
  setProducts: (products) => set({ products }),
  setCategories: (categories) => set({ categories }),
  setLoading: (isLoading) => set({ isLoading }),
}));

export default useProductStore;
