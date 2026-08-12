"""
utils/transcribe.py
--------------------
Converts speech in audio/video files into text, using OpenAI's
Whisper model (runs locally on your machine - free, no API key).

NOTE: The Whisper model downloads itself (a few hundred MB) the
FIRST time you call transcribe_audio(). This happens automatically,
just give it a minute the first time.

NOTE 2: whisper/moviepy are imported INSIDE the functions below
(not at the top of the file). This means the rest of the app
(uploading pdf/text files, etc.) works fine even before you've
installed requirements-whisper.txt. You'll only get an error if
you actually try to process an audio/video file before installing it.
"""

import os

# We load the model once and reuse it (loading it every request would be slow).
# "base" is a good balance of speed vs accuracy for a student project.
# Options (slowest->fastest, best->worst accuracy): large, medium, small, base, tiny
_model = None


def get_model():
    import whisper  # imported here, not at top of file - see note above
    global _model
    if _model is None:
        _model = whisper.load_model("base")
    return _model


def extract_audio_from_video(video_path: str) -> str:
    """
    Video files (.mp4/.mov/.mkv) contain both video and audio tracks.
    Whisper only needs the audio, so we pull it out into a temporary .wav file.
    """
    from moviepy.editor import VideoFileClip  # imported here - see note above

    audio_path = video_path + ".wav"
    clip = VideoFileClip(video_path)
    clip.audio.write_audiofile(audio_path, logger=None)
    clip.close()
    return audio_path


def transcribe_audio(audio_path: str) -> str:
    """
    Runs Whisper on an audio file and returns the transcribed text.

    The extra parameters below reduce a known Whisper failure mode:
    on very short, quiet, or silent audio, Whisper can "hallucinate" -
    inventing fluent, unrelated text instead of recognizing there's
    nothing (or too little) to transcribe. These settings make it more
    conservative and more likely to admit uncertainty instead of guessing.
    """
    model = get_model()
    result = model.transcribe(
        audio_path,
        condition_on_previous_text=False,  # don't let earlier (wrong) guesses bias later ones
        no_speech_threshold=0.6,            # be more willing to decide "this is silence"
        logprob_threshold=-1.0,             # discard low-confidence guesses
        compression_ratio_threshold=2.4,    # flags repetitive/garbled hallucinated output
    )
    text = result["text"].strip()

    if not text or len(text) < 3:
        raise ValueError(
            "No clear speech was detected in this recording. Try recording again with "
            "clearer audio, less background noise, and at least 10-15 seconds of speech."
        )

    return text


def transcribe(file_path: str, file_type: str) -> str:
    """
    Dispatcher: if it's a video, extract the audio track first,
    then transcribe. If it's already audio, transcribe directly.
    """
    if file_type == "video":
        audio_path = extract_audio_from_video(file_path)
        try:
            return transcribe_audio(audio_path)
        finally:
            # clean up the temporary extracted audio file
            if os.path.exists(audio_path):
                os.remove(audio_path)

    if file_type == "audio":
        return transcribe_audio(file_path)

    raise ValueError(f"transcribe() does not support file_type='{file_type}'")