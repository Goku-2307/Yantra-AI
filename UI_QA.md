# Yantra AI V3 — UI verification

## Staged changes
1. Light industrial design system. Bundled locally licensed Noto Sans, Noto Sans Tamil, Noto Sans Devanagari; no font service or build step.
2. Decision-first layout: status, likely cause, measured evidence against limits, recommended action. Scenario controls follow the diagnosis; the mobile voice action and navigation stay visible.
3. Localized state and controls with the existing fault-tree result. Candidate scores remain rule matches, not probabilities.
4. Voice progress, recording status, recoverable errors and offline simulation. The unchanged FastAPI/Sarvam integrations remain server-side.
5. Regression tests and browser inspection.

## Verified
- 22 existing Python tests plus 4 UI contract tests; JS syntax checks.
- All 47 prior HTML IDs retained, no duplicates or missing literal JS element references. Backend, sensor dataset and browser fault-tree calculation unchanged from V2.
- Chrome desktop preview: default overload, normal-operation result, Tamil/Hindi language selection, history, synthetic manual passage, offline voice fallback and a 3px visible keyboard focus outline.
- Actual 360 CSS-pixel iframe preview (345px content with browser scrollbar): English, Tamil, Hindi each had matching document client and scroll widths; all measured visible buttons, selects, sliders, file-upload controls and mobile navigation targets were at least 48px high; body font was 16px. Primary voice button was 54px in English/Hindi and approximately 73px in Tamil. The table scrolls inside its own container. Checked layout with long Tamil text and revised the scenario selector to use the full mobile width.
- Calculated contrast for representative text/background palette pairs is at least 4.5:1. Focus styling and reduced-motion media query are present.

## Not certified / manual checks still required
- The hosted static preview cannot run the Python backend or Sarvam live services. Live speech recording, transcription, AI explanation, translation, document extraction and audio playback require a deployed/local API with a genuine server-side key; no live calls made.
- Chrome iframe inspection is not physical device testing. Check Android/iOS Safari/Chrome, actual bright/dim factory conditions, screen-reader navigation, keyboard and zoom behavior; conduct a full WCAG AA audit (representative contrast checks are not certification).
- Time-to-understanding is a design goal, not a measured ten-second usability result. On a small phone, scroll downward for the evidence and recommended action; longer Tamil content requires more vertical room.
- No industrial safety or diagnostic-accuracy validation. Data, thresholds, history and scores are illustrative.

For an end-to-end test, launch the FastAPI service as described in README.md. Choose Tamil, select the motor overload scenario, speak a short observation, check the displayed five stages and source labels, then listen to the report. Repeat with an absent/invalid key and with an authorized manual PDF in a different language. The deterministic result must remain visible in every failure case.


## V4 update — reported symptom workflow (25 Dec 2026)

- 38 Python regression tests passed, including 55 authored multilingual symptom cases tested as subtests. Five browser-side JS keyword/negation checks and JS syntax passed.
- Live FastAPI speech endpoint with real WebM and parameterized browser MIME type returned HTTP 200 and correct synthetic sample transcript in the preceding patch.
- Live Sarvam-105B call for the out-of-catalog report "The pump discharge pressure pulsates unexpectedly while running" returned HTTP 200 with an uncertain subsystem interpretation and qualified-maintenance recommendation. A second live Tamil startup/noise observation returned categories and a Tamil AI explanation. Live Bulbul English TTS returned HTTP 200 with a valid 180,678-byte RIFF/WAV.
- No live microphone or new visual/physical mobile assessment: the remote browser's local server preview could not access the intended port (HTTP 401). Existing V3 layout is retained, responsive observation panel added; test locally on desktop/360px and in all three languages.
- Research data: downloaded two original CC BY 4.0 public datasets, verified ZIP checks and attribution, and added a separate authored test dataset. No model has been trained; no industrial diagnostic-accuracy or safety certification.
- Use the voice or typed assessment independent of demo telemetry; urgent reports do not use AI for immediate safety advice. Unknown or ambiguous reports require clarification and qualified assessment.

## V5 verification — 25 Dec 2026

- V4 sensor thresholds, weighted engine and existing IDs retained. Extended reported-symptom phrase matching conservatively; no change to sensor scoring.
- New causal chain, six practice cases and deterministic rubric with API and browser fallback; localized case labels, controls and assessment feedback in English, Tamil and Hindi. No training score implies competence.
- 46 Python tests passed; three JavaScript syntax checks passed. Browser static preview displayed the benchmark, graded a correct practice answer 3/3, moved to the next case and preserved session progress, and displayed an urgent voice-text chain separate from simulated telemetry. Practice symptom matching worked without an API key.
- Chrome desktop content width 1,348 px; matching client/scroll widths. A 360 CSS-pixel iframe (345 px content) had equal client and scroll widths in all three languages; 16 px body text; measured main voice button, mobile navigation and training buttons/selects/choice targets at least 48 px high. Hindi quiz correctly showed localized 3/3 response. Visually inspected the Hindi quiz at 360 px. The light palette, focus and reduced-motion rules remain.
- This was a static browser preview with mocked/local behavior, not a live browser microphone or FastAPI network test. Backend routes were tested independently. Actual phone/device, screen reader, full WCAG AA audit, physical voice recording and timed technician usability still need user verification. Factory deployment is not certified.

### V5 live Sarvam smoke tests (server-side)

Using the previously configured test key privately and the synthetic inputs:
- Saaras v4: HTTP 200; exact English sample transcript "The motor is overheating and vibrating more than usual."
- Bulbul v3 (Tamil): HTTP 200; valid RIFF audio, 139,282 decoded bytes.
- Document AI: HTTP 200 pending then completed; 1,008 extracted characters from the included fictional one-page PDF, bearing text present.
- Sarvam-105B + Translate: HTTP 200; Tamil typed observation, 296-character localized optional explanation, citation P1 validated against the supplied fictional excerpt. Simulated severity remained Normal while reported observation status was Review, confirming separation. No API error.
- Python-browser parity: all 90 current challenge/follow-up report classifications and six correct practice rubrics matched between Python and JS.

These are real upstream smoke calls to all five integrations (not a quality benchmark or browser end-to-end test). The physical microphone, noisy Tamil/Hindi recordings, full Document-AI-to-live-browser path, and deployment on a public service are still unverified. No secret is included in the package.
