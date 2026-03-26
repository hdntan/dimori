import { useEffect } from 'react';

import { i18n } from '@lingui/core';
import { detect, fromStorage, fromUrl } from '@lingui/detect-locale';
import { I18nProvider } from '@lingui/react';

import { defaultLocale, dynamicActivate } from '@frontend/lib/lingui';

// Languages
export type LanguageType = {
  id: string;
  name: string;
  locale: string;
  editorCode: string;
  progress?: number;
};

export const languages: LanguageType[] = [
  { id: 'en-US', name: 'English', editorCode: 'en', locale: 'en-US' },
];

type Props = {
  children: React.ReactNode;
};

export const LocaleProvider = ({ children }: Props) => {
  useEffect(() => {
    const detectedLocale =
      detect(fromUrl('locale'), fromStorage('locale'), defaultLocale) ?? defaultLocale;

    if (languages.some((lang) => lang.locale === detectedLocale)) {
      void dynamicActivate(detectedLocale);
    } else {
      void dynamicActivate(defaultLocale);
    }
  }, []);

  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
};

export const changeLanguage = async (locale: string) => {
  window.localStorage.setItem('locale', locale);
  window.location.reload();
};
