import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveStore, loadStore, clearAllStores } from './persistence';

/**
 * Стор авторизации с сохранением на телефоне
 */
const useAuthStore = create((set, get) => ({
  // Состояние
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true, // true пока не загрузили данные

  // Загрузить сохранённую сессию при старте
  hydrate: async () => {
    const data = await loadStore('auth');
    if (data && data.user && data.token) {
      set({
        user: data.user,
        token: data.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
  },

  // Вход
  login: async (user, token) => {
    set({ user, token, isAuthenticated: true });
    await saveStore('auth', { user, token });
  },

  // Выход — очищаем данные, но сохраняем онбординг и язык
  logout: async () => {
    // Запоминаем флаги которые не должны сброситься
    const onboardingDone = await AsyncStorage.getItem('daftar_onboarding_complete');
    const onboardingVersion = await AsyncStorage.getItem('daftar_onboarding_version');
    const savedLang = await AsyncStorage.getItem('daftar_language');

    set({ user: null, token: null, isAuthenticated: false });
    await clearAllStores();

    // Восстанавливаем флаги которые не должны сброситься
    if (onboardingDone) await AsyncStorage.setItem('daftar_onboarding_complete', onboardingDone);
    if (onboardingVersion) await AsyncStorage.setItem('daftar_onboarding_version', onboardingVersion);
    if (savedLang) await AsyncStorage.setItem('daftar_language', savedLang);
  },

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setToken: (token) => set({ token }),

  // Returns true when the current session belongs to a staff member (seller)
  isStaff: () => {
    const { user } = get();
    return user?.role === 'seller';
  },
}));

export default useAuthStore;
