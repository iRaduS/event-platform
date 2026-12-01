import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { useLocale } from '@/features/i18n/locale-store';
import { ThemeProvider } from '@/features/theme/theme-provider';
import { AppHeader } from './app-header';
import { useRouteHandle } from './route-handle';

/** Every screen: the theme from the route (or its data), the header with the Brățara, the page. */
export function RootLayout() {
  const handle = useRouteHandle();
  const locale = useLocale();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <ThemeProvider source={handle?.theme ?? 'platform'}>
      <div className="flex min-h-dvh flex-col bg-bg text-fg">
        <AppHeader brataraMode={handle?.bratara ?? 'full'} />
        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
    </ThemeProvider>
  );
}
