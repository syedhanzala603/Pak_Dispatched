import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UI_STRINGS } from '../i18n/uiStrings.js';

const STORAGE_KEY = 'pak_dispatched_lang';

const LanguageContext = createContext(null);

function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ur' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return 'en';
}

function getNestedValue(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  useEffect(() => {
    const isUrdu = language === 'ur';
    document.documentElement.lang = isUrdu ? 'ur' : 'en';
    document.documentElement.dir = isUrdu ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write restrictions
    }
  }, [language]);

  const setLanguage = useCallback((nextLang) => {
    setLanguageState(nextLang === 'ur' ? 'ur' : 'en');
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'ur' ? 'en' : 'ur'));
  }, []);

  const pick = useCallback(
    (enText, urText) => (language === 'ur' ? urText : enText),
    [language]
  );

  const t = useCallback(
    (key, vars) => {
      const langPack = UI_STRINGS[language] || UI_STRINGS.en;
      let text = getNestedValue(langPack, key);
      if (text === undefined) {
        text = getNestedValue(UI_STRINGS.en, key);
      }
      if (typeof text !== 'string') return key;
      if (!vars) return text;
      return text.replace(/\{\{(\w+)\}\}/g, (_, token) =>
        vars[token] !== undefined && vars[token] !== null ? String(vars[token]) : ''
      );
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      isUrdu: language === 'ur',
      dir: language === 'ur' ? 'rtl' : 'ltr',
      setLanguage,
      toggleLanguage,
      pick,
      t,
    }),
    [language, setLanguage, toggleLanguage, pick, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}
