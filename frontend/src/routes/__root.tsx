import { Link, Outlet, createRootRoute } from "@tanstack/react-router";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-[#ff6600] focus:text-black focus:px-4 focus:py-2 focus:font-bold focus:uppercase focus:border-4 focus:border-black"
      >
        Skip to main content
      </a>
      <header className="bg-black text-white px-8 py-4 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-4 hover:opacity-80 transition-opacity"
        >
          <img
            src="/logo.svg"
            alt=""
            className="h-12 w-12"
            aria-hidden="true"
          />
          <span className="text-3xl font-bold uppercase tracking-tighter">
            SYNERGI
          </span>
        </Link>
        <div className="h-4 w-4 bg-[#ff6600]" aria-hidden="true" />
      </header>
      <main id="main-content" className="p-0" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
