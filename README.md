<div align="center">

# YANTRA AI

### Multilingual Industrial Diagnosis & Technician Training Copilot

**Speak the fault. Understand the cause. Learn the next step.**

Sarvam Year-End Hackathon 2026 · V5 · Learn a New Skill

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![Sarvam AI](https://img.shields.io/badge/Sarvam_AI-5_integrations-005C54)
![Tests](https://img.shields.io/badge/Tests-46_passed-2E7D32)
![Languages](https://img.shields.io/badge/Languages-English_%7C_Tamil_%7C_Hindi-475569)

[Overview](#overview) · [Features](#key-features) · [Architecture](#system-architecture) · [Results](#validation-results) · [Setup](#getting-started) · [Deployment](#deployment)

</div>

---

> **Prototype notice:** Machine telemetry and training scenarios are simulated. Reported symptoms are not confirmed measurements. Yantra AI supports learning and human decision-making; it cannot certify equipment safety or authorize repairs.

## Overview

Maintenance technicians often receive machine alarms without a clear explanation of the underlying fault. English-only technical manuals and complex diagnostic interfaces can further limit access to industrial troubleshooting knowledge.

**Yantra AI** brings industrial fault reasoning into natural-language conversations. A technician describes a machine symptom in Tamil, Hindi or English, receives tentative fault hypotheses with supporting evidence and recommended escalation, and practices the same reasoning in an interactive training environment.

| Project at a glance | |
| :--- | :--- |
| **Hackathon track** | Learn a New Skill |
| **Target users** | Maintenance technicians, apprentices and industrial training teams |
| **Supported languages** | English, தமிழ், हिन्दी |
| **Fault coverage** | 17 reported symptom families |
| **Training** | 6 fictional fault scenarios, 3 decisions per scenario |
| **Sarvam integration** | Speech-to-text, reasoning, translation, Document AI and text-to-speech |

## Key features

| Capability | What Yantra AI delivers |
| :--- | :--- |
| **Voice-first fault assessment** | Record or upload a short audio observation; alternatively type a symptom. |
| **Explainable diagnosis** | Display matched symptoms, tentative fault causes, missing evidence and safe next steps. |
| **Deterministic Python fault tree** | Rank candidate faults using explicitly labeled simulated sensor thresholds, including temperature, current, vibration and RPM. |
| **Manual-grounded interpretation** | Extract text from authorized PDFs or images and show relevant numbered passages with validated citation IDs. |
| **Technician training** | Listen to a fictional case, describe it, select the likely symptom family, required evidence and safest next action; receive deterministic feedback. |
| **Graceful fallback** | Typed observations, simulated diagnostics and practice quizzes remain usable when Sarvam services are unavailable, after app assets have loaded. |
| **Transparent validation** | Inspect baseline, follow-up text challenge results and external dataset provenance. |

## How it works

| Step | Technician experience |
| :---: | :--- |
| **01** | Select English, Tamil or Hindi and speak or type the observed problem. |
| **02** | Review the transcript and matched symptom families. |
| **03** | Understand the possible cause, evidence still needed and conservative recommended action. |
| **04** | Provide an authorized manual excerpt when useful; optionally receive a contextual explanation and spoken response. |
| **05** | Enter training mode, practice a fictional fault and review feedback. |

The reported-symptom assessment remains separate from simulated machine telemetry. Recognized urgent hazards receive conservative escalation advice without waiting for a language-model explanation.

## System architecture

```mermaid
flowchart TD
    V["Technician voice"] --> STT["Saaras v4 · STT"]
    T["Typed observation"] --> OBS["Reported symptom matcher"]
    STT --> OBS
    OBS --> H{"Recognized urgent hazard?"}
    H -->|Yes| SAFE["Conservative escalation"]
    H -->|No| R["Tentative fault families + evidence needed"]
    R --> OUT["Reported assessment"]
    SAFE --> OUT

    DOC["Authorized manual"] --> OCR["Sarvam Document AI"]
    OCR --> P["Relevant numbered passages"]
    P --> AI["Optional Sarvam-105B explanation"]
    R --> AI
    AI --> C["Citation ID validation"]
    C --> TR["Sarvam Translate · Mayura"]
    TR --> OUT
    OUT --> TTS["Bulbul v3 · spoken response"]

    SIM["Simulated sensor readings"] --> FT["Python deterministic fault tree"]
    FT --> DASH["Separate sensor dashboard"]

    CASE["Fictional training case"] --> QUIZ["Three-decision rubric"]
    QUIZ --> FB["Feedback + session progress"]

    classDef sarvam fill:#e0f2ec,stroke:#005c54,color:#163b37;
    classDef decision fill:#fff2df,stroke:#8a4800,color:#513004;
    class STT,OCR,AI,TR,TTS sarvam;
    class H,SAFE decision;
```

### Sarvam AI integrations

| Product | Purpose | Live smoke test |
| :--- | :--- | :---: |
| **Saaras v4** | Transcribe multilingual technician audio using domain keyterms | Passed |
| **Sarvam-105B** | Generate optional uncertainty-aware contextual explanations | Passed |
| **Mayura v1** | Translate complaints and responses across supported languages | Passed |
| **Document AI** | Extract text from authorized PDF/image uploads | Passed |
| **Bulbul v3** | Generate local-language spoken responses and training narration | Passed |

Live server-side smoke calls succeeded on 25 December 2026. These included a synthetic English STT sample, Tamil audio generation, fictional PDF extraction, and a Tamil explanation with translation and a validated citation ID. This is integration verification, not a quality benchmark or a live-browser microphone test.

[API documentation](https://docs.sarvam.ai/) · [Verification details](UI_QA.md)

## Technician training

Training mode helps learners practice three distinct decisions rather than simply receive AI-generated answers.

| Decision | Learning objective |
| :--- | :--- |
| **Symptom recognition** | Identify a plausible fault family from the reported symptoms. |
| **Evidence selection** | Recognize which observations or records are still needed. |
| **Safe response** | Choose an appropriate conservative escalation or review. |

Each of the six fictional cases is available in all three languages. Learners can listen, speak or type their observations and receive immediate rubric-based feedback. Progress is tracked for the current session only; practice scores are not professional qualifications.

## Validation results

### Text-based symptom-family matching

| Evaluation | Exact matches | Micro-F1 | Urgent reports detected |
| :--- | ---: | ---: | ---: |
| V4 frozen development baseline | 52/60 (86.7%) | 93.85% | 6/9 |
| V5 development challenge after fixes | **59/60 (98.3%)** | **99.25%** | 9/9 |
| V5 separate follow-up challenge | **28/30 (93.3%)** | **95.52%** | 7/7 |

The separate follow-up contained **zero false urgent flags** and three missed category labels across two examples. The benchmark retains those misses for transparency.

| Additional verification | Result |
| :--- | :--- |
| Automated Python tests | 46/46 passed |
| Python/JavaScript parity | 90 text examples and 6 training rubrics matched |
| Desktop and mobile layout | 360px iframe checked in English, Tamil and Hindi |
| Live Sarvam integrations | 5/5 server-side smoke tests passed |

**Interpretation:** Both challenge sets are authored text examples, not independently collected speech or factory data. The development set was used to refine the matcher. The separate 30-case follow-up was authored after those refinements and was not used for further tuning. These figures do not establish real-world accuracy or hazard recall.

### Research datasets

| Dataset | Included data | Role |
| :--- | :--- | :--- |
| [UCI AI4I 2020](https://doi.org/10.24432/C5HS5C) | 10,000 synthetic records; 339 labeled machine failures | Research reference and integrity inspection |
| [Zenodo induction motor startup currents](https://doi.org/10.5281/zenodo.17048028) | 43 processed raw waveform CSVs across four conditions | Experimental data reference and integrity inspection |
| Yantra AI authored examples | 55 regression, 60 development and 30 follow-up text cases | Reproducible symptom-matcher evaluation |

The external datasets are CC BY 4.0 with attribution preserved. No model has been trained on these datasets, and they are not represented as real-time dashboard inputs.

[Full benchmark methodology and failure cases](BENCHMARK.md) · [Dataset sources and licenses](datasets/README.md)

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Reasoning | Deterministic sensor fault tree and symptom-family matcher; optional Sarvam-105B interpretation |
| API communication | Server-side Sarvam REST, HTTPX; SDK included for STT smoke test |
| Quota controls | SQLite-backed request counters |
| Testing | Python unittest, mocked HTTP contracts, optional Node.js parity checks |
| Deployment | GitHub Actions CI, Render configuration |

## Getting started

### Prerequisites

- Python 3.10 or later (CI uses Python 3.12).
- A Sarvam AI API key for voice, translation, reasoning and document features.
- No frontend framework, Node.js runtime or build step is required to run the app.

### Windows (Command Prompt)

Open CMD inside the cloned or extracted project directory.

```cmd
python -m venv .venv
.venv\Scripts\activate.bat
python -m pip install -r requirements.txt
```

If the project has no local `.env` file, create it from the template:

```cmd
copy .env.example .env
notepad .env
```

Set your own key inside the environment file:

```env
SARVAM_API_KEY=your_actual_api_key
YANTRA_DAILY_CALL_CAP=100
YANTRA_IP_CALLS_PER_MINUTE=20
YANTRA_QUOTA_DB=.runtime/quota.sqlite3
```

Start the server:

```cmd
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000**. Use Ctrl+C to stop. After first-time setup, `start.bat` also launches the app using the local virtual environment.

### Linux / macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp -n .env.example .env
# Edit .env locally and set SARVAM_API_KEY.
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

> Keep `.env` private. Never commit it or expose the key in source code, screenshots, or screen recordings. Rotate a key if it has previously been exposed.

## Two-minute demo

1. Select Tamil and press **Speak your problem**. Describe an overheating or noisy motor.
2. Show the transcript, tentative fault family, missing evidence and safe recommended action.
3. Upload the included [fictional motor guide](demo/synthetic_motor_guide.pdf) or paste an authorized excerpt; inspect any relevant cited passage.
4. Open **Technician training** and complete one fictional scenario.
5. Show the score and learning feedback, then open **Validation** to explain the benchmark results.

[Full demo video script](DEMO_VIDEO.md) · [Hackathon submission kit](SUBMISSION.md)

## Reproduce the tests

From the project root:

```bash
python -m unittest discover -s tests -v
python scripts/benchmark.py
```

Optional browser-fallback syntax and parity checks (require Node.js):

```bash
node --check dist/app.js
node --check dist/i18n.js
node --check dist/training.js
python scripts/check_browser_matcher.py
```

With a configured key, run the live STT SDK sample:

```bash
python sarvam_stt_demo.py
```

The benchmark and automated regression tests do not consume live API credits. The SDK smoke sample makes a real Sarvam call.

## Project structure

```text
Yantra_AI_V5/
├── backend/
│   ├── main.py                # FastAPI endpoints
│   ├── fault_engine.py        # Simulated sensor fault-tree scoring
│   ├── observation.py         # Reported symptom matching
│   ├── training.py            # Deterministic training rubric
│   ├── manual.py              # Passage retrieval and citations
│   ├── sarvam.py              # Server-side API integrations
│   └── quota.py               # Request limits
├── dist/                      # Multilingual dashboard and practice UI
├── datasets/                  # Public data, test cases and results
├── scripts/                   # Benchmark and parity scripts
├── tests/                     # Automated regression tests
├── demo/                      # Fictional sample guide
├── .github/workflows/         # GitHub Actions CI
├── .env.example
├── requirements.txt
├── render.yaml
└── start.bat
```

## Deployment

The full application must be hosted as a **Python web service** for live Sarvam features. Hosting the static frontend alone does not provide the backend.

1. Push the project to a GitHub repository without `.env`.
2. Create a Render web service connected to that repository.
3. Add `SARVAM_API_KEY` as a private server environment variable.

| Render setting | Value |
| :--- | :--- |
| Runtime | Python |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1` |
| Health check | `/api/status` |

**Deployment status:** Configuration is prepared; a public V5 service still needs to be deployed and verified. Set conservative request caps and provider credit limits before sharing a public link.

[Deployment guide](DEPLOY.md)

## Safety, privacy and limitations

- Voice or typed reporting is an unverified observation. The keyword matcher has limited ambiguity and morphology handling; urgent symptoms may be missed.
- Simulated sensor scores are rule matches, not calibrated fault probabilities. No automatic repair or machine actuation is performed.
- AI explanations and OCR-derived content can be incorrect. Citation IDs are validated, but they do not guarantee semantic correctness. Qualified personnel must review the results.
- Only submit audio and documents you are authorized to share with Sarvam. Keep credentials server-side. Training and diagnosis history are session-only.
- Real equipment testing, noisy multilingual voice evaluation, independent field validation, actual phone microphone testing and a complete accessibility audit remain pending. Follow site safety procedures regardless of the app's recommendation.

---

<div align="center">

**Built for the Sarvam Year-End Hackathon 2026**

*Making industrial troubleshooting knowledge accessible, explainable and learnable.*

[Hackathon](https://www.sarvam.ai/year-end-hackathon) · [Sarvam AI Docs](https://docs.sarvam.ai/)

</div>
