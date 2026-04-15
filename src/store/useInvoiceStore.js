import { create } from 'zustand';
import { saveStore, loadStore } from './persistence';

const STORE_KEY = 'invoices';

/**
 * Стор накладных с автосохранением на телефоне
 *
 * invoice shape:
 * {
 *   id: string,
 *   type: 'incoming' | 'outgoing',
 *   supplier: string,
 *   date: string (ISO),
 *   items: [{
 *     product_id: string,
 *     product_name: string,
 *     quantity: number,
 *     price: number,
 *     total: number,
 *   }],
 *   total_amount: number,
 *   payment_status: 'unpaid' | 'partial' | 'paid',
 *   amount_paid: number,
 *   photo_uri: string | null,
 *   note: string,
 *   created_at: string,
 * }
 *
 * supplier shape:
 * {
 *   id: string,
 *   name: string,
 *   phone: string,
 *   note: string,
 *   created_at: string,
 * }
 */
const useInvoiceStore = create((set, get) => ({
  invoices: [],
  suppliers: [],
  isLoading: true,

  // Загрузить из памяти телефона при старте
  hydrate: async () => {
    const data = await loadStore(STORE_KEY);
    if (data) {
      set({
        invoices: data.invoices || [],
        suppliers: data.suppliers || [],
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
  },

  // Сохранить текущее состояние
  _save: () => {
    const { invoices, suppliers } = get();
    saveStore(STORE_KEY, { invoices, suppliers });
  },

  // ---------- Накладные ----------

  // Добавить накладную
  addInvoice: (invoice) => {
    set((state) => ({ invoices: [invoice, ...state.invoices] }));
    get()._save();
  },

  // Удалить накладную
  removeInvoice: (id) => {
    set((state) => ({
      invoices: state.invoices.filter((inv) => inv.id !== id),
    }));
    get()._save();
  },

  // Получить накладную по ID
  getInvoiceById: (id) => {
    const { invoices } = get();
    return invoices.find((inv) => inv.id === id) || null;
  },

  // Обновить статус оплаты накладной
  updatePaymentStatus: (invoiceId, status, amountPaid) => {
    set((state) => ({
      invoices: state.invoices.map((inv) =>
        inv.id === invoiceId
          ? { ...inv, payment_status: status, amount_paid: amountPaid }
          : inv
      ),
    }));
    get()._save();
  },

  // ---------- Поставщики ----------

  // Добавить поставщика
  addSupplier: (supplier) => {
    set((state) => ({ suppliers: [supplier, ...state.suppliers] }));
    get()._save();
  },

  // Обновить поставщика
  updateSupplier: (id, updates) => {
    set((state) => ({
      suppliers: state.suppliers.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
    get()._save();
  },

  // Удалить поставщика
  removeSupplier: (id) => {
    set((state) => ({
      suppliers: state.suppliers.filter((s) => s.id !== id),
    }));
    get()._save();
  },
}));

export default useInvoiceStore;
