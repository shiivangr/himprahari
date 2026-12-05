# HimPrahari Project Overview

## Project purpose

HimPrahari is a Himalayan community climate awareness and early warning dashboard. It brings weather-style indicators, warning scenarios, road updates, village status, and sensor readings into one interface so a community team can review a single demonstration view.

The current application is configured for a hackathon demonstration. Climate and community cards use bundled simulated data. They are not live measurements, verified road reports, or official hazard warnings. The dashboard uses the Graftcode WebSocket connection only for Python backend health and project information.

## What the application shows

The dashboard includes:

- A live connection indicator and project information from the Python service.
- Sample mountain conditions and a six-hour illustrative precipitation curve.
- Sample warning scenarios that are visibly marked as simulated.
- Sample road, village, sensor, and community advisory records.
- Loading, timeout, offline, and retry states for the backend connection.

The bundled scenario currently contains two warning examples, two road records, three village records, two sensor readings, and one community advisory. The sample weather values include 18.6 °C temperature, 78% relative humidity, 3.4 mm precipitation, and 12.2 km/h wind. These values are for interface demonstration only.

## System architecture

```mermaid
flowchart LR
  Browser[React and Vite dashboard]
  Samples[Bundled demo_data.json]
  SDK[Graftcode JavaScript SDK]
  Gateway[Graftcode Gateway\nWebSocket]
  Python[Python HimPrahariService]

  Browser --> Samples
  Browser --> SDK
  SDK -->|healthCheck and getProjectInfo| Gateway
  Gateway --> Python
```

The frontend reads `frontend/src/data/demo_data.json` directly for all climate and community cards. This keeps the demonstration available without online weather or warning services. The Python source can also return the same local sample data through its JSON methods.

The frontend configures the SDK to use `ws://localhost:8080/ws` by default. Set `VITE_GRAFT_GATEWAY` in `frontend/.env.local` to point to a different gateway. The browser does not call a REST endpoint for the Python service.

## Technology stack

| Layer | Technology | Role |
| --- | --- | --- |
| Frontend | React 19 and Vite 8 | Dashboard interface and development server |
| Backend | Python 3.8+ source, standard library | Health, project info, and local sample-data methods |
| Integration | `@graft/pypi-himprahari-service` | JavaScript SDK for Python service calls |
| Runtime connection | Graftcode Gateway over WebSocket | Routes frontend service calls to Python |
| Demo data | JSON fixture | Stores illustrative weather and community records |

## Backend service methods

`backend/himprahari_service.py` defines these methods:

| Method | Purpose |
| --- | --- |
| `health_check()` | Confirms the Python service is responding. |
| `get_project_info()` | Returns the project name and description. |
| `get_weather()` | Returns bundled simulated weather as JSON. |
| `get_demo_warnings()` | Returns simulated warning scenarios as JSON. |
| `get_community_data()` | Returns the bundled sample road, village, sensor, and advisory records. |

The installed generated SDK currently includes wrappers for `healthCheck()` and `getProjectInfo()`. The frontend uses those two methods. It reads the demo fixture locally instead of depending on additional generated SDK wrappers.

## Data handling and safety

The fixture is `frontend/src/data/demo_data.json`. Each sample section carries a demo marker, and the dashboard labels it as simulated. The warning panel explicitly states that the examples were not issued by the India Meteorological Department.

The application does not query Open-Meteo, IMD, road services, or sensor networks. Sample alerts must not be used to make travel, evacuation, or other safety decisions. Replace the fixture with validated operational sources before field use.

## Run the application

The sample dashboard can run without the Gateway. The connection panel requires a Gateway and the existing health and project-info methods.

1. In PowerShell, start Gateway from the project root if it is not already running:

   ```powershell
   cd C:\Users\Shivang\Desktop\HimPrahari
   gg.exe --modules .\backend\ --port 8080 --httpPort 8081
   ```

   Keep this terminal open. Do not start a second Gateway on port 8080.

2. In another PowerShell terminal, install frontend dependencies if needed and start Vite:

   ```powershell
   cd C:\Users\Shivang\Desktop\HimPrahari\frontend
   npm.cmd install
   npm.cmd run dev
   ```

3. Open the URL Vite prints, commonly `http://localhost:5173/`. If port 5173 is already in use by this project, use its existing page or stop that Vite process before starting another.

To create a production frontend bundle, run `npm.cmd run build` from the `frontend` directory. The output goes to `frontend/dist/`.

## Current verification

- The Vite production build completes successfully.
- The Python service compiles and its sample-data methods return the bundled fixture.
- The frontend has been configured to keep displaying sample cards when the Gateway is unavailable; only the backend status panel depends on the WebSocket connection.

## Project files

- `frontend/src/App.jsx` - dashboard layout, sample data panels, and backend status display.
- `frontend/src/data/demo_data.json` - editable sample scenario.
- `frontend/src/services/himprahari.js` - Graftcode setup and backend health and project calls.
- `backend/himprahari_service.py` - Python service methods and local fixture reader.
- `Dockerfile` - packages the Python service, project configuration, and sample dataset with Graftcode Gateway.
- `frontend/README.md` - installation, run, and build instructions.
