export default function DashboardStats({ lectures }) {
  const total = lectures.length;
  const completed = lectures.filter((l) => l.status === "completed").length;
  const inProgress = lectures.filter((l) =>
    ["uploaded", "processing", "extracted"].includes(l.status)
  ).length;
  const failed = lectures.filter((l) => l.status === "failed").length;

  const stats = [
    { label: "Lectures uploaded", value: total },
    { label: "Notes completed", value: completed },
    { label: "In progress", value: inProgress },
    { label: "Failed", value: failed },
  ];

  if (total === 0) return null;

  return (
    <div className="dashboard-stats">
      {stats.map((s) => (
        <div key={s.label} className="stat-card">
          <span className="stat-value">{s.value}</span>
          <span className="stat-label">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
