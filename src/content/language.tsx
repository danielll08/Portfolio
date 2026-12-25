import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { LocalizedText } from './types';
import { uiCopy, type UiCopy } from './ui-copy';
import { redesignCopy } from './redesign-copy';

export const languages = ['vi', 'en'] as const;
export type Language = (typeof languages)[number];

const storageKey = 'portfolio-language';

function isLanguage(value: unknown): value is Language {
  return value === 'vi' || value === 'en';
}

function readStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  try {
    const stored = window.localStorage.getItem(storageKey);
    return isLanguage(stored) ? stored : 'vi';
  } catch {
    return 'vi';
  }
}

export function formatCopy(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

function setMetaContent(selector: string, content: string) {
  document.head.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
}

interface LanguageContextValue {
  language: Language;
  copy: UiCopy;
  setLanguage(language: Language): void;
  localize(text: LocalizedText): string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const copy = uiCopy[language];
  const meta = redesignCopy[language].meta;

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = meta.title;
    setMetaContent('meta[name="description"]', meta.description);
    setMetaContent('meta[property="og:locale"]', meta.locale);
    setMetaContent('meta[property="og:title"]', meta.title);
    setMetaContent('meta[property="og:description"]', meta.description);
    setMetaContent('meta[property="og:image:alt"]', meta.imageAlt);
    setMetaContent('meta[name="twitter:title"]', meta.title);
    setMetaContent('meta[name="twitter:description"]', meta.description);
    setMetaContent('meta[name="twitter:image:alt"]', meta.imageAlt);
    try {
      window.localStorage.setItem(storageKey, language);
    } catch {
    }
  }, [language, meta]);

  useEffect(() => {
    function syncFromStorage(event: StorageEvent) {
      if (event.key === storageKey && isLanguage(event.newValue)) {
        setLanguageState(event.newValue);
      }
    }
    window.addEventListener('storage', syncFromStorage);
    return () => window.removeEventListener('storage', syncFromStorage);
  }, []);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    copy,
    setLanguage,
    localize: (text) => text[language],
  }), [copy, language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
