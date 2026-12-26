import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getLocale, locales, setLocale as setModuleLocale, type Locale } from './i18n';

export const themes = ['light', 'dark'] as const;
export type Theme = (typeof themes)[number];

export const skins = ['default', 'pixel', 'brutalist'] as const;
export type Skin = (typeof skins)[number];

export interface ThemeState {
  theme: Theme;
  skin: Skin;
  locale: Locale;
}

export interface ThemeContextValue extends ThemeState {
  setTheme: (theme: Theme) => void;
  setSkin: (skin: Skin) => void;
  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'omnia-theme';

function readStored(): Partial<ThemeState> {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<ThemeState>) : {};
  } catch {
    return {};
  }
}

function writeStored(state: Partial<ThemeState>): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Best-effort: no storage (SSR, private mode) just means no persistence.
  }
}

function pickStored<T extends string>(
  key: keyof ThemeState,
  allowed: readonly T[],
  fallback: T,
): T {
  const stored = readStored()[key];
  return typeof stored === 'string' && (allowed as readonly string[]).includes(stored)
    ? (stored as T)
    : fallback;
}

function useAxis<T extends string>(
  key: keyof ThemeState,
  allowed: readonly T[],
  controlled: T | undefined,
  fallback: T,
  onChange?: (value: T) => void,
): [T, (value: T) => void] {
  const [internal, setInternal] = useState<T>();
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read storage after hydration so the first render matches the server HTML
    setInternal((current) => current ?? pickStored(key, allowed, fallback));
  }, [key, allowed, fallback]);
  useEffect(() => {
    if (controlled === undefined && internal !== undefined) {
      writeStored({ ...readStored(), [key]: internal });
    }
  }, [key, controlled, internal]);
  const value = controlled ?? internal ?? fallback;
  const set = useCallback(
    (next: T) => {
      if (controlled === undefined) setInternal(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [value, set];
}

export interface OmniaThemeProviderProps {
  theme?: Theme;
  skin?: Skin;
  locale?: Locale;
  defaultTheme?: Theme;
  defaultSkin?: Skin;
  defaultLocale?: Locale;
  onThemeChange?: (theme: Theme) => void;
  onSkinChange?: (skin: Skin) => void;
  onLocaleChange?: (locale: Locale) => void;
  children?: ReactNode;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  skin: 'default',
  // Without a provider, components follow the module locale set by `setLocale`.
  get locale() {
    return getLocale();
  },
  setTheme: () => {},
  setSkin: () => {},
  setLocale: () => {},
  toggleTheme: () => {},
});

/**
 * Omnia's single theming mechanism, now stateful (ADR 0025, supersedes ADR 0017). Sets
 * `data-theme`/`data-skin` and `lang` on the document root — the single source of truth the token layer reads —
 * and exposes `{ theme, skin, locale }` plus setters through `useTheme()`. Controlled when a
 * `theme`/`skin`/`locale` prop is passed (props win, setters fire `onThemeChange`/`onSkinChange`/
 * `onLocaleChange`); otherwise the provider owns the state and persists it to `localStorage`.
 */
export function OmniaThemeProvider({
  theme: themeProp,
  skin: skinProp,
  locale: localeProp,
  defaultTheme = 'light',
  defaultSkin = 'default',
  defaultLocale = 'en',
  onThemeChange,
  onSkinChange,
  onLocaleChange,
  children,
}: OmniaThemeProviderProps): ReactNode {
  const [theme, setTheme] = useAxis(
    'theme',
    themes,
    themeProp,
    defaultTheme,
    onThemeChange,
  );
  const [skin, setSkin] = useAxis('skin', skins, skinProp, defaultSkin, onSkinChange);
  const [locale, setLocale] = useAxis(
    'locale',
    locales,
    localeProp,
    defaultLocale,
    onLocaleChange,
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  // Keep the non-reactive i18n module in step so `t()`/`getLocale()` work for non-React callers.
  if (getLocale() !== locale) setModuleLocale(locale);

  useEffect(() => {
    const { documentElement } = document;
    documentElement.setAttribute('data-theme', theme);
    documentElement.setAttribute('data-skin', skin);
    documentElement.lang = locale;
  }, [theme, skin, locale]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, skin, locale, setTheme, setSkin, setLocale, toggleTheme }),
    [theme, skin, locale, setTheme, setSkin, setLocale, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Read the active theme, skin and locale, plus their setters, from the nearest provider. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

/**
 * Inline `<head>` script that applies the persisted (or fallback) theme/skin to the document root
 * before first paint, avoiding a flash before the provider's effect runs. Inject the returned string
 * via `dangerouslySetInnerHTML` on a `<script>` placed ahead of the app markup. Cannot be called from
 * a Server Component.
 */
export function getThemeInitScript(
  fallback: { theme?: Theme; skin?: Skin } = {},
): string {
  const literal = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c');
  const theme = literal(fallback.theme ?? 'light');
  const skin = literal(fallback.skin ?? 'default');
  return `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||'{}'),r=document.documentElement;r.setAttribute('data-theme',s.theme||${theme});r.setAttribute('data-skin',s.skin||${skin});}catch(e){}})();`;
}
