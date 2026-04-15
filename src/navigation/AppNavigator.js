import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../theme';
import useAuthStore from '../store/useAuthStore';

// Навигаторы
import TabNavigator from './TabNavigator';

// Экраны авторизации
import PhoneScreen from '../screens/auth/PhoneScreen';
import CodeScreen from '../screens/auth/CodeScreen';

// Экраны онбординга
import WelcomeScreen from '../screens/onboarding/WelcomeScreen';
import BusinessSetupScreen from '../screens/onboarding/BusinessSetupScreen';
import AddFirstProductsScreen from '../screens/onboarding/AddFirstProductsScreen';

// Экраны стеков
import AddProductScreen from '../screens/products/AddProductScreen';
import ProductDetailScreen from '../screens/products/ProductDetailScreen';
import StockInScreen from '../screens/products/StockInScreen';
import InventoryScreen from '../screens/inventory/InventoryScreen';

// Сотрудники
import StaffListScreen from '../screens/staff/StaffListScreen';
import StaffFormScreen from '../screens/staff/StaffFormScreen';

// Торговые точки
import StoreListScreen from '../screens/stores/StoreListScreen';
import StoreFormScreen from '../screens/stores/StoreFormScreen';

// Сканер и экспорт
import ExportScreen from '../screens/export/ExportScreen';

// Новые экраны
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';
import CategoriesScreen from '../screens/categories/CategoriesScreen';
import MyStoreScreen from '../screens/settings/MyStoreScreen';
import HelpScreen from '../screens/settings/HelpScreen';

// Накладные
import InvoiceListScreen from '../screens/invoices/InvoiceListScreen';
import CreateInvoiceScreen from '../screens/invoices/CreateInvoiceScreen';
import InvoiceDetailScreen from '../screens/invoices/InvoiceDetailScreen';

// Ленивая обёртка для сканера — expo-camera загружается только при открытии
function LazyBarcodeScannerScreen(props) {
  const [Screen, setScreen] = React.useState(null);

  React.useEffect(() => {
    import('../screens/scanner/BarcodeScannerScreen').then((mod) => {
      setScreen(() => mod.default);
    });
  }, []);

  if (!Screen) {
    const { View, ActivityIndicator } = require('react-native');
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
      </View>
    );
  }

  return <Screen {...props} />;
}

const Stack = createStackNavigator();

const ONBOARDING_KEY = 'daftar_onboarding_complete';

const screenOptions = {
  headerStyle: {
    backgroundColor: colors.background,
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderOnDark,
  },
  headerTintColor: colors.textOnPrimary,
  headerTitleStyle: {
    fontWeight: '600',
    fontSize: 18,
  },
  cardStyle: {
    backgroundColor: colors.background,
  },
};

// Стек онбординга: Welcome → BusinessSetup → AddFirstProducts
function OnboardingStack() {
  return (
    <Stack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="BusinessSetup" component={BusinessSetupScreen} />
      <Stack.Screen name="AddFirstProducts" component={AddFirstProductsScreen} />
    </Stack.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <Stack.Screen name="Phone" component={PhoneScreen} />
      <Stack.Screen name="Code" component={CodeScreen} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Tabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddProduct"
        component={AddProductScreen}
        options={{ title: '' }}
      />
      <Stack.Screen
        name="ProductDetail"
        component={ProductDetailScreen}
        options={{ title: '' }}
      />
      <Stack.Screen
        name="StockIn"
        component={StockInScreen}
        options={{ title: '' }}
      />
      <Stack.Screen
        name="Inventory"
        component={InventoryScreen}
        options={{ title: '' }}
      />
      <Stack.Screen
        name="StaffList"
        component={StaffListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StaffForm"
        component={StaffFormScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StoreList"
        component={StoreListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StoreForm"
        component={StoreFormScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="BarcodeScanner"
        component={LazyBarcodeScannerScreen}
        options={{ headerShown: false, presentation: 'fullScreenModal' }}
      />
      <Stack.Screen
        name="Export"
        component={ExportScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Subscription"
        component={SubscriptionScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="MyStore"
        component={MyStoreScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Help"
        component={HelpScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="InvoiceList"
        component={InvoiceListScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CreateInvoice"
        component={CreateInvoiceScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="InvoiceDetail"
        component={InvoiceDetailScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isAuthLoading = useAuthStore((state) => state.isLoading);

  // null = ещё не проверили, true/false = результат
  const [onboardingComplete, setOnboardingComplete] = useState(null);

  useEffect(() => {
    async function checkOnboarding() {
      try {
        const ONBOARDING_VERSION = 'v2';
        const savedVersion = await AsyncStorage.getItem('daftar_onboarding_version');

        if (savedVersion === ONBOARDING_VERSION) {
          setOnboardingComplete(true);
        } else {
          // Версия не совпадает — сбрасываем ВСЁ: и онбординг, и авторизацию
          // Чтобы пользователь прошёл онбординг заново
          await AsyncStorage.multiRemove([
            'daftar_onboarding_complete',
            'dukon_onboarding_complete',
            'daftar_auth',
          ]);
          // Сбрасываем auth в сторе чтобы isAuthenticated стал false
          useAuthStore.getState().setUser(null);
          useAuthStore.getState().setToken(null);
          setOnboardingComplete(false);
        }
      } catch {
        setOnboardingComplete(false);
      }
    }
    checkOnboarding();
  }, []);

  // Ждём пока и auth, и onboarding-флаг загрузятся
  if (isAuthLoading || onboardingComplete === null) {
    // Возвращаем null — RootNavigator или SplashScreen отобразит загрузку
    return null;
  }

  // Логика показа стеков:
  // 1. Авторизован → главное приложение
  // 2. Не авторизован + онбординг пройден → экраны входа
  // 3. Не авторизован + онбординг НЕ пройден → онбординг
  const renderStack = () => {
    if (isAuthenticated) return <MainStack />;
    if (onboardingComplete) return <AuthStack />;
    return <OnboardingStack />;
  };

  return (
    <NavigationContainer>
      {renderStack()}
    </NavigationContainer>
  );
}
