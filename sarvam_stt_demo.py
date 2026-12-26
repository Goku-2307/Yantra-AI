"""One real Sarvam STT request. Usage: python sarvam_stt_demo.py [audio.wav]."""
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from sarvamai import SarvamAI

def main():
    root = Path(__file__).resolve().parent
    load_dotenv(root / ".env")
    key = os.getenv("SARVAM_API_KEY")
    if not key:
        sys.exit("Set SARVAM_API_KEY in your local .env file first.")

    audio = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "demo_observation.wav"
    if not audio.is_file() or audio.stat().st_size == 0:
        sys.exit("Provide a non-empty audio file of 30 seconds or less.")

    try:
        client = SarvamAI(api_subscription_key=key, timeout=30)
        with audio.open("rb") as f:
            result = client.speech_to_text.transcribe(
                file=f, model="saaras:v4", mode="transcribe",
                request_options={"max_retries": 0},
            )
        print("Transcript:", result.transcript)
    except Exception as exc:
        # SDK exception text may contain request metadata; never display the key.
        message = str(exc).replace(key, "[REDACTED]")
        print(f"Speech-to-text failed ({type(exc).__name__}): {message}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
