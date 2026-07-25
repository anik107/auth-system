import { Brand } from '@/components/brand';
import { RequireAuth } from '@/components/auth/require-auth';
import { MobileNav } from '@/components/dashboard/mobile-nav';
import { SidebarNav } from '@/components/dashboard/sidebar-nav';
import { UserNav } from '@/components/dashboard/user-nav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    // `middleware.ts` has already refused this HTML to signed-out visitors;
    // RequireAuth covers a session that dies while the page is open.
    <RequireAuth>
      <div className="min-h-dvh">
        <a
          href="#main-content"
          className="bg-primary text-primary-foreground sr-only rounded-md px-4 py-2 focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to main content
        </a>

        <div className="flex min-h-dvh">
          <aside className="bg-sidebar hidden w-64 shrink-0 flex-col gap-6 border-r p-4 lg:flex">
            <Brand href="/dashboard" className="px-2 py-1" />
            <SidebarNav />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="bg-background/80 sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur-sm sm:px-6">
              <MobileNav />
              <div className="lg:hidden">
                <Brand href="/dashboard" showWordmark={false} />
              </div>
              <div className="ml-auto">
                <UserNav />
              </div>
            </header>

            <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-5xl">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}
