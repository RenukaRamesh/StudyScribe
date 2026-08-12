const STAGES = [
  { key: "uploaded", label: "Upload" },
  { key: "extracted", label: "Extract" },
  { key: "completed", label: "Generate" },
  { key: "read", label: "Read" },
];

function stageIndexForStatus(status) {
  if (status === "uploaded") return 0;
  if (status === "processing") return 0;
  if (status === "extracted") return 1;
  if (status === "completed") return 3;
  if (status === "failed") return -1;
  return -1;
}

export default function PipelineStatus({ status }) {
  const activeIndex = stageIndexForStatus(status);
  const failed = status === "failed";

  return (
    <div className="pipeline">
      <svg className="pipeline-line" viewBox="0 0 600 4" preserveAspectRatio="none">
        <line x1="0" y1="2" x2="600" y2="2" className="pipeline-track" />
        <line
          x1="0"
          y1="2"
          x2={failed ? 0 : (600 * Math.max(activeIndex, 0)) / (STAGES.length - 1)}
          y2="2"
          className="pipeline-progress"
        />
      </svg>
      <div className="pipeline-stages">
        {STAGES.map((stage, i) => {
          const isDone = !failed && i < activeIndex;
          const isActive = !failed && i === activeIndex;
          return (
            <div
              key={stage.key}
              className={`pipeline-stage ${isDone ? "done" : ""} ${isActive ? "active" : ""}`}
            >
              <span className="pipeline-dot">{isDone ? "\u2713" : i + 1}</span>
              <span className="pipeline-label">{stage.label}</span>
            </div>
          );
        })}
      </div>
      {failed && <p className="pipeline-error">Something went wrong at this stage.</p>}
    </div>
  );
}