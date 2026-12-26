# Deployment and final judge handoff

The application is plain HTML/CSS/JS and a FastAPI server. Deploying only dist/ gives a simulation/training demo but **not** live Sarvam voice or Document AI. For judging, deploy the whole Python app on an HTTPS Python web service.

## 1. Public GitHub repository (Windows CMD)

Create an empty public repository called `yantra-ai` in your GitHub account. Do not add a README using GitHub if pushing this prepared repository.

In the extracted project directory:

```bat
git init
git add .
git status --short
git check-ignore .env
git commit -m "Yantra AI V5: multilingual technician training and validation"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/yantra-ai.git
git push -u origin main
```

Before committing, inspect the staged list: .env, .runtime, .venv must not be included. The included datasets are CC BY 4.0 with source attribution preserved; the original rotor ZIP is an external research artifact, not executable project code. Do not publish any private manuals or recorded worker audio. GitHub Actions tests run automatically.

## 2. Deploy to Render

Open https://dashboard.render.com/ and create a new Python Web Service from the GitHub repo (or use the included render.yaml Blueprint).

| Setting | Value |
|---|---|
| Runtime | Python |
| Build | pip install -r requirements.txt |
| Start | uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1 |
| Health check | /api/status |
| Python version | 3.12 (see .python-version or set PYTHON_VERSION) |
| Environment | SARVAM_API_KEY (rotate exposed key and enter privately) |
| Quotas | YANTRA_DAILY_CALL_CAP=100; YANTRA_IP_CALLS_PER_MINUTE=20 |

Render's [FastAPI guide](https://render.com/docs/deploy-fastapi) describes the repo-to-web-service flow. Choose a plan deliberately; free services can sleep, have transient disk, and cold-start delays. Confirm hosting costs before selecting a paid plan. Enter the key in Render's environment settings, not in GitHub or any browser script.

The included SQLite quotas limit attempted upstream calls, including polls and errors, not rupees/credits, and reset at midnight IST. Free ephemeral disk may lose quota state on a restart. For a public unlimited-audience service, add durable quotas, authentication, abuse monitoring and provider credit limits first. Use a low-value rotated demo key, restrict the provider budget and shut down live APIs after judging. Do not advertise an unrestricted public credential-backed API without these protections. If you need a judge-only live demo, use the host's appropriate access restrictions and provide judges the access details privately.

## 3. Verify BEFORE submitting

- Open the actual https://...onrender.com URL on a different browser/device; wait for cold start.
- /api/status reports `sarvam: true` and `simulated: true`; configured is not proof of a working key.
- Record/submit Tamil, then play the reply. Confirm actual transcript, no unrelated demo evidence, and correct MIME.
- Try Hindi voice and training case TTS; verify English too.
- Upload demo/synthetic_motor_guide.pdf, confirm real extracted text, then ask an overheating or bearing question and inspect passage citations.
- Try normal and urgent observations, quit/reload and check training progress is reset.
- Confirm the app can render with an absent key and that live steps report a useful error.
- Capture screenshots and actual 2-minute demo. Add links to README, submission form and leaderboard update.
- Track credits. Keep the server up throughout judging if possible; know your plan's behavior.

## Status

Prepared and tested source, CI workflow and Render blueprint are included. Public GitHub push and actual Render deployment require the owner's accounts. No public V5 URL has been created in this workspace. Do not submit the old private static preview as a complete live system.
