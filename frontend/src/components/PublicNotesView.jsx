import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { getPublicLecture } from "../api";

export default function PublicNotesView({ token }) {
  const [lecture, setLecture] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getPublicLecture(token)
      .then(setLecture)
      .catch(() => setError("This share link is invalid or has been revoked."));
  }, [token]);

  return (
    <div className="landing-shell">
      <div className="auth-card" style={{ maxWidth: 640, textAlign: "left" }}>
        <div className="auth-brand" style={{ textAlign: "left", marginBottom: 20 }}>
          <span className="app-logo">StudyScribe</span>
          <p className="app-tagline">Shared notes</p>
        </div>

        {error && <p className="error-banner">{error}</p>}

        {!error && !lecture && <p>Loading...</p>}

        {lecture && (
          <>
            <h2 className="notes-title">{lecture.title}</h2>
            <div className="markdown-body">
              <ReactMarkdown>{lecture.ai_notes || ""}</ReactMarkdown>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
