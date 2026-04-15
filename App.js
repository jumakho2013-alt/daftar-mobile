import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from './src/navigation/AppNavigator';
import useAuthStore from './src/store/useAuthStore';
import useProductStore from './src/store/useProductStore';
import useSaleStore from './src/store/useSaleStore';
import useStaffStore from './src/store/useStaffStore';
import useStoreStore from './src/store/useStoreStore';
import useInvoiceStore from './src/store/useInvoiceStore';
import { colors } from './src/theme';
import './src/i18n';
import {
  registerForPushNotifications,
  scheduleDailySummary,
} from './src/services/notifications';
import { syncToServer } from './src/services/sync';

/**
 * Загрузка сохранённых данных при старте
 */
function AppLoader({ children }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function loadData() {
      // Загружаем все сторы параллельно
      await Promise.all([
        useAuthStore.getState().hydrate(),
        useProductStore.getState().hydrate(),
        useSaleStore.getState().hydrate(),
        useStaffStore.getState().hydrate(),
        useStoreStore.getState().hydrate(),
        useInvoiceStore.getState().hydrate(),
      ]);

      // Регистрируем уведомления после загрузки данных (не блокируем старт)
      registerForPushNotifications().then((granted) => {
        if (granted) {
          scheduleDailySummary(9);
        }
      });

      // Синхронизируем с сервером если пользователь авторизован (не блокируем старт)
      if (useAuthStore.getState().isAuthenticated) {
        syncToServer().catch(() => {});
      }

      setReady(true);
    }
    loadData();
  }, []);

  if (!ready) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
      </View>
    );
  }

  return children;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AppLoader>
          <AppNavigator />
        </AppLoader>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
