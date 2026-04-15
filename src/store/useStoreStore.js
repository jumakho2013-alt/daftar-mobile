import { create } from 'zustand';
import { saveStore, loadStore } from './persistence';

const STORE_KEY = 'stores';

/**
 * Стор торговых точек с автосохранением
 *
 * Store shape:
 * {
 *   id: string,
 *   name: string,
 *   type: 'grocery' | 'household' | 'clothing' | 'other',
 *   address: string,
 *   created_at: string
 * }
 */
const useStoreStore = create((set, get) => ({
  stores: [],
  activeStoreId: null,

  // Загрузить из AsyncStorage при старте
  hydrate: async () => {
    const data = await loadStore(STORE_KEY);
    if (data) {
      set({
        stores: data.stores || [],
        activeStoreId: data.activeStoreId || null,
      });
    }
  },

  // Сохранить текущее состояние
  _save: () => {
    const { stores, activeStoreId } = get();
    saveStore(STORE_KEY, { stores, activeStoreId });
  },

  // Добавить точку
  addStore: (store) => {
    set((state) => ({
      stores: [store, ...state.stores],
      // Если это первая точка — сразу делаем её активной
      activeStoreId: state.stores.length === 0 ? store.id : state.activeStoreId,
    }));
    get()._save();
  },

  // Обновить точку
  updateStore: (id, updates) => {
    set((state) => ({
      stores: state.stores.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
    get()._save();
  },

  // Удалить точку
  removeStore: (id) => {
    set((state) => {
      const newStores = state.stores.filter((s) => s.id !== id);
      const newActiveId =
        state.activeStoreId === id
          ? (newStores[0]?.id || null)
          : state.activeStoreId;
      return { stores: newStores, activeStoreId: newActiveId };
    });
    get()._save();
  },

  // Переключить активную точку
  setActiveStore: (id) => {
    set({ activeStoreId: id });
    get()._save();
  },

  // Получить активную точку
  getActiveStore: () => {
    const { stores, activeStoreId } = get();
    return stores.find((s) => s.id === activeStoreId) || stores[0] || null;
  },
}));

export default useStoreStore;
