import { createContext, useContext } from 'react';
import type { Category, Mood } from '@/data/places';
import type { Lang } from './i18n';

export type LangContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  categoryLabel: (category: Category) => string;
  moodLabel: (mood: Mood) => string;
};

export const LangContext = createContext<LangContextValue | null>(null);

export function useLang(): LangContextValue {
  const context = useContext(LangContext);
  if (!context) throw new Error('useLang must be used within the app (LangContext.Provider)');
  return context;
}
