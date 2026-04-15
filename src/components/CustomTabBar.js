import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Home, Package, ShoppingCart, BarChart3, MoreHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, shadows } from '../theme';

const TAB_BAR_HEIGHT = 64;
const FAB_SIZE = 64;
const FAB_RISE = 20; // how many px the FAB pops above the bar

const TAB_ICONS = {
  Dashboard: Home,
  Products: Package,
  Sell: ShoppingCart,
  Reports: BarChart3,
  Settings: MoreHorizontal,
};

export default function CustomTabBar({ state, descriptors, navigation }) {
  const { t } = useTranslation();

  return (
    // Outer wrapper provides room for the FAB to overflow upward
    <View style={styles.wrapper}>
      {/* The actual bar */}
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const isCenter = route.name === 'Sell';

          // Center placeholder — the FAB occupies this space visually
          if (isCenter) {
            return <View key={route.key} style={styles.centerPlaceholder} />;
          }

          const IconComponent = TAB_ICONS[route.name];
          const label = options.tabBarLabel ?? route.name;
          const iconColor = isFocused ? colors.tabActive : colors.tabInactive;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.7}
            >
              {IconComponent && (
                <IconComponent size={22} color={iconColor} />
              )}
              <Text style={[styles.label, { color: iconColor }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Floating Action Button — positioned absolutely over the center */}
      <View style={styles.fabContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            // Переключаем на таб Sell (внутри TabNavigator, бар остаётся)
            navigation.navigate('Sell');
          }}
          activeOpacity={0.85}
        >
          <ShoppingCart size={28} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.fabLabel}>{t('nav_sell', 'Продать')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Wrapper must be tall enough to accommodate the FAB overflow
  wrapper: {
    position: 'relative',
    width: '100%',
    height: TAB_BAR_HEIGHT + FAB_RISE,
    backgroundColor: 'transparent',
  },

  // The visible bar sits at the bottom of the wrapper
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    backgroundColor: colors.tabBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderOnDark,
    paddingBottom: Platform.OS === 'ios' ? 0 : 4,
    paddingTop: 8,
    alignItems: 'center',
  },

  // Regular tab takes equal flex
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },

  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 2,
  },

  // Empty space in the bar where the FAB sits
  centerPlaceholder: {
    flex: 1,
  },

  // Container centered horizontally over the bar
  fabContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: TAB_BAR_HEIGHT + FAB_RISE,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 0,
  },

  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    // Elevation / shadow for depth
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
    // Border to separate from bar background
    borderWidth: 3,
    borderColor: colors.tabBackground,
  },

  fabLabel: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: colors.tabActive,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
