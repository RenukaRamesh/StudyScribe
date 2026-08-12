export default function EmptyState({ hasLectures }) {
  return (
    <div className="empty-state">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="8" width="36" height="48" rx="4" stroke="var(--border)" strokeWidth="2" fill="var(--surface)" />
        <line x1="18" y1="20" x2="38" y2="20" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
        <line x1="18" y1="28" x2="38" y2="28" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
        <line x1="18" y1="36" x2="30" y2="36" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="46" r="12" fill="var(--primary)" />
        <path d="M41 46l4 4 6-8" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      <p className="empty-state-title">
        {hasLectures ? "Select a lecture to view its notes" : "No lectures yet"}
      </p>
      <p className="empty-state-subtitle">
        {hasLectures
          ? "Pick one from the list on the left."
          : "Upload a PDF, document, image, or recording above to get started."}
      </p>
    </div>
  );
}