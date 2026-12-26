# Yantra AI V5 — Industrial Diagnosis & Technician Training Copilot

**Speak a fault. See the evidence. Learn the safe next decision.**

Yantra AI is a multilingual, voice-first industrial maintenance **decision-support and training prototype** for the Sarvam Year-End Hackathon. A technician can describe an equipment symptom in Tamil, Hindi or English; the app identifies possible fault families, shows what is known and what still needs verification, and recommends conservative escalation. A separate practice mode teaches symptom recognition, evidence selection and safe responses.

**Suggested submission track: Learn a New Skill.** The primary skill is reasoning from observations to hypotheses and evidence, not operating or repairing machinery. Verify submission rules at [the hackathon page](https://www.sarvam.ai/year-end-hackathon) and [FAQ](https://www.sarvam.ai/year-end-hackathon/faq).

> All telemetry and machine scenarios are simulated. Actual voice is an unverified observation, not measured evidence. Practice scores are not qualifications. The software cannot certify machine safety.

## Quick start — Windows Command Prompt (CMD)

1. Extract the ZIP, open the extracted Yantra_AI_V5 directory, and open CMD there.
2. Run:

```bat
python -m venv .venv
.venv\Scripts\activate.bat
pip install -r requirements.txt
copy .env.example .env
notepad .env
```

Only run the copy command if .env does not already exist. Set SARVAM_API_KEY to your own current key and save in Notepad. Never commit .env or show it in a screen recording. If an old key was shared in chat, rotate it before public deployment.

```bat
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000**. Press Ctrl+C to stop. After first setup, `start.bat` starts the app using the project's virtual environment.

Linux/macOS: create and activate the venv with `python3 -m venv .venv && source .venv/bin/activate`, use `cp .env.example .env`, then the same install/start commands. Python 3.10+ required; CI uses 3.12. No Node runtime, framework, or build step is needed to run the frontend. Node is optional for JS syntax checks.

## Judge's two-minute path

1. Choose **Tamil**. Press **Speak your problem** and describe a motor fault. The live flow uses Saaras, deterministic reporting, optional Sarvam reasoning and translation, and Bulbul audio.
2. Read the chain: reported words → possible cause → missing evidence → recommended action. The separate simulated sensor diagnosis is visibly labeled. Try an unknown report or a hazard to see uncertainty and conservative escalation.
3. Open **Technician training**, choose a case, listen to it, describe it in your own words, check reported terms, and choose the symptom family, supporting evidence and safe response. Feedback and completion are deterministic, independent from the actual diagnosis.
4. Open **Validation** to inspect benchmark counts and public dataset provenance.

See [DEMO_VIDEO.md](DEMO_VIDEO.md), [SUBMISSION.md](SUBMISSION.md), [BENCHMARK.md](BENCHMARK.md) and [DEPLOY.md](DEPLOY.md).

## What's in V5

| Feature | Behavior |
|---|---|
| Voice diagnosis | Record/upload short audio up to 30 s; typed reports work without AI. 17 multilingual symptom families; optional contextual interpretation of out-of-catalog reports. |
| Traceable hypothesis | Reported or translated matched terms, tentative cause, missing evidence, recommended safe escalation. No invented readings. |
| Python fault tree | Unchanged V4 simulated thresholds and weighted rule rankings; JavaScript local fallback. |
| Training | Six fictional cases in English, Tamil and Hindi; TTS case playback, optional spoken practice via STT, typed fallback, three-decision rubric, immediate feedback, session-only progress. No AI grading and no operational instructions. |
| Document grounding | Upload authorized PDF/image (5 pages, 5 MB) or paste excerpts; original numbered passages and validated citation IDs. No semantic retrieval guarantee. |
| Validation | Frozen baseline, post-fix development challenge, separate authored follow-up challenge, external dataset inspection and reproducible results. |
| Privacy | Sarvam key only on server; audio/docs sent to Sarvam on request; session history not persisted; API quota controls. |

## Architecture

```mermaid
flowchart TD
  V[Voice report Tamil Hindi English] --> S[Saaras v4 STT]
  S --> O[Reported symptom matcher]
  T[Typed observation] --> O
  O --> H{Urgent reported hazard?}
  H -->|Yes| SAFE[Conservative escalation]
  H -->|No| R[Hypotheses and evidence to request]
  D[Authorized manual] --> OCR[Sarvam Document AI]
  OCR --> P[Relevant numbered passages]
  R --> A[Sarvam-105B optional interpretation]
  P --> A
  A --> C[Validate citation IDs]
  C --> TR[Sarvam Translate]
  TR --> B[Bulbul audio]
  F[Simulated telemetry] --> PY[Deterministic Python fault tree]
  PY --> UI[Separate sensor dashboard]
  R --> UI
  SAFE --> UI
  TR --> UI
  PRA[Training scenario and practice voice] --> Q[Deterministic three-decision rubric]
  Q --> FB[Feedback and session progress]
  BENCH[Offline benchmark] --> VAL[Validation panel]
```

| Sarvam product | Purpose |
|---|---|
| Saaras v4 | Short speech transcription including domain keyterms; browser codec MIME normalized before REST upload |
| Sarvam-105B | Optional uncertainty-aware explanation; v1 chat JSON format; no modification of rule scores |
| Mayura v1 Translate | English intermediary; split long input; Tamil/Hindi explanation |
| Document AI | Multipart parse, poll job and extract structured text |
| Bulbul v3 | Local-language report and practice case audio |

Official docs: [Sarvam API](https://docs.sarvam.ai/) · [Document parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) · [REST TTS](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api).

## Test and evaluate

```bash
python -m unittest discover -s tests -v
python scripts/benchmark.py
node --check dist/app.js
node --check dist/i18n.js
node --check dist/training.js
python scripts/check_browser_matcher.py
```

The project includes GitHub Actions CI. `sarvam_stt_demo.py` makes a standalone SDK STT smoke call using `demo_observation.wav` (synthetic English sample, not factory data); run `python sarvam_stt_demo.py` after configuring your key. Use the included `demo/synthetic_motor_guide.pdf` for authorized test uploads; it is an original fictional reference, not an OEM manual. The benchmark runs offline using only the standard library. Tests use mock HTTP where appropriate and do not consume API credits.

## Public datasets and evaluation

- AI4I 2020, UCI: 10,000 synthetic records, 339 machine failures; no motor vibration/current fields.
- Experimental induction motor startup currents, Zenodo: 43 processed raw recording CSVs spanning four labeled conditions. The original published archive and license attribution are included.
- 55 V4 authored regression cases, 60 V5 development challenge cases (baseline and post-fix), 30 separate authored follow-up challenge cases.
- No model has been trained on these datasets. Reproducible metrics evaluate text category matching, not real STT accuracy, field fault accuracy or technician competency. See [BENCHMARK.md](BENCHMARK.md), [datasets/README.md](datasets/README.md).

## Deployment / GitHub

See [DEPLOY.md](DEPLOY.md) for full Windows/GitHub and Render instructions. The project is prepared for deployment, not currently published as a V5 FastAPI service. The older private browser preview is not a substitute for a working public link.

## Limitations

- Voice matching is keyword-based, with limited morphology, ambiguity and negation handling; hazards can be missed. Always follow site emergency procedures for suspected hazards, even if the UI does not flag them.
- Machine alerts and weighted scores reflect simulated rules, not calibrated probability or production performance. The public datasets are research references, not model training.
- Sarvam AI can misinterpret speech or manuals. All hypotheses require qualified review. The generated interpretation is optional; no operating/repair instructions or actuation.
- If a Sarvam step fails or a key is absent, typed reporting and local simulation/quiz remain available. Fresh offline page loads still need the app assets served; there is no service worker.
- Document OCR can return incomplete text, citations only prove that an ID was retrieved, and errors must be reviewed against original documents. Consume only authorized inputs.
- Chrome desktop and 360px iframe preview tested; physical mic, factory noise/lighting, screen reader/full WCAG audit and field validation remain pending. See [UI_QA.md](UI_QA.md).

### Live smoke test status

On 25 Dec 2026, V5 real upstream smoke calls succeeded: English Saaras STT (synthetic WAV), Tamil Bulbul WAV, Document AI extraction of the included fictional PDF, and Tamil Sarvam-105B explanation with translation and valid P1 citation from a supplied fictional excerpt. These tests used the server-side integration with the previous private key; your key/credits and browser recording must be tested on your own deployment. Details: [UI_QA.md](UI_QA.md).
#   Y a n t r a - A I  
 