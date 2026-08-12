export default function LandingScreen({ onGetStarted }) {
  return (
    <div className="landing-shell">
      <div className="landing-content">
        <span className="app-logo landing-logo">StudyScribe</span>
        <h1 className="landing-headline">
          Turn any lecture into clean, structured notes.
        </h1>
        <p className="landing-subhead">
          Upload a PDF, document, or a recording of the class. StudyScribe pulls
          out the text, transcribes the speech, and hands you back organized,
          readable study notes in seconds.
        </p>

        <div className="landing-steps">
          <div className="landing-step">
            <span className="landing-step-num">1</span>
            <span>Upload your lecture (PDF, DOCX, audio, or video)</span>
          </div>
          <div className="landing-step">
            <span className="landing-step-num">2</span>
            <span>We extract and transcribe the content automatically</span>
          </div>
          <div className="landing-step">
            <span className="landing-step-num">3</span>
            <span>Get structured notes, flashcards, and a quiz to revise with</span>
          </div>
        </div>

        <button className="btn-primary landing-cta" onClick={onGetStarted}>
          Get started
        </button>
      </div>
    </div>
  );
}
