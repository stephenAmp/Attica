import { useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getWorkspaceOverview } from "../api/workspace";
import logo from "../assets/brand/attica-community.svg";
import { AppPaths } from "../constants/routes";
import { useAuth } from "../features/auth/useAuth";
import ConnectService from "./ConnectService";
import WorkspaceOverview from "./WorkspaceOverview";
import WorkspaceTraces from "./WorkspaceTraces";
import "./WorkspacePage.css";

export default function WorkspacePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [logoutError, setLogoutError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const tenant = user?.workspace.id;
  const view = params.get("view");
  const isSetup = view === "setup";
  const isTraces = view === "traces";
  const overview = useQuery({
    queryKey: ["workspace-overview", tenant],
    enabled: !!tenant,
    queryFn: ({ signal }) => getWorkspaceOverview(tenant!, signal),
    refetchInterval: ({ state }) => isSetup && state.data?.interactions === 0 ? 4000 : false,
  });

  async function signOut() {
    setLogoutError("");
    setSigningOut(true);
    try {
      await logout();
      navigate(AppPaths.login, { replace: true });
    } catch {
      setLogoutError("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  if (!user || !tenant) return null;

  const home = AppPaths.workspace.url(tenant);
  const metrics = overview.data;
  let content: ReactNode;

  if (isTraces) {
    const offset = Math.max(0, Math.trunc(Number(params.get("offset")) || 0));
    content = <WorkspaceTraces tenant={tenant} trace={params.get("trace") || undefined} offset={offset} />;
  } else if (!metrics && overview.isError) {
    content = (
      <p role="status">
        Could not load this workspace. <button onClick={() => overview.refetch()}>Try again</button>
      </p>
    );
  } else if (!metrics) {
    content = <p role="status">Loading workspace…</p>;
  } else if (isSetup) {
    content = (
      <>
        <ConnectService
          key={tenant}
          tenant={tenant}
          admin={user.workspace.role === "admin"}
          received={metrics.interactions > 0}
          openDashboard={() => navigate(home)}
        />
        {overview.isError && (
          <p role="alert">
            Connection check interrupted. <button onClick={() => overview.refetch()}>Check again</button>
          </p>
        )}
      </>
    );
  } else if (metrics.interactions === 0) {
    return <Navigate to="?view=setup" replace />;
  } else {
    content = <WorkspaceOverview tenant={tenant} workspaceName={user.workspace.name} metrics={metrics} />;
  }

  return (
    <div className="workspace-ui">
      <header className="ws-bar">
        <div className="ws-brand-group">
        <button
          type="button"
          className="ws-nav-toggle"
          aria-controls="workspace-nav"
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
          title={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
          onClick={() => setSidebarOpen(open => !open)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="2.5" y="4" width="19" height="16" rx="2" />
            <path d="M9 4v16" />
            <path d={sidebarOpen ? "m16 9-3 3 3 3" : "m14 9 3 3-3 3"} />
          </svg>
        </button>
        <Link to={home}><img src={logo} alt="Attica Community" /></Link>
        </div>
        <form className="ws-search" role="search" onSubmit={event => {
          event.preventDefault();
          const trace = String(new FormData(event.currentTarget).get("trace") ?? "").trim();
          if (trace) navigate({ pathname: home, search: new URLSearchParams({ view: "traces", trace }).toString() });
        }}>
          <button type="submit" aria-label="Find trace">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" />
            </svg>
          </button>
          <input type="search" name="trace" aria-label="Search by trace ID" placeholder="Search by trace ID" required />
        </form>
        <button onClick={signOut} disabled={signingOut}>
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </header>
      <div className={sidebarOpen ? "ws-layout" : "ws-layout ws-layout-wide"}>
        <nav id="workspace-nav" className="ws-nav" aria-label="Workspace">
          {[
            { label: "Overview", to: home, active: !isSetup && !isTraces, icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
            { label: "Traces", to: "?view=traces", active: isTraces, icon: "M2 12h5l3-8 4 16 3-8h5" },
            { label: "Releases", to: AppPaths.releases.url(tenant), active: false, icon: "M3 4h8l10 10-7 7L3 10z M7 7h1" },
            { label: "Connect a service", to: "?view=setup", active: isSetup, icon: "M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0z M12 17v5" },
          ].map(({ label, to, active, icon }) => (
            <Link key={label} to={to} aria-label={label} title={sidebarOpen ? undefined : label} aria-current={active ? "page" : undefined}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                <path d={icon} />
              </svg>
              {sidebarOpen && <span>{label}</span>}
            </Link>
          ))}
        </nav>
        <main>
          {logoutError && <p role="alert">{logoutError}</p>}
          {content}
        </main>
      </div>
    </div>
  );
}
