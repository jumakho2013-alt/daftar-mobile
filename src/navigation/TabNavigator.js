import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import ProductsScreen from '../screens/products/ProductsScreen';
import SaleScreen from '../screens/sales/SaleScreen';
import ReportsScreen from '../screens/reports/ReportsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import CustomTabBar from '../components/CustomTabBar';
import useAuthStore from '../store/useAuthStore';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const { t } = useTranslation();
  const isStaff = useAuthStore((s) => s.user?.role === 'seller');

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: t('nav_home', 'Главная') }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{ tabBarLabel: t('nav_products', 'Товары') }}
      />
      <Tab.Screen
        name="Sell"
        component={SaleScreen}
        options={{ tabBarLabel: t('nav_sell', 'Продать') }}
      />
      {!isStaff && (
        <Tab.Screen
          name="Reports"
          component={ReportsScreen}
          options={{ tabBarLabel: t('nav_reports', 'Отчёты') }}
        />
      )}
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: t('nav_more', 'Ещё') }}
      />
    </Tab.Navigator>
  );
}
