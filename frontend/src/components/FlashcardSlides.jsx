import { useState } from "react";

export default function FlashcardSlides({ cards }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (!cards || cards.length === 0) return null;

  const card = cards[index];
  const isLast = index === cards.length - 1;
  const isFirst = index === 0;

  const goNext = () => {
    if (!isLast) {
      setIndex((i) => i + 1);
      setFlipped(false);
    }
  };

  const goPrev = () => {
    if (!isFirst) {
      setIndex((i) => i - 1);
      setFlipped(false);
    }
  };

  return (
    <div className="flashcards-wrap">
      <div className="flashcard-counter">
        {index + 1} / {cards.length}
      </div>

      <div
        className={`flashcard ${flipped ? "flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
      >
        <div className="flashcard-inner">
          <div className="flashcard-face flashcard-front">
            <span className="flashcard-label">Question</span>
            <p>{card.question}</p>
            <span className="flashcard-hint">Click to flip</span>
          </div>
          <div className="flashcard-face flashcard-back">
            <span className="flashcard-label">Answer</span>
            <p>{card.answer}</p>
            <span className="flashcard-hint">Click to flip back</span>
          </div>
        </div>
      </div>

      <div className="flashcard-nav">
        <button className="btn-secondary" onClick={goPrev} disabled={isFirst}>
          ← Previous
        </button>
        <div className="flashcard-dots">
          {cards.map((_, i) => (
            <span key={i} className={`dot ${i === index ? "active" : ""}`} />
          ))}
        </div>
        <button className="btn-secondary" onClick={goNext} disabled={isLast}>
          Next →
        </button>
      </div>
    </div>
  );
}
