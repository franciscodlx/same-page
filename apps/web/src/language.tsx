import { LANGS, TEXTS, type Lang, type Text } from '@same-page/core';
import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react';

const Language = createContext<Text>(TEXTS.en);
export const useText = (): Text => use(Language);

/** Stays in this browser: neither the server nor the coach learns it (ADR 0011). */
const KEY = 'same-page:language';
const known = (tag: string | null | undefined): Lang | undefined =>
  LANGS.find((lang) => lang === tag?.split('-')[0]?.toLowerCase());

const firstLanguage = (): Lang =>
  known(localStorage.getItem(KEY)) ?? navigator.languages.map(known).find((lang) => lang) ?? 'en';

/** The shared screen is always in English. Each phone has its own language. */
export function LanguageOf({
  phone,
  children,
}: {
  phone: boolean;
  children: (picker: ReactNode) => ReactNode;
}) {
  const [chosen, setChosen] = useState(firstLanguage);
  const lang = phone ? chosen : 'en';
  const text = TEXTS[lang];
  // Before painting: `:lang(ko)` chooses the typeface.
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const picker = phone && (
    <select
      aria-label={text.language}
      className="language"
      value={lang}
      onChange={(event) => {
        const next = known(event.target.value) ?? 'en';
        localStorage.setItem(KEY, next);
        setChosen(next);
      }}
    >
      {LANGS.map((id) => (
        <option key={id} value={id} lang={id}>
          {TEXTS[id].name}
        </option>
      ))}
    </select>
  );
  return <Language value={text}>{children(picker)}</Language>;
}
