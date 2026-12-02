import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import { SkipLink } from '@/features/a11y/skip-link';
import { useCartCountSync } from '@/features/cart/cart-store';
import { useHoldBand } from '@/features/checkout/use-hold-band';
import { useLocale } from '@/features/i18n/locale-store';
import { NovaProvider } from '@/features/nova/nova-provider';
import { SpotlightLayer } from '@/features/nova/spotlight-layer';
import { ThemeProvider } from '@/features/theme/theme-provider';
import { AppHeader } from './app-header';
import { useRouteHandle } from './route-handle';

const MAIN_ID = 'main';

/** Every screen: the theme from the route (or its data), the header with the Brățara, the page. */
export function RootLayout() {
  const handle = useRouteHandle();
  const locale = useLocale();
  useCartCountSync();
  useHoldBand();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <ThemeProvider source={handle?.theme ?? 'platform'}>
      <NovaProvider>
        <div className="flex min-h-dvh flex-col bg-bg text-fg">
          <SkipLink targetId={MAIN_ID} />
          <AppHeader brataraMode={handle?.bratara ?? 'full'} />
          <main id={MAIN_ID} tabIndex={-1} className="flex flex-1 flex-col">
            <Suspense fallback={null}>
              <Outlet />
            </Suspense>
          </main>
        </div>
        <SpotlightLayer />
      </NovaProvider>
      <Toaster position="bottom-center" />
    </ThemeProvider>
  );
}
