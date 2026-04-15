import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

/**
 * API клиент для Daftar backend
 * Автоматически добавляет JWT токен к запросам
 */

// Продакшен сервер на Render (бесплатный, засыпает через 15 мин)
// Первый запрос после сна может занять ~30 сек
const BASE_URL = 'https://daftar-api.onrender.com/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Перехватчик: добавляем токен к каждому запросу
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Перехватчик: если 401 — разлогиниваем
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Токен истёк — выходим
      await useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ====================

export const authAPI = {
  sendCode: (phone) =>
    api.post('/auth/send-code', { phone }),

  verifyCode: (phone, code) =>
    api.post('/auth/verify-code', { phone, code }),

  refresh: (refreshToken) =>
    api.post('/auth/refresh', { refresh_token: refreshToken }),

  staffLogin: (ownerPhone, pin) =>
    api.post('/auth/staff-login', { owner_phone: ownerPhone, pin }),
};

// ==================== STORES ====================

export const storeAPI = {
  list: () =>
    api.get('/stores'),

  create: (data) =>
    api.post('/stores', data),

  update: (id, data) =>
    api.put(`/stores/${id}`, data),
};

// ==================== PRODUCTS ====================

export const productAPI = {
  list: (storeId, params = {}) =>
    api.get(`/stores/${storeId}/products`, { params }),

  create: (storeId, data) =>
    api.post(`/stores/${storeId}/products`, data),

  update: (id, data) =>
    api.put(`/products/${id}`, data),

  delete: (id) =>
    api.delete(`/products/${id}`),

  addStock: (id, data) =>
    api.post(`/products/${id}/stock`, data),

  lowStock: (storeId) =>
    api.get(`/stores/${storeId}/products/low-stock`),
};

// ==================== CATEGORIES ====================

export const categoryAPI = {
  list: (storeId) =>
    api.get(`/stores/${storeId}/categories`),

  create: (storeId, data) =>
    api.post(`/stores/${storeId}/categories`, data),

  update: (id, data) =>
    api.put(`/categories/${id}`, data),

  delete: (id) =>
    api.delete(`/categories/${id}`),
};

// ==================== SALES ====================

export const saleAPI = {
  create: (storeId, items) =>
    api.post(`/stores/${storeId}/sales`, { items }),

  list: (storeId, params = {}) =>
    api.get(`/stores/${storeId}/sales`, { params }),

  get: (id) =>
    api.get(`/sales/${id}`),
};

// ==================== REPORTS ====================

export const reportAPI = {
  summary: (storeId, params = {}) =>
    api.get(`/stores/${storeId}/reports/summary`, { params }),

  topProducts: (storeId, params = {}) =>
    api.get(`/stores/${storeId}/reports/top-products`, { params }),

  deadStock: (storeId) =>
    api.get(`/stores/${storeId}/reports/dead-stock`),
};

// ==================== INVENTORY ====================

export const inventoryAPI = {
  start: (storeId) =>
    api.post(`/stores/${storeId}/inventory-check`),

  update: (id, items) =>
    api.put(`/inventory-checks/${id}`, { items }),

  apply: (id) =>
    api.post(`/inventory-checks/${id}/apply`),
};

export default api;
