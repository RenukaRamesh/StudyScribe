import { useState, useMemo } from "react";
import { fileTypeIcon } from "../utils";

export default function HistoryList({ lectures, selectedId, onSelect, onBulkDelete }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "oldest" | "title"
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const allTags = useMemo(() => {
    const tagSet = new Set();
    lectures.forEach((l) => {
      (l.tags || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet);
  }, [lectures]);

  const [activeTag, setActiveTag] = useState(null);
  const [activeFolder, setActiveFolder] = useState("");

  const allFolders = useMemo(() => {
    const set = new Set();
    lectures.forEach((l) => l.folder && set.add(l.folder));
    return Array.from(set);
  }, [lectures]);

  const filtered = lectures
    .filter((l) => {
      const matchesSearch = l.title.toLowerCase().includes(search.toLowerCase());
      const matchesTag = !activeTag || (l.tags || "").split(",").map((t) => t.trim()).includes(activeTag);
      const matchesFolder = !activeFolder || l.folder === activeFolder;
      return matchesSearch && matchesTag && matchesFolder;
    })
    .sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "oldest") return new Date(a.created_at) - new Date(b.created_at);
      return new Date(b.created_at) - new Date(a.created_at); // newest
    });

  const toggleSelected = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkDeleteClick = async () => {
    if (selectedIds.length === 0) return;
    await onBulkDelete(selectedIds);
    setSelectedIds([]);
    setSelectMode(false);
  };

  return (
    <div className="history-panel">
      <div className="history-panel-header">
        <h3 className="history-title">Your lectures</h3>
        {lectures.length > 0 && (
          <button className="link-button" onClick={() => { setSelectMode((s) => !s); setSelectedIds([]); }}>
            {selectMode ? "Cancel" : "Select"}
          </button>
        )}
      </div>

      <input
        className="text-input history-search"
        type="text"
        placeholder="Search lectures..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {lectures.length > 1 && (
        <select className="text-input history-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">By title</option>
        </select>
      )}

      {allFolders.length > 0 && (
        <select
          className="text-input history-sort"
          value={activeFolder}
          onChange={(e) => setActiveFolder(e.target.value)}
        >
          <option value="">All folders</option>
          {allFolders.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      )}

      {allTags.length > 0 && (
        <div className="tag-filter-row">
          <button className={`tag-chip ${!activeTag ? "active" : ""}`} onClick={() => setActiveTag(null)}>
            All
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              className={`tag-chip ${activeTag === tag ? "active" : ""}`}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {selectMode && selectedIds.length > 0 && (
        <div className="bulk-action-bar">
          <span>{selectedIds.length} selected</span>
          <button className="btn-secondary danger-button" onClick={handleBulkDeleteClick}>
            Delete
          </button>
        </div>
      )}

      {filtered.length === 0 && <p className="history-empty">No lectures match.</p>}

      <ul className="history-list">
        {filtered.map((l) => (
          <li key={l.id}>
            {selectMode ? (
              <label className="history-item history-item-selectable">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(l.id)}
                  onChange={() => toggleSelected(l.id)}
                />
                <span className="history-item-icon">{fileTypeIcon(l.file_type)}</span>
                <span className="history-item-title">{l.title}</span>
                <span className={`status-dot status-${l.status}`} />
              </label>
            ) : (
              <button
                className={`history-item ${selectedId === l.id ? "active" : ""}`}
                onClick={() => onSelect(l.id)}
              >
                <span className="history-item-icon">{fileTypeIcon(l.file_type)}</span>
                <span className="history-item-title">{l.title}</span>
                <span className={`status-dot status-${l.status}`} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
