import communityLogo from "../assets/brand/attica-community.svg";
import "./LoginPage.css";
import LoginStories from "./LoginStories";
import { useState, type FormEvent } from "react";

import {
  Navigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../features/auth/useAuth";
import { AppPaths } from "../constants/routes";


function getDestination(
  returnTo: string | null,
  workspaceId: string,
) {
  const fallback = AppPaths.workspace.url(workspaceId);

  if (!returnTo) return fallback;

  try {
    const url = new URL(returnTo, window.location.origin);

    if (url.origin !== window.location.origin) {
      return fallback;
    }

    const allowedPaths = [
      fallback,
      AppPaths.releases.url(workspaceId),
    ];

    if (!allowedPaths.includes(url.pathname)) {
      return fallback;
    }

    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}


export default function LoginPage() {
  const { user, login, isLoading, isError, accessDenied } = useAuth();

  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [visible, setVisible] = useState(false);
  const returnTo = searchParams.get("returnTo");

  if (user) {
    return (
      <Navigate
        to={getDestination(returnTo, user.workspace.id)}
        replace
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
    } catch {
      setError("Unable to sign in. Check your credentials and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="attica-login">
      <section className="login-sheet" aria-label="Workspace sign in">
        <header><img className="login-brand" src={communityLogo} alt="Attica Community" /></header>
        <div className="login-content">
          <h1>Sign in to workspace</h1>
          {isLoading ? <p role="status">Checking your session…</p> : isError ? (
            <div role="alert"><p>Unable to connect to Attica.</p>
              <button className="login-submit" onClick={() => window.location.reload()}>Try again</button>
            </div>
          ) : (
            <>
              <p className="login-intro">Use the email and password for your workspace.</p>
              {accessDenied && <p role="alert">This account has no workspace access. Sign in with another account.</p>}
              <form onSubmit={handleSubmit}>
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" autoComplete="username"
                  placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
                <label htmlFor="password">Password</label>
                <div className="login-password">
                  <input id="password" name="password" type={visible ? "text" : "password"}
                    autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
                  <button type="button" aria-controls="password" aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
                </div>
                {error && <p role="alert">{error}</p>}
                <button className="login-submit" type="submit" disabled={submitting}>
                  {submitting ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
                </button>
              </form>
            </>
          )}
        </div>
      </section>
      <LoginStories />
    </main>
  );
}
