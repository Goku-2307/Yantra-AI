# V5 — 2-minute demo video script

Record the **actual working app**, not a fabricated mock-up. Use Tamil in the live demo, English for judging narration, and optionally show Hindi once. Use a quiet location and a rotating demo key. Upload only the included fictional PDF or an authorized manual.

| Time | Screen action | Narration |
|---|---|---|
| 0:00–0:12 | Show default diagnosis console, visible simulation warning and voice button. | "A motor alarm gives a symptom, not an explanation. Yantra AI helps technicians understand and learn fault reasoning in their own language." |
| 0:12–0:25 | Choose Tamil and select Upload PDF / image; upload demo/synthetic_motor_guide.pdf. If OCR is still pending, state that openly. | "Document AI reads authorized reference text. For this demo we use a fictional training guide, not a manufacturer procedure." |
| 0:25–0:40 | Press Speak your problem. Speak clearly: “மோட்டார் சூடாகிறது. அதிக மின்னோட்டம் உள்ளது. என்ன காரணம் இருக்கலாம்?” | "Saaras transcribes what the technician actually reports." |
| 0:40–1:03 | Show reported text, matched words, candidate, missing evidence, suggested escalation. Play a short Bulbul audio snippet if ready; show manual passage if actually retrieved. | "The deterministic symptom matcher is separate from simulated sensors. Sarvam-105B adds an optional interpretation, Translate returns it in Tamil and Bulbul speaks it. The app never treats simulated readings as actual evidence." |
| 1:03–1:25 | Open Technician training; choose bearing case, optionally Listen to case; type or record “பேரிங் அருகில் சத்தம் கேட்கிறது.” Select bearing, inspection/noise/vibration history, and qualified review. Press Check my decisions. | "The new learning mode lets a technician practice the same reasoning: symptom family, evidence, safe next decision. Feedback is deterministic, and progress stays in the session." |
| 1:25–1:42 | Show validation panel. | "We preserved the V4 baseline and tested the refined rules. On 30 separate authored text cases, 28 matched exactly; all seven urgent reports were detected. The result is not field accuracy or actual speech recognition accuracy." |
| 1:42–2:00 | Switch Hindi then English if desired. Show README/GitHub link and final safety note. | "Yantra AI uses five Sarvam capabilities, remains useful when AI fails, and keeps API keys server-side. It is a practice and decision-support tool, never a safety certification. Our goal is to make industrial troubleshooting knowledge accessible." |

Before recording: warm the deployed server; verify key, audio, PDF extraction and all API routes. If a live call fails, show the clearly labeled deterministic fallback; do not present cached audio/extraction as live. Do not screen-record your .env file, console secrets or genuine factory records. If OCR is slow, upload prior to recording and transparently label it as a completed earlier test.
