import { useState } from "react";

const STEPS = [
  {
    title: "Welcome to StudyScribe",
    body: "Upload any lecture — a PDF, document, image, audio, or video recording — and get clean, structured notes back automatically.",
  },
  {
    title: "Notes, flashcards, and quizzes",
    body: "Once notes are ready, you can generate flashcards to review and quizzes to test yourself, all from the same lecture.",
  },
  {
    title: "Organize as you go",
    body: "Use tags and folders to group lectures by subject, search your history anytime, and share notes with a read-only link when you want to.",
  },
];

export default function OnboardingTour({ onDone }) {
  const [step, setStep] = useState(0);
  const isLast = step === STEPS.length - 1;

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">
        <div className="onboarding-progress">
          {STEPS.map((_, i) => (
            <span key={i} className={`onboarding-dot ${i === step ? "active" : ""}`} />
          ))}
        </div>

        <h3 className="onboarding-title">{STEPS[step].title}</h3>
        <p className="onboarding-body">{STEPS[step].body}</p>

        <div className="onboarding-actions">
          <button className="link-button" onClick={onDone}>
            Skip
          </button>
          <button
            className="btn-primary"
            onClick={() => (isLast ? onDone() : setStep((s) => s + 1))}
          >
            {isLast ? "Get started" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
