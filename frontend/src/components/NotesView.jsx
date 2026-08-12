import { useState } from "react";
import ReactMarkdown from "react-markdown";
import FlashcardSlides from "./FlashcardSlides";
import QuizView from "./QuizView";
import QuizHistory from "./QuizHistory";
import {
  generateFlashcards, generateQuiz, generateNotes, updateLecture, deleteLecture,
  shareLecture, unshareLecture, recordQuizAttempt,
} from "../api";

function downloadNotes(lecture) {
  const blob = new Blob([lecture.ai_notes ?? ""], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const safeName = lecture.title.replace(/[^a-z0-9\-_ ]/gi, "").trim() || "lecture-notes";
  link.download = `${safeName}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function printNotes(lecture) {
  const win = window.open("", "_blank");
  const html = `<!doctype html><html><head><title>${lecture.title}</title>
    <style>
      body { font-family: Georgia, serif; max-width: 700px; margin: 40px auto; line-height: 1.6; color: #1a1a1a; }
      h1, h2, h3 { font-family: Arial, sans-serif; }
      pre { white-space: pre-wrap; }
    </style></head><body>
    <h1>${lecture.title}</h1>
    <pre>${(lecture.ai_notes || "").replace(/</g, "&lt;")}</pre>
    </body></html>`;
  win.document.write(html);
  win.document.close();
  win.print();
}

function wordCount(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export default function NotesView({ lecture, onLectureUpdate, onLectureDeleted }) {
  const [tab, setTab] = useState("notes");
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [loadingCards, setLoadingCards] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [quizHistoryKey, setQuizHistoryKey] = useState(0);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(lecture?.title || "");
  const [tagsDraft, setTagsDraft] = useState(lecture?.tags || "");
  const [folderDraft, setFolderDraft] = useState(lecture?.folder || "");
  const [savingMeta, setSavingMeta] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!lecture) return null;

  const { status, ai_notes, raw_text, title, original_filename, file_type, flashcards, quiz, tags, folder, share_token, id } = lecture;

  let parsedFlashcards = null;
  try {
    parsedFlashcards = flashcards ? JSON.parse(flashcards) : null;
  } catch {
    parsedFlashcards = null;
  }

  let parsedQuiz = null;
  try {
    parsedQuiz = quiz ? JSON.parse(quiz) : null;
  } catch {
    parsedQuiz = null;
  }

  const handleRegenerateNotes = async () => {
    setLoadingNotes(true);
    setError(null);
    try {
      const updated = await generateNotes(lecture.id);
      onLectureUpdate(updated);
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not regenerate notes.");
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    setLoadingCards(true);
    setError(null);
    try {
      const updated = await generateFlashcards(lecture.id);
      onLectureUpdate(updated);
      setTab("flashcards");
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not generate flashcards.");
    } finally {
      setLoadingCards(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setLoadingQuiz(true);
    setError(null);
    try {
      const updated = await generateQuiz(lecture.id);
      onLectureUpdate(updated);
      setTab("quiz");
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not generate quiz.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleQuizFinish = async (score, total) => {
    try {
      await recordQuizAttempt(id, score, total);
      setQuizHistoryKey((k) => k + 1);
    } catch {
      // non-critical - don't block the UI on this
    }
  };

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    setError(null);
    try {
      const updated = await updateLecture(lecture.id, { title: titleDraft, tags: tagsDraft, folder: folderDraft });
      onLectureUpdate(updated);
      setEditingTitle(false);
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not save changes.");
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteLecture(lecture.id);
      onLectureDeleted();
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not delete lecture.");
      setDeleting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ai_notes || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  const handleShareToggle = async () => {
    setSharing(true);
    setError(null);
    try {
      if (share_token) {
        const updated = await unshareLecture(id);
        onLectureUpdate(updated);
      } else {
        const updated = await shareLecture(id);
        onLectureUpdate(updated);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not update sharing.");
    } finally {
      setSharing(false);
    }
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/public/lectures/${share_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setError("Could not copy link.");
    }
  };

  return (
    <div className="notes-card">
      <div className="notes-header">
        <div style={{ flex: 1 }}>
          {editingTitle ? (
            <div className="edit-meta-form">
              <input
                className="text-input"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="Lecture title"
              />
              <input
                className="text-input"
                value={folderDraft}
                onChange={(e) => setFolderDraft(e.target.value)}
                placeholder="Folder / course (e.g. DBMS)"
              />
              <input
                className="text-input"
                value={tagsDraft}
                onChange={(e) => setTagsDraft(e.target.value)}
                placeholder="Tags, comma-separated (e.g. Unit 3, Important)"
              />
              <div className="edit-meta-actions">
                <button className="btn-secondary" onClick={() => setEditingTitle(false)} disabled={savingMeta}>
                  Cancel
                </button>
                <button className="btn-primary" onClick={handleSaveMeta} disabled={savingMeta}>
                  {savingMeta ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="notes-title">{title}</h2>
              <p className="notes-meta">
                {original_filename} &middot; <span className="tag">{file_type}</span>
                {status === "completed" && ai_notes && <> &middot; {wordCount(ai_notes)} words</>}
                {folder && <span className="tag tag-folder">📁 {folder}</span>}
                {tags && tags.split(",").filter(Boolean).map((t) => (
                  <span key={t} className="tag tag-subject">{t.trim()}</span>
                ))}
              </p>
              <div className="notes-meta-actions">
                <button
                  className="link-button"
                  onClick={() => {
                    setTitleDraft(title);
                    setTagsDraft(tags || "");
                    setFolderDraft(folder || "");
                    setEditingTitle(true);
                  }}
                >
                  Edit details
                </button>
                <span className="meta-action-separator">•</span>
                <button className="link-button danger-link" onClick={() => setConfirmDelete(true)}>
                  Delete lecture
                </button>
              </div>
            </>
          )}
        </div>
        <div className="notes-header-actions">
          <StatusBadge status={status} />
          {status === "completed" && ai_notes && (
            <>
              <button className="btn-secondary" onClick={handleShareToggle} disabled={sharing}>
                {share_token ? "Unshare" : "Share"}
              </button>
              <button className="btn-secondary" onClick={handleCopy}>
                {copied ? "Copied!" : "Copy"}
              </button>
              <button className="btn-secondary" onClick={() => printNotes(lecture)}>
                Print
              </button>
              <button className="btn-secondary" onClick={() => downloadNotes(lecture)}>
                Download
              </button>
            </>
          )}
        </div>
      </div>

      {share_token && (
        <div className="share-link-box">
          <input
            className="text-input"
            readOnly
            value={`${window.location.origin}/public/lectures/${share_token}`}
            onClick={(e) => e.target.select()}
          />
          <button className="btn-secondary" onClick={handleCopyShareLink}>
            {linkCopied ? "Copied!" : "Copy link"}
          </button>
        </div>
      )}

      {confirmDelete && (
        <div className="confirm-delete-box">
          <p>Delete "{title}"? This cannot be undone.</p>
          <div className="confirm-delete-actions">
            <button className="btn-secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </button>
            <button className="btn-primary danger-button" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Yes, delete"}
            </button>
          </div>
        </div>
      )}

      {status === "completed" && ai_notes && (
        <div className="notes-tabs">
          <button className={`notes-tab ${tab === "notes" ? "active" : ""}`} onClick={() => setTab("notes")}>
            Notes
          </button>
          <button className={`notes-tab ${tab === "flashcards" ? "active" : ""}`} onClick={() => setTab("flashcards")}>
            Flashcards
          </button>
          <button className={`notes-tab ${tab === "quiz" ? "active" : ""}`} onClick={() => setTab("quiz")}>
            Quiz
          </button>
        </div>
      )}

      {error && <p className="error-banner">{error}</p>}

      {status === "completed" && tab === "notes" && ai_notes && (
        <>
          <div className="markdown-body">
            <ReactMarkdown>{ai_notes}</ReactMarkdown>
          </div>
          <div className="regenerate-row">
            <button className="btn-secondary" onClick={handleRegenerateNotes} disabled={loadingNotes}>
              {loadingNotes ? "Regenerating..." : "Regenerate notes"}
            </button>
          </div>
        </>
      )}

      {status === "completed" && tab === "flashcards" && (
        parsedFlashcards ? (
          <>
            <FlashcardSlides cards={parsedFlashcards} key={flashcards} />
            <div className="regenerate-row">
              <button className="btn-secondary" onClick={handleGenerateFlashcards} disabled={loadingCards}>
                {loadingCards ? "Generating..." : "Generate a new set"}
              </button>
            </div>
          </>
        ) : (
          <div className="generate-prompt">
            <p>No flashcards yet for this lecture.</p>
            <button className="btn-primary" onClick={handleGenerateFlashcards} disabled={loadingCards}>
              {loadingCards ? "Generating..." : "Generate flashcards"}
            </button>
          </div>
        )
      )}

      {status === "completed" && tab === "quiz" && (
        <>
          {parsedQuiz ? (
            <>
              <QuizView questions={parsedQuiz} key={quiz} onFinish={handleQuizFinish} />
              <div className="regenerate-row">
                <button className="btn-secondary" onClick={handleGenerateQuiz} disabled={loadingQuiz}>
                  {loadingQuiz ? "Generating..." : "Generate a new quiz"}
                </button>
              </div>
              <QuizHistory lectureId={id} refreshKey={quizHistoryKey} />
            </>
          ) : (
            <div className="generate-prompt">
              <p>No quiz yet for this lecture.</p>
              <button className="btn-primary" onClick={handleGenerateQuiz} disabled={loadingQuiz}>
                {loadingQuiz ? "Generating..." : "Generate quiz"}
              </button>
            </div>
          )}
        </>
      )}

      {raw_text && (
  <details className="raw-text-details">
    <summary>View raw extracted text (what was actually read from your file)</summary>
    <pre className="raw-text">{raw_text}</pre>
  </details>
)}

      {status === "failed" && (
        <p className="error-text">
          Processing failed for this lecture. Try running the previous step again.
        </p>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const labels = {
    uploaded: "Uploaded",
    processing: "Processing",
    extracted: "Text extracted",
    completed: "Notes ready",
    failed: "Failed",
  };
  return <span className={`status-badge status-${status}`}>{labels[status] ?? status}</span>;
}