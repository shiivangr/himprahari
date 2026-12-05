# HimPrahari

HimPrahari is a Himalayan community climate awareness dashboard. It presents sample mountain conditions, early-warning scenarios, road updates, village status, and sensor readings in one place. Climate and community values are bundled demo data; they are not live observations or official alerts.

## Demo

The dashboard works offline with the sample records in `frontend/src/data/demo_data.json`. It labels all sample conditions and warnings as simulated. The public static demo does not query weather, warning, road, or sensor services.

The backend panel uses the Graftcode SDK to request `healthCheck()` and `getProjectInfo()` from the Python service when a local Gateway is configured. The hosted static demo has no public Gateway configured, so it shows demo mode instead of trying to connect to a visitor's `localhost`.

## Features

- Climate indicator cards and a six-step precipitation scenario.
- Simulated warning scenarios with an explicit demo label.
- Sample road, village, sensor, and community advisory records.
- Graftcode backend health and project information in local development.
- Responsive dashboard with clear offline and demo states.

## Architecture

```mermaid
flowchart LR
  UI[React and Vite dashboard]
  Data[Bundled demo_data.json]
  SDK[Graftcode JavaScript SDK]
  Gateway[Graftcode Gateway over WebSocket]
  Service[Python HimPrahariService]

  UI --> Data
  UI --> SDK
  SDK -->|healthCheck and getProjectInfo| Gateway
  Gateway --> Service
```

The frontend reads sample climate and community cards directly from its bundled JSON fixture. The Python service also exposes methods for returning that local sample data. The browser does not use a REST API for Python calls.

## Run locally

Use Node.js 20.19+ and npm. The sample dashboard can run without Graftcode Gateway. Start Gateway only if you want to see a live backend connection status.

### 1. Start Graftcode Gateway (optional)

From the repository root, run this in one PowerShell terminal:

```powershell
gg.exe --modules .\backend\ --port 8080 --httpPort 8081
```

The frontend connects to `ws://localhost:8080/ws` in development. Keep the terminal open. If a Gateway already uses port 8080, use that one instead of starting a duplicate.

### 2. Start the frontend

In a second PowerShell terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the URL printed by Vite. Run npm commands from `frontend`, not the repository root.

### 3. Build for production

From `frontend/`:

```powershell
npm.cmd run build
```

The static site is written to `frontend/dist/`.

## GitHub Pages deployment

The workflow in `.github/workflows/deploy-pages.yml` builds the frontend and deploys it to GitHub Pages when code is pushed to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** if it is not already selected. The expected site URL is `https://<github-username>.github.io/himprahari/` after the first successful deployment.

The Vite build detects GitHub Actions and sets the base path to the repository name. The production build leaves the Gateway URL unconfigured, so the site does not call a local address from a visitor's browser.

## Demo data and safety

All weather-like values, warning scenarios, road updates, village status, and sensor readings are simulated. They are included to demonstrate the interface and must not be used for travel, evacuation, or other safety decisions. Replace them with validated operational sources before field use.

## Project structure

- `frontend/src/App.jsx` - dashboard interface and backend status.
- `frontend/src/data/demo_data.json` - editable sample scenario.
- `frontend/src/services/himprahari.js` - Graftcode configuration and Python health/project calls.
- `backend/himprahari_service.py` - Python service implementation.
- `Dockerfile` - optional Graftcode Gateway image definition.
- `PROJECT_OVERVIEW.md` - detailed project architecture and current capabilities.
