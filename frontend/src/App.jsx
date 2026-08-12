import { useEffect, useState } from "react";
import UploadForm from "./components/UploadForm";
import PipelineStatus from "./components/PipelineStatus";
import NotesView from "./components/NotesView";
import HistoryList from "./components/HistoryList";
import AuthPage from "./components/AuthPage";
import ResetPasswordPage from "./components/ResetPasswordPage";
import PublicNotesView from "./components/PublicNotesView";
import ProfileMenu from "./components/ProfileMenu";
import LandingScreen from "./components/LandingScreen";
import DashboardStats from "./components/DashboardStats";
import RecentActivity from "./components/RecentActivity";
import EmptyState from "./components/EmptyState";
import SettingsPage from "./components/SettingsPage";
import OnboardingTour from "./components/OnboardingTour";
import { useToast } from "./components/Toast";
import { uploadLecture, processLecture, generateNotes, listLectures, getLecture, deleteLecture } from "./api";

export default function App() {
  // Public share links work without login - check this before anything else
  if (window.location.pathname.startsWith("/public/lectures/")) {
    const token = window.location.pathname.split("/public/lectures/")[1];
    return <PublicNotesView token={token} />;
  }

  const [username, setUsername] = useState(() => localStorage.getItem("username"));
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [showAuth, setShowAuth] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [lectures, setLectures] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [batchProgress, setBatchProgress] = useState(null);

  const showToast = useToast();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (username) {
      const onboardedKey = `onboarded_${username}`;
      if (!localStorage.getItem(onboardedKey)) {
        setShowOnboarding(true);
      }
    }
  }, [username]);

  const dismissOnboarding = () => {
    localStorage.setItem(`onboarded_${username}`, "1");
    setShowOnboarding(false);
  };

  const refreshList = async () => {
    try {
      const data = await listLectures();
      setLectures(data);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (username) refreshList();
  }, [username]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "/" && document.activeElement.tagName !== "INPUT") {
        e.preventDefault();
        const searchInput = document.querySelector(".history-search");
        if (searchInput) searchInput.focus();
      }
      if (e.key === "Escape") {
        setSelected(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSelect = async (id) => {
    try {
      const data = await getLecture(id);
      setSelected(data);
      setError(null);
    } catch {
      setError("Could not load that lecture.");
    }
  };

  const runPipeline = async (title, file) => {
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadLecture(title, file);
      setSelected(uploaded);
      await refreshList();
      showToast("Lecture uploaded", "success");

      const extracted = await processLecture(uploaded.id);
      setSelected(extracted);
      showToast("Text extracted", "success");

      const withNotes = await generateNotes(uploaded.id);
      setSelected(withNotes);
      await refreshList();
      showToast("Notes generated!", "success");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const message = typeof detail === "string" ? detail : "Something went wrong. Check the backend terminal for details.";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const runBatch = async (items) => {
    setBusy(true);
    setError(null);
    setBatchProgress({ done: 0, total: items.length });
    for (let i = 0; i < items.length; i++) {
      try {
        const uploaded = await uploadLecture(items[i].title, items[i].file);
        await processLecture(uploaded.id);
        await generateNotes(uploaded.id);
      } catch (err) {
        showToast(`Failed: ${items[i].title}`, "error");
      }
      setBatchProgress({ done: i + 1, total: items.length });
    }
    await refreshList();
    showToast(`Batch upload complete (${items.length} files)`, "success");
    setBusy(false);
    setBatchProgress(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setUsername(null);
    setShowAuth(false);
    setShowSettings(false);
    setSelected(null);
    setLectures([]);
  };

  const handleLectureDeleted = () => {
    setSelected(null);
    refreshList();
    showToast("Lecture deleted", "success");
  };

  const handleBulkDelete = async (ids) => {
    try {
      await Promise.all(ids.map((id) => deleteLecture(id)));
      if (selected && ids.includes(selected.id)) setSelected(null);
      await refreshList();
      showToast(`${ids.length} lecture(s) deleted`, "success");
    } catch {
      showToast("Some lectures could not be deleted", "error");
    }
  };

  if (!username) {
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get("token");
    if (window.location.pathname.includes("reset-password") && resetToken) {
      return (
        <ResetPasswordPage
          token={resetToken}
          onDone={() => {
            window.history.replaceState({}, "", "/");
            setShowAuth(true);
          }}
        />
      );
    }

    if (!showAuth) {
      return <LandingScreen onGetStarted={() => setShowAuth(true)} />;
    }
    return <AuthPage onLoggedIn={(name) => setUsername(name)} />;
  }

  if (showSettings) {
    return (
      <SettingsPage
        username={username}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onBack={() => setShowSettings(false)}
        onAccountDeleted={handleLogout}
      />
    );
  }

  return (
    <div className="app-shell">
      {showOnboarding && <OnboardingTour onDone={dismissOnboarding} />}

      <header className="app-header">
        <div className="app-header-brand">
          <span className="app-logo">StudyScribe</span>
          <span className="app-tagline">Turn any lecture into clean, structured notes</span>
        </div>
        <ProfileMenu
          username={username}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onLogout={handleLogout}
          onOpenSettings={() => setShowSettings(true)}
        />
      </header>

      <div className="app-body">
        <aside className="app-sidebar">
          <HistoryList
            lectures={lectures}
            selectedId={selected?.id}
            onSelect={handleSelect}
            onBulkDelete={handleBulkDelete}
          />
        </aside>

        <main className="app-main">
          <DashboardStats lectures={lectures} />
          <RecentActivity lectures={lectures} onSelect={handleSelect} />

          <UploadForm onSubmit={runPipeline} onSubmitBatch={runBatch} busy={busy} />

          {batchProgress && (
            <p className="batch-progress">
              Processing {batchProgress.done} / {batchProgress.total} files...
            </p>
          )}

          {error && <p className="error-banner">{error}</p>}

          {selected && (
            <>
              <PipelineStatus status={selected.status} />
              <NotesView
                lecture={selected}
                onLectureUpdate={(updated) => {
                  setSelected(updated);
                  refreshList();
                }}
                onLectureDeleted={handleLectureDeleted}
              />
            </>
          )}

          {!selected && !error && <EmptyState hasLectures={lectures.length > 0} />}
        </main>
      </div>

      <footer className="app-footer">StudyScribe &middot; built for turning lectures into notes that actually help</footer>
    </div>
  );
}
