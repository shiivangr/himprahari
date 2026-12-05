# HimPrahari

HimPrahari is a React + Vite dashboard for Himalayan community climate awareness. It uses the installed Graftcode SDK for Python backend health and project information. Weather, warning scenarios, road status, village updates, and sensor readings come from a bundled local sample dataset; the dashboard makes no online climate or warning requests.

## Project architecture

- `src/data/demo_data.json` contains the illustrative weather, alert, road, village, and sensor values displayed by the frontend.
- `../backend/himprahari_service.py` exposes backend health, project info, and methods that return the same local sample dataset as JSON.
- `src/services/himprahari.js` configures Graftcode and calls the existing Python health and project info methods.
- `src/App.jsx` labels sample conditions and alerts as simulated. Backend connection status remains live.

## Run locally

Use Node.js 20.19+ and a Graftcode Gateway installation if you want to see live backend connection status. The bundled sample dashboard works without the Gateway.

1. In a PowerShell terminal, start or keep your Gateway running at `ws://localhost:8080/ws`. To load the current Python source directly, run this from the project root:

   ```powershell
   cd C:\Users\Shivang\Desktop\HimPrahari
   gg.exe --modules .\backend\ --port 8080 --httpPort 8081
   ```

   If Gateway is already running, do not start a duplicate. The sample dashboard does not need new Gateway methods; the existing health and project info methods are enough.

2. In a second PowerShell terminal, start Vite:

   ```powershell
   cd C:\Users\Shivang\Desktop\HimPrahari\frontend
   npm.cmd install
   npm.cmd run dev
   ```

   Open the URL Vite prints, for example `http://localhost:5173/` or `http://localhost:5174/`. Run npm commands from `frontend`, not the project root.

The sample weather, warnings, and community board display immediately, even when the Gateway is unavailable. Use **Check backend** to retry the Python health and project info calls.

## Demo data

Edit `src/data/demo_data.json` to adjust the local scenario. All displayed climate and community values are illustrative and clearly marked as simulated; they are not current weather, official warnings, verified road reports, or live sensor observations.

The dashboard intentionally does not call Open-Meteo or IMD. Do not use the sample alerts for real safety decisions. Replace the demo dataset with validated operational sources before using the dashboard in the field.

## Docker Gateway

The Dockerfile copies the Python service and local sample dataset into the image. From the project root:

```powershell
docker build -t himprahari-gateway .
docker run --rm -p 8080:80 himprahari-gateway
```

The Docker build downloads Graftcode Gateway from its vendor. The frontend runs separately using the commands above.

## Build the frontend

From `frontend/`:

```powershell
npm.cmd run build
```

The production bundle is written to `frontend/dist/`.
