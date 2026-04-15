import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import tj from './tj';
import ru from './ru';

i18n.use(initReactI18next).init({
  resources: {
    tj: { translation: tj },
    ru: { translation: ru },
  },
  lng: 'ru',              // Русский по умолчанию (меняется после загрузки)
  fallbackLng: 'ru',
  interpolation: {
    escapeValue: false,
  },
});

// Загружаем сохранённый язык из AsyncStorage
AsyncStorage.getItem('daftar_language').then((savedLang) => {
  if (savedLang && (savedLang === 'tj' || savedLang === 'ru')) {
    i18n.changeLanguage(savedLang);
  }
});

export default i18n;
