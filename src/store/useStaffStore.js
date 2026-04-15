import { create } from 'zustand';
import { saveStore, loadStore } from './persistence';

const STORE_KEY = 'staff';

/**
 * Стор сотрудников с автосохранением
 *
 * Staff member shape:
 * {
 *   id: string,
 *   name: string,
 *   phone: string,
 *   pin: string (4 digits),
 *   role: 'owner' | 'seller',
 *   is_active: boolean,
 *   created_at: string
 * }
 */
const useStaffStore = create((set, get) => ({
  staff: [],

  // Загрузить из AsyncStorage при старте
  hydrate: async () => {
    const data = await loadStore(STORE_KEY);
    if (data) {
      set({ staff: data.staff || [] });
    }
  },

  // Сохранить текущее состояние
  _save: () => {
    const { staff } = get();
    saveStore(STORE_KEY, { staff });
  },

  // Добавить сотрудника
  addStaff: (member) => {
    set((state) => ({ staff: [member, ...state.staff] }));
    get()._save();
  },

  // Обновить сотрудника
  updateStaff: (id, updates) => {
    set((state) => ({
      staff: state.staff.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
    get()._save();
  },

  // Удалить сотрудника
  removeStaff: (id) => {
    set((state) => ({
      staff: state.staff.filter((s) => s.id !== id),
    }));
    get()._save();
  },

  // Найти по id
  getStaffById: (id) => {
    return get().staff.find((s) => s.id === id) || null;
  },
}));

export default useStaffStore;
