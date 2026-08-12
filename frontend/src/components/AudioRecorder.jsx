import { useRef, useState } from "react";

export default function AudioRecorder({ onRecorded }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        const file = new File([blob], `recording-${Date.now()}.webm`, { type: "audio/webm" });
        onRecorded(file);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (err) {
      setError("Microphone access was denied or is unavailable.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    clearInterval(timerRef.current);
    setRecording(false);
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  };

  return (
    <div className="audio-recorder">
      {error && <p className="error-banner">{error}</p>}

      {!previewUrl && (
        <button
          type="button"
          className={`record-button ${recording ? "recording" : ""}`}
          onClick={recording ? stopRecording : startRecording}
        >
          <span className="record-dot" />
          {recording ? `Stop recording (${formatTime(seconds)})` : "Start recording"}
        </button>
      )}

      {previewUrl && (
        <div className="record-preview">
          <audio controls src={previewUrl} />
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setPreviewUrl(null);
              onRecorded(null);
            }}
          >
            Record again
          </button>
        </div>
      )}
    </div>
  );
}
