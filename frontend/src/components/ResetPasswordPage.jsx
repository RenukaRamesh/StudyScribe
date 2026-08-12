import { useState } from "react";
import { resetPassword } from "../api";

export default function ResetPasswordPage({ token, onDone }) {
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Something went wrong. The link may have expired.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="app-logo">StudyScribe</span>
          <p className="app-tagline">Set a new password</p>
        </div>

        {success ? (
          <>
            <p className="info-banner">Password updated! You can now log in with your new password.</p>
            <button className="btn-primary" onClick={onDone}>
              Go to log in
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field-label" htmlFor="new-password">New password</label>
            <input
              id="new-password"
              className="text-input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={4}
              autoFocus
            />

            {error && <p className="error-banner">{error}</p>}

            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Please wait..." : "Set new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
