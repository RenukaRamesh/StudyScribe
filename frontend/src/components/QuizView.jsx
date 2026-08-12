import { useState } from "react";

export default function QuizView({ questions, onFinish }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!questions || questions.length === 0) return null;

  const q = questions[index];
  const isLast = index === questions.length - 1;

  const handleSelect = (optionIndex) => {
    if (selected !== null) return;
    setSelected(optionIndex);
    if (optionIndex === q.correct_index) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (isLast) {
      const finalScore = score + (selected === q.correct_index ? 0 : 0); // score already updated via handleSelect
      setFinished(true);
      if (onFinish) onFinish(score, questions.length);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="quiz-wrap quiz-results">
        <h3>Quiz complete!</h3>
        <p className="quiz-score">
          You scored {score} / {questions.length}
        </p>
        <button className="btn-primary" onClick={handleRestart}>
          Retake quiz
        </button>
      </div>
    );
  }

  return (
    <div className="quiz-wrap">
      <div className="flashcard-counter">
        Question {index + 1} / {questions.length}
      </div>

      <p className="quiz-question">{q.question}</p>

      <div className="quiz-options">
        {q.options.map((option, i) => {
          let cls = "quiz-option";
          if (selected !== null) {
            if (i === q.correct_index) cls += " correct";
            else if (i === selected) cls += " incorrect";
          }
          return (
            <button key={i} className={cls} onClick={() => handleSelect(i)}>
              {option}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <button className="btn-primary" onClick={handleNext}>
          {isLast ? "See results" : "Next question →"}
        </button>
      )}
    </div>
  );
}
