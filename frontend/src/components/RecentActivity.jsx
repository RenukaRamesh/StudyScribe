import { timeAgo, fileTypeIcon } from "../utils";

const STATUS_LABEL = {
  uploaded: "uploaded",
  processing: "processing",
  extracted: "text extracted",
  completed: "notes ready",
  failed: "failed",
};

export default function RecentActivity({ lectures, onSelect }) {
  if (!lectures || lectures.length === 0) return null;

  const recent = [...lectures]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);

  return (
    <div className="recent-activity">
      <h3 className="recent-activity-title">Recent activity</h3>
      <ul className="recent-activity-list">
        {recent.map((l) => (
          <li key={l.id}>
            <button className="recent-activity-item" onClick={() => onSelect(l.id)}>
              <span className="recent-activity-icon">{fileTypeIcon(l.file_type)}</span>
              <span className="recent-activity-text">
                <span className="recent-activity-name">{l.title}</span>
                <span className="recent-activity-meta">
                  {STATUS_LABEL[l.status] || l.status} &middot; {timeAgo(l.created_at)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
