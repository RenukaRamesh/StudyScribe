export function timeAgo(dateString) {
  // Backend timestamps are stored in UTC but often arrive without a "Z" suffix,
  // which makes JavaScript wrongly assume they're already in local time.
  // Appending "Z" (if missing) forces correct UTC parsing.
  const normalized = dateString.endsWith("Z") || dateString.includes("+")
    ? dateString
    : dateString + "Z";
  const date = new Date(normalized);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

const ICONS = {
  pdf: "📄",
  text: "📝",
  image: "🖼️",
  audio: "🎧",
  video: "🎬",
};

export function fileTypeIcon(fileType) {
  return ICONS[fileType] || "📁";
}