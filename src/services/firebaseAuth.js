/**
 * Firebase Phone Authentication
 *
 * ВАЖНО: Firebase Phone Auth работает ТОЛЬКО в development build или production APK.
 * В Expo Go — фолбэк на наш backend с кодом 1234.
 *
 * Поток:
 * 1. signInWithPhone(phoneNumber) → отправляет SMS → возвращает confirmation
 * 2. confirmCode(confirmation, code) → проверяет код → возвращает Firebase user
 * 3. Наш backend получает Firebase ID token → выдаёт JWT
 */

let auth = null;
let firebaseAvailable = false;

// Ленивый импорт — не крашит в Expo Go
try {
  const firebaseAuth = require('@react-native-firebase/auth');
  auth = firebaseAuth.default;
  firebaseAvailable = true;
} catch {
  firebaseAvailable = false;
}

/**
 * Проверить доступен ли Firebase
 */
export function isFirebaseAvailable() {
  return firebaseAvailable && auth !== null;
}

/**
 * Отправить SMS с кодом
 * @param {string} phoneNumber — формат: +992XXXXXXXXX
 * @returns {object|null} confirmation object (или null если Firebase недоступен)
 */
export async function signInWithPhone(phoneNumber) {
  if (!isFirebaseAvailable()) {
    console.log('[FirebaseAuth] Firebase недоступен, используем фолбэк');
    return null;
  }

  try {
    const confirmation = await auth().signInWithPhoneNumber(phoneNumber);
    return confirmation;
  } catch (error) {
    console.warn('[FirebaseAuth] Ошибка отправки SMS:', error.message);
    throw error;
  }
}

/**
 * Подтвердить SMS код
 * @param {object} confirmation — объект от signInWithPhone
 * @param {string} code — 6-значный код из SMS
 * @returns {object} Firebase user credential
 */
export async function confirmCode(confirmation, code) {
  if (!confirmation) {
    throw new Error('No confirmation object');
  }

  try {
    const userCredential = await confirmation.confirm(code);
    return userCredential;
  } catch (error) {
    console.warn('[FirebaseAuth] Неверный код:', error.message);
    throw error;
  }
}

/**
 * Получить ID token текущего пользователя Firebase
 * Этот token отправляем на наш backend для получения JWT
 */
export async function getFirebaseIdToken() {
  if (!isFirebaseAvailable()) return null;

  try {
    const currentUser = auth().currentUser;
    if (!currentUser) return null;
    return await currentUser.getIdToken();
  } catch {
    return null;
  }
}

/**
 * Выйти из Firebase
 */
export async function signOut() {
  if (!isFirebaseAvailable()) return;

  try {
    await auth().signOut();
  } catch {
    // Не критично
  }
}
