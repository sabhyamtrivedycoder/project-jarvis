# J.A.R.V.I.S. desktop assistant

A local Python command service paired with a TypeScript/Next.js HUD. The interface can use browser speech recognition (Chrome/Edge support varies), and speech replies use the browser's built-in speech synthesis. Commands and telemetry stay on your computer; no AI provider key or cloud connection is configured.

## Requirements

- Python 3.10 or newer
- Node.js 20.9 or newer and npm
- Optional microphone permission in a browser with Web Speech API support

## Start the backend on Windows (PowerShell)

```powershell
cd .\backend
.\setup_backend.ps1
.\start_backend.ps1
```

The backend is deliberately bound to `127.0.0.1` only. Its REST API, WebSocket, and interactive API docs are at `http://127.0.0.1:8000`, `ws://127.0.0.1:8000/ws`, and `http://127.0.0.1:8000/docs` while it is running.

## Start the HUD (second terminal)

```powershell
cd .\frontend
npm ci
npm run dev
```

Open <http://localhost:3000>. Keep the backend terminal running for desktop commands and live telemetry. The published GitHub Pages HUD can also talk to this local backend; your browser may ask to allow the page to connect to a local network service.

## Included commands

- `Hey Jarvis`
- `What time is it?` / `What's the date?`
- `System scan`
- `Search Google for ...`
- `Play ... on YouTube`
- `Open calculator`, `Open notepad`, `Open VS Code`, `Open browser`
- `Help`

App launching uses a fixed allowlist. The assistant does not execute arbitrary command-line text. Google and YouTube searches open result pages in your default browser. Broader questions receive a simple offline response; no external AI service is connected.

## Configuration

Set `NEXT_PUBLIC_JARVIS_API` before building the frontend to change the backend URL. `JARVIS_ALLOWED_ORIGINS` can override the comma-separated CORS origin list. The default allows local development and the published site origin `https://sabhyamtrivedycoder.github.io`.

## Optional Python microphone mode

The browser HUD already provides voice input. To also run a separate Python microphone loop, install the optional voice packages in the backend virtual environment and run:

```powershell
python -m pip install -r requirements-voice.txt
python local_voice.py
```

This loop only responds after it hears “Jarvis.” Speech recognition uses Google's recognition endpoint, so this optional mode needs an internet connection; the browser's text commands and local assistant commands do not require an AI key. Microphone and audio package support can vary by computer.

## Public GitHub Pages HUD

The repository includes a GitHub Actions workflow that builds the frontend as a static site and deploys it to GitHub Pages on each push to `main`. The HUD is served publicly at `https://sabhyamtrivedycoder.github.io/project-jarvis/` after the first Pages workflow succeeds.

The hosted HUD is only the web interface. To use commands, run the Python backend on your own computer using the setup above; the public page connects to `http://localhost:8000`. Other visitors will need their own local backend running to access desktop controls, and a browser may block microphone recognition unless the page is served securely (GitHub Pages uses HTTPS).
