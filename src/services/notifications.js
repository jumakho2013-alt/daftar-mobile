/**
 * Заглушка для уведомлений.
 *
 * expo-notifications не работает в Expo Go (SDK 53+).
 * Реальные уведомления добавим при сборке production build.
 * Пока все функции — пустышки, чтобы не крашить приложение.
 */

export async function registerForPushNotifications() {
  // Заглушка — не делаем ничего в Expo Go
  return null;
}

export async function scheduleLowStockNotification() {
  // Заглушка
}

export async function scheduleDailySummary() {
  // Заглушка
}

export async function cancelAllNotifications() {
  // Заглушка
}
