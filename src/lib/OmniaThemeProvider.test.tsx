import type { ReactElement } from 'react';
import { act, lazy, StrictMode, Suspense, useEffect } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToReadableStream, renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { fn } from 'storybook/test';
import { Spinner } from '../components/atoms/Spinner';
import { ThemeSwitcher } from '../components/atoms/ThemeSwitcher';
import { getLocale, t } from './i18n';
import {
  getThemeInitScript,
  OmniaThemeProvider,
  useTheme,
  type Skin,
  type Theme,
  type ThemeContextValue,
} from './OmniaThemeProvider';

let container: HTMLDivElement;
let root: Root;
let api: ThemeContextValue;

function Capture(): null {
  const value = useTheme();
  useEffect(() => {
    api = value;
  });
  return null;
}

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-skin');
  document.documentElement.removeAttribute('lang');
});

async function mount(ui: ReactElement) {
  await act(async () => {
    root.render(ui);
  });
}

describe('OmniaThemeProvider — uncontrolled', () => {
  test('setTheme flips data-theme and persists it', async () => {
    await mount(
      <OmniaThemeProvider>
        <Capture />
      </OmniaThemeProvider>,
    );
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    await act(async () => api.setTheme('dark'));
    expect(api.theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem('omnia-theme') ?? '{}').theme).toBe('dark');
  });

  test('toggleTheme alternates light and dark', async () => {
    await mount(
      <OmniaThemeProvider defaultTheme="light">
        <Capture />
      </OmniaThemeProvider>,
    );
    await act(async () => api.toggleTheme());
    expect(api.theme).toBe('dark');
    await act(async () => api.toggleTheme());
    expect(api.theme).toBe('light');
  });

  test('reads the persisted choice on init', async () => {
    localStorage.setItem('omnia-theme', JSON.stringify({ theme: 'dark', skin: 'pixel' }));
    await mount(
      <OmniaThemeProvider>
        <Capture />
      </OmniaThemeProvider>,
    );
    expect(api.theme).toBe('dark');
    expect(api.skin).toBe('pixel');
  });

  test('keeps the persisted choice under StrictMode', async () => {
    localStorage.setItem('omnia-theme', JSON.stringify({ theme: 'dark' }));
    await mount(
      <StrictMode>
        <OmniaThemeProvider>
          <Capture />
        </OmniaThemeProvider>
      </StrictMode>,
    );
    expect(api.theme).toBe('dark');
    expect(JSON.parse(localStorage.getItem('omnia-theme') ?? '{}').theme).toBe('dark');
  });
});

describe('OmniaThemeProvider — controlled', () => {
  test('props win, the setter fires the callback and nothing persists', async () => {
    const onThemeChange = fn();
    await mount(
      <OmniaThemeProvider
        theme="light"
        skin="default"
        locale="en"
        onThemeChange={onThemeChange}
      >
        <Capture />
      </OmniaThemeProvider>,
    );
    await act(async () => api.setTheme('dark'));
    expect(onThemeChange).toHaveBeenCalledWith('dark');
    expect(api.theme).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('omnia-theme')).toBeNull();
  });
});

describe('OmniaThemeProvider — locale', () => {
  test('setLocale is reactive and syncs the i18n module for t()', async () => {
    await mount(
      <OmniaThemeProvider defaultLocale="en">
        <Capture />
      </OmniaThemeProvider>,
    );
    expect(api.locale).toBe('en');
    expect(t('button.loading')).toBe('Loading');

    await act(async () => api.setLocale('fr'));
    expect(api.locale).toBe('fr');
    expect(getLocale()).toBe('fr');
    expect(t('button.loading')).toBe('Chargement');
  });

  test('sets the document lang to "fr" for the French locale', async () => {
    await mount(<OmniaThemeProvider locale="fr" />);
    expect(document.documentElement.lang).toBe('fr');
  });

  test('sets the document lang to "en" for the English locale', async () => {
    await mount(<OmniaThemeProvider locale="en" />);
    expect(document.documentElement.lang).toBe('en');
  });

  test('switching locale updates the document lang', async () => {
    await mount(
      <OmniaThemeProvider defaultLocale="en">
        <Capture />
      </OmniaThemeProvider>,
    );
    expect(document.documentElement.lang).toBe('en');

    await act(async () => api.setLocale('fr'));
    expect(document.documentElement.lang).toBe('fr');
  });
});

describe('OmniaThemeProvider — server rendering', () => {
  async function hydrateWithStored(stored: Partial<ThemeContextValue>) {
    const ui = (
      <OmniaThemeProvider>
        <ThemeSwitcher />
        <Spinner />
      </OmniaThemeProvider>
    );
    act(() => root.unmount());
    container.innerHTML = renderToString(ui);
    localStorage.setItem('omnia-theme', JSON.stringify(stored));
    const onRecoverableError = fn();
    await act(async () => {
      root = hydrateRoot(container, ui, { onRecoverableError });
    });
    return onRecoverableError;
  }

  test('hydrates a stored theme into the ThemeSwitcher state', async () => {
    const onRecoverableError = await hydrateWithStored({ theme: 'dark' });
    expect(onRecoverableError).not.toHaveBeenCalled();
    const [light, dark] = container.querySelectorAll('[data-part="option"]');
    expect(light.getAttribute('aria-pressed')).toBe('false');
    expect(dark.getAttribute('aria-pressed')).toBe('true');
  });

  test('hydrates a stored locale without a hydration error', async () => {
    const onRecoverableError = await hydrateWithStored({ locale: 'fr' });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Chargement');
  });

  test('concurrent renders keep their own locale across a suspension', async () => {
    let resolve = () => {};
    const ready = new Promise<void>((done) => {
      resolve = done;
    });
    const Late = lazy(() => ready.then(() => ({ default: Spinner })));

    const french = await renderToReadableStream(
      <OmniaThemeProvider locale="fr">
        <Suspense>
          <Late />
        </Suspense>
      </OmniaThemeProvider>,
    );
    const english = await renderToReadableStream(
      <OmniaThemeProvider locale="en">
        <Spinner />
      </OmniaThemeProvider>,
    );
    resolve();

    const [frHtml, enHtml] = await Promise.all([
      new Response(french).text(),
      new Response(english).text(),
    ]);
    expect(frHtml).toContain('Chargement');
    expect(frHtml).not.toContain('Loading');
    expect(enHtml).toContain('Loading');
  });
});

describe('getThemeInitScript', () => {
  test('returns the documented script by default', () => {
    expect(getThemeInitScript()).toBe(
      `(function(){try{var s=JSON.parse(localStorage.getItem("omnia-theme")||'{}'),r=document.documentElement;r.setAttribute('data-theme',s.theme||"light");r.setAttribute('data-skin',s.skin||"default");}catch(e){}})();`,
    );
  });

  test('a fallback value cannot close the inline script and is applied as is', () => {
    const theme = '</script><script>alert(1)</script>';
    const skin = '<!--<script>';
    const script = getThemeInitScript({ theme: theme as Theme, skin: skin as Skin });
    expect(script).not.toContain('<');

    const element = document.createElement('script');
    element.textContent = script;
    document.head.append(element);
    element.remove();
    expect(document.documentElement.getAttribute('data-theme')).toBe(theme);
    expect(document.documentElement.getAttribute('data-skin')).toBe(skin);
  });
});
