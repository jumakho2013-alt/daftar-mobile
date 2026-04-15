import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Zustand middleware для автоматического сохранения стора в AsyncStorage
 * Данные сохраняются при каждом изменении и восстанавливаются при старте
 */

const STORAGE_PREFIX = 'daftar_';

/**
 * Сохранить данные стора
 */
export async function saveStore(key, data) {
  try {
    await AsyncStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
  } catch (e) {
    console.warn(`[Daftar] Ошибка сохранения ${key}:`, e);
  }
}

/**
 * Загрузить данные стора
 */
export async function loadStore(key) {
  try {
    const data = await AsyncStorage.getItem(STORAGE_PREFIX + key);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.warn(`[Daftar] Ошибка загрузки ${key}:`, e);
    return null;
  }
}

/**
 * Удалить данные стора (при logout)
 */
export async function clearStore(key) {
  try {
    await AsyncStorage.removeItem(STORAGE_PREFIX + key);
  } catch (e) {
    console.warn(`[Daftar] Ошибка удаления ${key}:`, e);
  }
}

/**
 * Удалить ВСЕ данные приложения
 */
export async function clearAllStores() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const daftarKeys = keys.filter((k) => k.startsWith(STORAGE_PREFIX));
    await AsyncStorage.multiRemove(daftarKeys);
  } catch (e) {
    console.warn('[Daftar] Ошибка очистки:', e);
  }
}
