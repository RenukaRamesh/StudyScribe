import { useState } from "react";
import AudioRecorder from "./AudioRecorder";

export default function UploadForm({ onSubmit, onSubmitBatch, busy }) {
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [mode, setMode] = useState("file"); // "file" | "record"

  const handleSubmit = (e) => {
    e.preventDefault();
    if (files.length === 0) return;

    if (files.length === 1) {
      const t = title.trim() || files[0].name.replace(/\.[^/.]+$/, "");
      onSubmit(t, files[0]);
    } else {
      // batch: derive a title per file from its filename
      const items = files.map((f) => ({ title: f.name.replace(/\.[^/.]+$/, ""), file: f }));
      onSubmitBatch(items);
    }
    setTitle("");
    setFiles([]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length) setFiles(dropped);
  };

  const handleRecorded = (file) => {
    setFiles(file ? [file] : []);
  };

  return (
    <form className="upload-card" onSubmit={handleSubmit}>
      <div className="upload-mode-toggle">
        <button
          type="button"
          className={`upload-mode-btn ${mode === "file" ? "active" : ""}`}
          onClick={() => { setMode("file"); setFiles([]); }}
        >
          Upload file
        </button>
        <button
          type="button"
          className={`upload-mode-btn ${mode === "record" ? "active" : ""}`}
          onClick={() => { setMode("record"); setFiles([]); }}
        >
          Record audio
        </button>
      </div>

      <label className="field-label" htmlFor="title-input">
        Lecture title {files.length > 1 && "(auto-named per file for batch upload)"}
      </label>
      <input
        id="title-input"
        className="text-input"
        type="text"
        placeholder="e.g. Cloud Computing"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={busy || files.length > 1}
      />

      {mode === "file" ? (
        <>
          <label className="field-label">Source file(s)</label>
          <div
            className={`dropzone ${dragOver ? "drag-over" : ""} ${files.length ? "has-file" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <input
              type="file"
              id="file-input"
              className="file-input-hidden"
              multiple
              accept=".pdf,.txt,.docx,.mp3,.wav,.m4a,.ogg,.webm,.mp4,.mov,.mkv,.png,.jpg,.jpeg"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              disabled={busy}
            />
            <label htmlFor="file-input" className="dropzone-label">
              {files.length ? (
                <>
                  <span className="dropzone-filename">
                    {files.length === 1 ? files[0].name : `${files.length} files selected`}
                  </span>
                  <span className="dropzone-hint">Click to choose different file(s)</span>
                </>
              ) : (
                <>
                  <span className="dropzone-main">Drop lecture file(s) here, or click to browse</span>
                  <span className="dropzone-hint">PDF, TXT, DOCX, images, MP3, WAV, MP4, MOV &middot; select multiple for batch upload</span>
                </>
              )}
            </label>
          </div>
        </>
      ) : (
        <>
          <label className="field-label">Record from microphone</label>
          <AudioRecorder onRecorded={handleRecorded} />
        </>
      )}

      <button type="submit" className="btn-primary" disabled={busy || files.length === 0}>
        {busy ? "Working..." : files.length > 1 ? `Process ${files.length} files` : "Start processing"}
      </button>
    </form>
  );
}
