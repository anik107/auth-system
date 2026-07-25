'use client';

import { useTheme } from 'next-themes';
import { Toaster as SonnerToaster, type ToasterProps } from 'sonner';

/**
 * Global toast surface. `richColors` gives success/error variants a distinct
 * fill, and the close button means a toast is never a keyboard trap for anyone
 * relying on longer read times.
 */
function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={(resolvedTheme as ToasterProps['theme']) ?? 'system'}
      position="top-center"
      richColors
      closeButton
      duration={6000}
      toastOptions={{
        classNames: {
          toast: 'group rounded-lg border shadow-lg',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
