import { Link, Outlet, createRootRoute } from "@tanstack/react-router";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-zinc-900 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:font-semibold focus:shadow-vivid"
      >
        Skip to main content
      </a>
      <header className="border-b border-zinc-200/70">
        <div className="mx-auto max-w-7xl px-8 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-3 group"
            aria-label="Synergi — back to board"
          >
            <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-vivid shadow-vivid-button">
              <span
                className="block h-2.5 w-2.5 rounded-sm bg-white"
                aria-hidden="true"
              />
            </span>
            <span className="text-lg font-bold tracking-tight text-zinc-900">
              Synergi
            </span>
          </Link>
          <span className="key-mono text-zinc-400" aria-hidden="true">
            v0.1
          </span>
        </div>
      </header>
      <main id="main-content" className="p-0" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
