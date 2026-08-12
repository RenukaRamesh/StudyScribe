import { useEffect, useState } from "react";
import { getQuizAttempts } from "../api";
import { timeAgo } from "../utils";

export default function QuizHistory({ lectureId, refreshKey }) {
  const [attempts, setAttempts] = useState([]);

  useEffect(() => {
    getQuizAttempts(lectureId).then(setAttempts).catch(() => {});
  }, [lectureId, refreshKey]);

  if (attempts.length === 0) return null;

  const best = Math.max(...attempts.map((a) => a.score / a.total));

  return (
    <div className="quiz-history">
      <h4 className="quiz-history-title">Your attempts</h4>
      <div className="quiz-history-bars">
        {attempts.map((a) => {
          const pct = Math.round((a.score / a.total) * 100);
          const isBest = a.score / a.total === best;
          return (
            <div key={a.id} className="quiz-history-row">
              <div className="quiz-history-bar-track">
                <div
                  className={`quiz-history-bar-fill ${isBest ? "best" : ""}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="quiz-history-score">
                {a.score}/{a.total}
              </span>
              <span className="quiz-history-time">{timeAgo(a.created_at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
