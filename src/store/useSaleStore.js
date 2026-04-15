import { create } from 'zustand';
import { saveStore, loadStore } from './persistence';
import { syncToServer } from '../services/sync';

const STORE_KEY = 'sales';

/**
 * Стор продаж с автосохранением
 */
const useSaleStore = create((set, get) => ({
  // Текущий чек
  cart: [],
  cartTotal: 0,
  cartProfit: 0,

  // История продаж
  sales: [],
  todaySales: 0,
  todayProfit: 0,
  todayCount: 0,

  // Загрузить из памяти телефона при старте
  hydrate: async () => {
    const data = await loadStore(STORE_KEY);
    if (data && data.sales) {
      // Пересчитать статистику за сегодня
      const today = new Date().toISOString().slice(0, 10);
      const todaysSales = data.sales.filter(
        (s) => s.created_at && s.created_at.slice(0, 10) === today
      );
      set({
        sales: data.sales,
        todaySales: todaysSales.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0),
        todayProfit: todaysSales.reduce((sum, s) => sum + (Number(s.total_profit) || 0), 0),
        todayCount: todaysSales.length,
      });
    }
  },

  // Сохранить историю продаж
  _save: () => {
    const { sales } = get();
    saveStore(STORE_KEY, { sales });
  },

  // Добавить товар в чек
  addToCart: (product) => set((state) => {
    const existing = state.cart.find((item) => item.product.id === product.id);
    let newCart;
    if (existing) {
      newCart = state.cart.map((item) =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      newCart = [...state.cart, {
        product,
        quantity: 1,
        selling_price: Number(product.selling_price) || 0,
        purchase_price: Number(product.purchase_price) || 0,
      }];
    }
    return { cart: newCart, ...calculateCartTotals(newCart) };
  }),

  // Убрать 1 штуку из чека
  removeFromCart: (productId) => set((state) => {
    const newCart = state.cart
      .map((item) =>
        item.product.id === productId
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
      .filter((item) => item.quantity > 0);
    return { cart: newCart, ...calculateCartTotals(newCart) };
  }),

  // Установить количество
  setCartItemQuantity: (productId, quantity) => set((state) => {
    const newCart = quantity > 0
      ? state.cart.map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        )
      : state.cart.filter((item) => item.product.id !== productId);
    return { cart: newCart, ...calculateCartTotals(newCart) };
  }),

  // Очистить чек
  clearCart: () => set({ cart: [], cartTotal: 0, cartProfit: 0 }),

  // Завершить продажу
  completeSale: () => {
    const { cart, cartTotal, cartProfit } = get();
    if (cart.length === 0) return null;

    const sale = {
      id: Date.now().toString(),
      items: cart.map((item) => {
        const sp = Number(item.selling_price) || 0;
        const pp = Number(item.purchase_price) || 0;
        return {
          product_id: item.product.id,
          product_name: item.product.name,
          quantity: item.quantity,
          selling_price: sp,
          purchase_price: pp,
          profit: (sp - pp) * item.quantity,
        };
      }),
      total_amount: cartTotal,
      total_profit: cartProfit,
      items_count: cart.reduce((sum, item) => sum + item.quantity, 0),
      created_at: new Date().toISOString(),
    };

    set((state) => ({
      sales: [sale, ...state.sales],
      cart: [],
      cartTotal: 0,
      cartProfit: 0,
      todaySales: state.todaySales + cartTotal,
      todayProfit: state.todayProfit + cartProfit,
      todayCount: state.todayCount + 1,
    }));

    // Сохранить после продажи
    get()._save();

    // Синхронизировать с сервером (фоново, не блокирует UI)
    syncToServer().catch(() => {});

    return sale;
  },

  // Установить данные
  setTodayStats: (stats) => set(stats),
  setSales: (sales) => set({ sales }),
}));

function calculateCartTotals(cart) {
  const cartTotal = cart.reduce(
    (sum, item) => sum + (Number(item.selling_price) || 0) * item.quantity, 0
  );
  const cartProfit = cart.reduce(
    (sum, item) => sum + ((Number(item.selling_price) || 0) - (Number(item.purchase_price) || 0)) * item.quantity, 0
  );
  return { cartTotal, cartProfit };
}

export default useSaleStore;
