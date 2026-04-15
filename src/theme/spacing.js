/**
 * Daftar — Spacing & Layout constants
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const sizes = {
  // Кнопки
  buttonHeight: 52,
  buttonHeightSmall: 40,
  quickSellButton: 72,

  // Поля ввода
  inputHeight: 48,

  // Иконки
  iconSmall: 16,
  iconMedium: 20,
  iconLarge: 24,
  iconXL: 32,

  // Навигация
  tabBarHeight: 64,
  headerHeight: 56,

  // Карточки
  productCardHeight: 88,
};

export const shadows = {
  small: {
    shadowColor: '#3A4A2F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  medium: {
    shadowColor: '#3A4A2F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 5,
  },
  large: {
    shadowColor: '#1A2A14',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 24,
    elevation: 10,
  },
  // Тёплое свечение для лого и акцентных элементов
  glow: {
    shadowColor: '#A9B388',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  // Лёгкая тень для карточек на светлом фоне
  card: {
    shadowColor: '#3A4A2F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
};
