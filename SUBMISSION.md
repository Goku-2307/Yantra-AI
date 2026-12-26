# Sarvam Year-End Hackathon submission kit

## Project name
Yantra AI — Industrial Diagnosis & Technician Training Copilot

## Recommended main track
Learn a New Skill: the app is an interactive tutor for evidence-based maintenance reasoning in local languages. The official hackathon lists that track for learning/practice apps; confirm current form/Discord terms before registering.

## Short description (copy into your submission)
Yantra AI helps maintenance technicians learn to recognize industrial fault symptoms, distinguish hypotheses from evidence, and choose conservative next actions in Tamil, Hindi and English. A technician speaks a problem, sees a transparent reported-symptom assessment and separate simulated fault tree, then learns with voice-enabled practice cases and deterministic feedback. Saaras transcribes speech, Sarvam-105B explains uncertainty, Translate crosses language boundaries, Document AI retrieves authorized reference content, and Bulbul speaks the response. This is a decision-support prototype, not a certified diagnostic or repair system.

## Three differentiators
1. **Voice-first for the shop floor.** The main interaction is speech in a familiar language, not typing English technical terms.
2. **Evidence separation and traceability.** The deterministic engine and voice assessment are separate. Every recognized report shows reported words, possible cause, missing evidence, and next step. Critical warnings are conservative and do not depend on an LLM.
3. **Learn by doing.** Six practice cases, spoken/typed descriptions, a three-decision rubric and session progress. No AI-issued competence certificate.

## Evidence you can show
- 46 automated Python tests (as of release candidate; rerun before submitting).
- 60-case authored development challenge: 52/60 exact before, 59/60 after.
- 30-case separate authored follow-up: 28/30 exact; 95.52% category micro-F1; 7/7 urgent examples detected, zero false urgent flags in that small set.
- These are synthetic typed examples, not industrial accuracy or STT benchmarks. The app shows misses and limitations.
- Two attributed public datasets: 10,000 synthetic AI4I records and 43 processed experimental current recordings (not training data).

## Links and screenshots to add after deployment
- GitHub repository: [paste final public URL]
- Live Python app: [paste final HTTPS Render URL]
- Actual recorded demo: [paste video URL]
- Screenshots: diagnosis chain, Tamil training case, validation panel, grounded manual passages.

## Submission checklist
- [ ] Push source and CI passes; secret excluded and exposed key rotated.
- [ ] Working public HTTPS FastAPI URL and live voice verified on another device.
- [ ] Real Tamil demo video recorded (2 minutes); do not expose secret.
- [ ] Submit under Learn a New Skill if eligible and appropriate.
- [ ] Post honest leaderboard update with repository and demo; verify the latest scoring rules.
- [ ] Submit useful Sarvam API product feedback (e.g., browser MIME parameters and localized technical terms).
- [ ] Ask 2–3 classmates to attempt a training case and report usability issues. Do not invent tester results.
- [ ] Submit by the official deadline; FAQ lists midnight IST at the start of December 30, 2026 (December 29 is the last full day).

## Draft build-progress post (edit and publish yourself)
Building Yantra AI for Sarvam's Year-End Hackathon: a multilingual copilot that helps technicians practice fault reasoning in Tamil, Hindi and English. Today I added voice-enabled training, a visible evidence chain, and reproducible validation. The first challenge exposed missed burning-smell phrases and a Tamil negation issue; the improved rules now match 59/60 development examples exactly, while a separate 30-case authored challenge matches 28/30. These are text tests, not a factory accuracy claim. Next: live Tamil recording, deployment and user testing. #SarvamAI #YearEndHackathon
