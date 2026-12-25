import type { ReactNode } from "react";

type PageId = "home" | "profiles" | "logs" | "settings" | "about";
type ThemeId = "blue" | "graphite" | "aurora" | "ember";

interface MainLayoutProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  theme: ThemeId;
  statusLabel: string;
  isRunning: boolean;
  loading: boolean;
  children: ReactNode;
}

export function MainLayout({
  page,
  onNavigate,
  theme,
  statusLabel,
  isRunning,
  loading,
  children,
}: MainLayoutProps) {
  const isHome = page === "home";

  return (
    <main className={`app-shell ${isHome ? "app-shell--home" : ""}`} data-theme={theme}>
      <header className="app-topbar">
        <div className="brand">
          <img className="brand-logo" src="/zirgozar-icon.png" alt="" />
          <div><strong>ZirGozar</strong><small>XRAY CLIENT</small></div>
        </div>
        <div className="app-topbar__right">
          {!isHome && (
            <button
              className="topbar-home"
              type="button"
              onClick={() => onNavigate("home")}
              aria-label="Back to map"
              title="Back to map"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" />
              </svg>
            </button>
          )}
          <div className="topbar-status" role="status" aria-live="polite">
            <span className={`connection-dot ${isRunning ? "connection-dot--on" : ""}`} />
            {statusLabel}
          </div>
        </div>
      </header>
      <div className="main-column">
        <div className={`page-scroll ${isHome ? "page-scroll--home" : ""}`} aria-busy={loading}>
          {loading ? <div className="page-loading"><span className="loading-spinner" />Connecting to the local runtime…</div> : children}
        </div>
      </div>
    </main>
  );
}
