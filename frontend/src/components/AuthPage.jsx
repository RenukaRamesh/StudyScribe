import { useState } from "react";
import { loginUser, registerUser, requestPasswordReset } from "../api";

export default function AuthPage({ onLoggedIn }) {
  const [mode, setMode] = useState("login"); // "login" | "register" | "forgot"
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "forgot") {
        await requestPasswordReset(email);
        setInfo("If that email is registered, a reset link has been sent. Check your inbox.");
        return;
      }

      if (mode === "register") {
        await registerUser(username, email, password);
      }
      const { access_token } = await loginUser(username, password);
      localStorage.setItem("token", access_token);
      localStorage.setItem("username", username);
      onLoggedIn(username);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="app-logo">StudyScribe</span>
          <p className="app-tagline">Turn any lecture into clean, structured notes</p>
        </div>

        {mode !== "forgot" && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => { setMode("login"); setError(null); setInfo(null); }}
            >
              Log in
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => { setMode("register"); setError(null); setInfo(null); }}
            >
              Create account
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode !== "forgot" && (
            <>
              <label className="field-label" htmlFor="username">Username</label>
              <input
                id="username"
                className="text-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </>
          )}

          {(mode === "register" || mode === "forgot") && (
            <>
              <label className="field-label" htmlFor="email">Email</label>
              <input
                id="email"
                className="text-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </>
          )}

          {mode !== "forgot" && (
            <>
              <label className="field-label" htmlFor="password">Password</label>
              <input
                id="password"
                className="text-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={4}
              />
            </>
          )}

          {mode === "login" && (
            <button
              type="button"
              className="link-button"
              onClick={() => { setMode("forgot"); setError(null); setInfo(null); }}
            >
              Forgot password?
            </button>
          )}

          {error && <p className="error-banner">{error}</p>}
          {info && <p className="info-banner">{info}</p>}

          <button type="submit" className="btn-primary" disabled={busy}>
            {busy
              ? "Please wait..."
              : mode === "login"
              ? "Log in"
              : mode === "register"
              ? "Create account"
              : "Send reset link"}
          </button>

          {mode === "forgot" && (
            <button
              type="button"
              className="link-button"
              onClick={() => { setMode("login"); setError(null); setInfo(null); }}
            >
              Back to log in
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
