import { useState, useEffect } from "react";
import { changePassword, deleteAccount, getCurrentUserProfile, listLectures } from "../api";

function initials(username) {
  return username ? username[0].toUpperCase() : "?";
}

function formatDate(dateString) {
  const normalized = dateString.endsWith("Z") || dateString.includes("+") ? dateString : dateString + "Z";
  return new Date(normalized).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function SettingsPage({ username, theme, onToggleTheme, onBack, onAccountDeleted }) {
  const [profile, setProfile] = useState(null);
  const [lectureCount, setLectureCount] = useState(null);

  useEffect(() => {
    getCurrentUserProfile().then(setProfile).catch(() => {});
    listLectures().then((l) => setLectureCount(l.length)).catch(() => {});
  }, []);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState(null);
  const [pwSuccess, setPwSuccess] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    setPwBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPwSuccess("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPwError(err?.response?.data?.detail || "Could not change password.");
    } finally {
      setPwBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setDeleteBusy(true);
    try {
      await deleteAccount();
      onAccountDeleted();
    } catch (err) {
      setDeleteError(err?.response?.data?.detail || "Could not delete account.");
      setDeleteBusy(false);
    }
  };

  return (
    <div className="settings-shell">
      <div className="settings-card">
        <button className="link-button settings-back" onClick={onBack}>
          ← Back
        </button>

        <div className="settings-profile-header">
          <div className="settings-avatar">{initials(username)}</div>
          <div>
            <h2 className="settings-title">{username}</h2>
            {profile?.email && <p className="settings-subtitle">{profile.email}</p>}
          </div>
        </div>

        <div className="settings-stat-row">
          <div className="settings-stat">
            <span className="settings-stat-value">{lectureCount ?? "—"}</span>
            <span className="settings-stat-label">Lectures</span>
          </div>
          <div className="settings-stat">
            <span className="settings-stat-value">{profile ? formatDate(profile.created_at).split(" ")[2] : "—"}</span>
            <span className="settings-stat-label">Member since</span>
          </div>
        </div>

        <section className="settings-section">
          <div className="settings-section-header">
            <h3>Appearance</h3>
          </div>
          <div className="settings-row">
            <div>
              <p className="settings-row-title">Theme</p>
              <p className="settings-row-desc">Switch between light and dark mode.</p>
            </div>
            <button className="btn-secondary" onClick={onToggleTheme}>
              {theme === "dark" ? "Switch to light" : "Switch to dark"}
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-header">
            <h3>Change password</h3>
          </div>
          <form onSubmit={handleChangePassword} className="auth-form">
            <label className="field-label" htmlFor="current-password">Current password</label>
            <input
              id="current-password"
              className="text-input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="new-password-settings">New password</label>
            <input
              id="new-password-settings"
              className="text-input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={4}
            />

            {pwError && <p className="error-banner">{pwError}</p>}
            {pwSuccess && <p className="info-banner">{pwSuccess}</p>}

            <button type="submit" className="btn-primary" disabled={pwBusy}>
              {pwBusy ? "Updating..." : "Update password"}
            </button>
          </form>
        </section>

        <section className="settings-section danger-section">
          <div className="settings-section-header">
            <h3>Danger zone</h3>
          </div>
          <div className="settings-row">
            <div>
              <p className="settings-row-title">Delete account</p>
              <p className="settings-row-desc">
                Permanently deletes your account and all {lectureCount ?? ""} of your lectures. This cannot be undone.
              </p>
            </div>
            {!confirmDelete && (
              <button className="btn-secondary danger-button" onClick={() => setConfirmDelete(true)}>
                Delete account
              </button>
            )}
          </div>

          {confirmDelete && (
            <div className="confirm-delete-box">
              <p>Type your username to confirm: <strong>{username}</strong></p>
              {deleteError && <p className="error-banner">{deleteError}</p>}
              <div className="confirm-delete-actions">
                <button className="btn-secondary" onClick={() => setConfirmDelete(false)} disabled={deleteBusy}>
                  Cancel
                </button>
                <button className="btn-primary danger-button" onClick={handleDeleteAccount} disabled={deleteBusy}>
                  {deleteBusy ? "Deleting..." : "Yes, delete everything"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
