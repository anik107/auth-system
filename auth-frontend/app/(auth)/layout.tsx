import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-backdrop relative flex min-h-dvh flex-col">
      <div className="auth-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

      <header className="flex items-center justify-between px-4 py-5 sm:px-8">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="text-muted-foreground px-4 pb-6 text-center text-xs">
        <p>Protected by email verification, rotating refresh tokens and role-based access.</p>
      </footer>
    </div>
  );
}
