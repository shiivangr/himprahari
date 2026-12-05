import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import demoData from "./data/demo_data.json";
import {
  checkHimPrahariBackend,
  GRAFT_GATEWAY_URL,
} from "./services/himprahari.js";

const NAV_ITEMS = ["Overview", "Weather", "Early Warnings", "Road Status", "Villages"];
const REFRESH_INTERVAL_MS = 60_000;

function errorMessage(reason) {
  const message = reason instanceof Error && reason.message
    ? reason.message
    : typeof reason === "string"
      ? reason
      : "The Graftcode service could not complete this request.";
  if (/Method\s+(get_weather|get_imd_warnings|get_community_data)\s+not found/i.test(message)) {
    return "The gateway is online but has an older HimPrahariService loaded. Restart it from this project's backend folder, or rebuild and recreate its Docker image, then retry.";
  }
  return message;
}

function checkedAtLabel(date) {
  if (!date) return "Waiting for first response";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function displayValue(value, suffix = "", digits = 0) {
  if (value === null || value === undefined || value === "") return "—";
  const formatted = typeof value === "number" ? value.toFixed(digits) : value;
  return `${formatted}${suffix}`;
}

function formatDate(value) {
  if (!value) return "Time not supplied";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function weatherDescription(code) {
  if (code === null || code === undefined) return "Current conditions";
  if ([0].includes(code)) return "Clear sky";
  if ([1, 2, 3].includes(code)) return "Partly cloudy";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
  if ([61, 63, 65, 66, 67].includes(code)) return "Rain";
  if ([71, 73, 75, 77].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain showers";
  if ([85, 86].includes(code)) return "Snow showers";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return `Weather code ${code}`;
}

function sourceTone(status) {
  if (status === "online") return "online";
  if (status === "checking") return "checking";
  if (status === "demo") return "demo";
  return "offline";
}

function SourceBadge({ status, children }) {
  return (
    <span className={`source-badge ${sourceTone(status)}`}>
      <span className="status-dot" aria-hidden="true" />
      {children || status}
    </span>
  );
}

function RecordList({ records, kind }) {
  if (!records?.length) {
    const emptyText = {
      village: "No village records yet. Add them to the local community data file.",
      road: "No road status records yet. Add a locally verified update to the community data file.",
      sensor: "No sensor records yet. Sensor readings will appear here after they are entered in the local file.",
      warning: "No local community advisories have been entered.",
    }[kind];
    return <div className="empty-state">{emptyText}</div>;
  }

  return (
    <div className="record-list">
      {records.map((record, index) => {
        const title = record.name || record.village || record.road || record.sensor || record.station || record.title || `${kind} record ${index + 1}`;
        const measurement = record.value === undefined ? null : `${record.value}${record.unit ? ` ${record.unit}` : ""}`;
        const detail = kind === "sensor"
          ? [measurement, record.location, record.note].filter(Boolean).join(" · ")
          : record.note || record.summary || record.location || record.district || measurement || record.temperature || record.precipitation;
        const state = record.status || record.condition || record.level || record.severity;
        const updated = record.updated_at || record.observed_at || record.time;
        return (
          <article className="record-row" key={record.id || `${kind}-${index}`}>
            <div className="record-marker" aria-hidden="true" />
            <div className="record-copy">
              <strong>{title}</strong>
              {detail && <p>{detail}</p>}
              {updated && <small>Updated {formatDate(updated)}</small>}
            </div>
            {state && <span className="record-state">{state}</span>}
          </article>
        );
      })}
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [backend, setBackend] = useState({
    status: GRAFT_GATEWAY_URL ? "checking" : "demo",
    health: null,
    projectInfo: null,
    healthError: null,
    projectError: null,
    lastChecked: null,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const requestNumber = useRef(0);
  const mounted = useRef(false);
  const weather = { status: "demo", data: demoData.weather };
  const imd = { status: "demo", data: demoData.warnings };
  const community = { status: "demo", data: demoData.community };

  const refreshAll = useCallback(async () => {
    if (!GRAFT_GATEWAY_URL) {
      setBackend({
        status: "demo",
        health: null,
        projectInfo: null,
        healthError: null,
        projectError: null,
        lastChecked: null,
      });
      return;
    }

    const currentRequest = ++requestNumber.current;
    setIsRefreshing(true);
    setBackend((current) => ({ ...current, status: current.health ? "online" : "checking", healthError: null }));
    try {
      const { health, projectInfo } = await checkHimPrahariBackend();
      if (!mounted.current || requestNumber.current !== currentRequest) return;
      setBackend({
        status: health.status === "fulfilled" ? "online" : "offline",
        health: health.status === "fulfilled" ? health.value : null,
        projectInfo: projectInfo.status === "fulfilled" ? projectInfo.value : null,
        healthError: health.status === "rejected" ? errorMessage(health.reason) : null,
        projectError: projectInfo.status === "rejected" ? errorMessage(projectInfo.reason) : null,
        lastChecked: new Date(),
      });
    } catch (reason) {
      if (!mounted.current || requestNumber.current !== currentRequest) return;
      setBackend({
        status: "offline",
        health: null,
        projectInfo: null,
        healthError: errorMessage(reason),
        projectError: null,
        lastChecked: new Date(),
      });
    } finally {
      if (mounted.current && requestNumber.current === currentRequest) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (GRAFT_GATEWAY_URL) {
      void refreshAll();
    }
    const intervalId = GRAFT_GATEWAY_URL
      ? window.setInterval(() => void refreshAll(), REFRESH_INTERVAL_MS)
      : null;
    return () => {
      mounted.current = false;
      requestNumber.current += 1;
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [refreshAll]);

  const goTo = (item) => {
    setActiveTab(item);
    if (item === "Overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else {
      const targetId = item === "Weather" ? "weather" : item === "Early Warnings" ? "warnings" : "community";
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const current = weather.data?.current || {};
  const forecast = weather.data?.forecast || [];
  const imdWarnings = imd.data?.warnings || [];
  const communityData = community.data || {};

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span aria-hidden="true">⌃</span> HimPrahari</div>
        <p className="brand-subtitle">HIMALAYAN SAFETY NETWORK</p>
        <nav aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button key={item} className={activeTab === item ? "nav-item active" : "nav-item"} onClick={() => goTo(item)}>
              {item}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className={`connection-state ${backend.status}`}>
            <span className="status-dot" aria-hidden="true" />
            <span>{backend.status === "online" ? "Backend online" : backend.status === "checking" ? "Checking gateway" : backend.status === "demo" ? "Demo mode · no gateway" : "Backend offline"}</span>
          </div>
          <small>Community Climate Intelligence</small>
        </div>
      </aside>

      <main className="main" id="overview">
        <header className="topbar">
          <div>
            <p className="breadcrumb">HIMPRAHARI / COMMUNITY MONITORING</p>
            <h2>{activeTab}</h2>
            <p className="topbar-subtitle">Climate intelligence for safer Himalayan communities</p>
          </div>
          <div className="topbar-actions">
            <div className="location"><span aria-hidden="true">⌖</span> Uttarakhand, India</div>
            {GRAFT_GATEWAY_URL && <button className="retry-button refresh-all" onClick={() => void refreshAll()} disabled={isRefreshing}>
              <span aria-hidden="true">↻</span> {isRefreshing ? "Checking…" : "Check backend"}
            </button>}
          </div>
        </header>

        <section className="welcome">
          <div className="welcome-copy">
            <span className="eyebrow">HIMALAYAN COMMUNITY MONITORING</span>
            <h1>Protecting the Himalayas.<br />Preparing Communities.</h1>
            <p>A polished, offline-ready demonstration with simulated mountain conditions and community reports.</p>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <span className="sun-orb" />
            <span className="mountain-back">⌃</span>
            <span className="mountain-front">⌃</span>
            <span className="welcome-mark">HP</span>
          </div>
          <div className="welcome-footnote">
            <span className={`status-dot ${backend.status}`} aria-hidden="true" />
            Service link <strong>{backend.status === "online" ? "Backend online" : backend.status === "checking" ? "Checking gateway" : backend.status === "demo" ? "Local demo mode" : "Backend offline"}</strong>
          </div>
        </section>

        <section className="indicators-section" id="weather" aria-labelledby="indicators-title">
          <div className="section-heading">
            <div>
              <p className="section-kicker">BUNDLED SAMPLE DATA · DEMO SCENARIO</p>
              <h2 id="indicators-title">Mountain conditions</h2>
            </div>
            <SourceBadge status={weather.status}>SIMULATED DEMO</SourceBadge>
          </div>
          <p className="simulation-note">
            Illustrative conditions for {weather.data.location}. These values are sample data, not live weather, sensor readings or official warnings.
          </p>
          <>
              <div className="stats weather-stats">
                <article className="stat-card"><div className="stat-title"><span className="stat-icon">°</span> Temperature</div><h3>{displayValue(current.temperature_c, "°C", 1)}</h3><small>Feels like {displayValue(current.feels_like_c, "°C", 1)}</small></article>
                <article className="stat-card"><div className="stat-title"><span className="stat-icon">☂</span> Precipitation</div><h3>{displayValue(current.precipitation_mm, " mm", 1)}</h3><small>Illustrative hourly sample</small></article>
                <article className="stat-card"><div className="stat-title"><span className="stat-icon">≋</span> Wind</div><h3>{displayValue(current.wind_speed_kmh, " km/h", 1)}</h3><small>Gusts {displayValue(current.wind_gusts_kmh, " km/h", 1)}</small></article>
                <article className="stat-card"><div className="stat-title"><span className="stat-icon">◌</span> Humidity</div><h3>{displayValue(current.relative_humidity_percent, "%")}</h3><small>{weatherDescription(current.weather_code)}</small></article>
              </div>
              <div className="panel forecast-panel">
                <div className="panel-heading">
                  <div><p className="section-kicker">NEXT SIX HOURS</p><h2>Precipitation outlook</h2></div>
                  <span className="data-stamp">Illustrative values · not a forecast</span>
                </div>
                <div className="forecast-list">{forecast.map((hour) => <div className="forecast-hour" key={hour.label}><strong>{hour.label}</strong><span>{displayValue(hour.precipitation_probability_percent, "%")}</span><small>{displayValue(hour.precipitation_mm, " mm", 1)}</small></div>)}</div>
                <p className="source-link">Bundled sample scenario · no online weather request</p>
              </div>
          </>
        </section>

        <section className="content-grid warnings-grid" id="warnings">
          <section className="panel alerts-panel" aria-labelledby="alerts-title">
            <div className="panel-heading">
              <div><p className="section-kicker">SIMULATED DEMONSTRATION</p><h2 id="alerts-title"><span aria-hidden="true">⚠</span> Early warning scenarios</h2></div>
              <SourceBadge status={imd.status}>SAMPLE ALERTS</SourceBadge>
            </div>
            <p className="panel-description">These sample alerts illustrate how a warning might appear. They are not issued by IMD and must not be used for decisions.</p>
            {imdWarnings.length ? (
              <div className="alert-list">
                {imdWarnings.map((warning) => <article className="alert" key={warning.id}>
                  <div className={`alert-indicator ${warning.color_code === "4" ? "danger" : warning.color_code === "3" ? "warning" : "info"}`} />
                  <div className="alert-details"><strong>{warning.district} · {warning.severity}</strong><p>{warning.summary}</p><small>{warning.category} · Simulated sample</small></div>
                  <span className="alert-tag warning">DEMO</span>
                </article>)}
              </div>
            ) : <div className="empty-state">No sample warnings are configured.</div>}
            <p className="source-link">Source: bundled demo data · not an official warning feed</p>
          </section>

          <section className="panel service-panel" aria-labelledby="service-title">
            <div className="panel-heading">
              <div><p className="section-kicker">GRAFTCODE / PYTHON SERVICE</p><h2 id="service-title">Backend connection</h2></div>
              <SourceBadge status={backend.status}>{backend.status.toUpperCase()}</SourceBadge>
            </div>
            <div className="service-rows">
              <div className="service-row"><span className="service-label">Health check</span><p className={backend.health ? "service-value" : "service-value muted"} aria-live="polite">{backend.health || (backend.status === "checking" ? "Waiting for backend…" : backend.status === "demo" ? "Not connected in this hosted demo" : "Not available")}</p>{backend.healthError && <small className="error-message">{backend.healthError}</small>}</div>
              <div className="service-row"><span className="service-label">Project information</span><p className={backend.projectInfo ? "service-value" : "service-value muted"} aria-live="polite">{backend.projectInfo || (backend.status === "checking" ? "Loading project information…" : backend.status === "demo" ? "Sample dashboard runs without a gateway" : "Not available")}</p>{backend.projectError && <small className="error-message">{backend.projectError}</small>}</div>
            </div>
            <div className="gateway-row"><div><span className="service-label">WebSocket gateway</span><code>{GRAFT_GATEWAY_URL || "Not configured for hosted demo"}</code></div>{GRAFT_GATEWAY_URL && <span className="last-checked">Last checked {checkedAtLabel(backend.lastChecked)}</span>}</div>
            <p className="last-checked">{GRAFT_GATEWAY_URL ? "Backend status refreshes every 60 seconds. Climate and community cards use bundled sample data." : "Hosted demo uses bundled sample data. Configure a secure WSS gateway to enable remote backend status."}</p>
          </section>
        </section>

        <section className="local-section" id="community">
          <div className="section-heading local-heading">
            <div><p className="section-kicker">SIMULATED DEMONSTRATION</p><h2>Community field board</h2></div>
            <SourceBadge status={community.status}>SAMPLE RECORDS</SourceBadge>
          </div>
          <p className="simulation-note">Road, village, sensor and advisory cards below are illustrative local sample records. They are not verified field reports.</p>
            <div className="local-grid">
              <section className="panel local-panel"><div className="panel-heading"><div><p className="section-kicker">ACCESS & CONNECTIVITY</p><h2>Road status</h2></div><span className="count-chip">{communityData.roads?.length || 0}</span></div><RecordList records={communityData.roads} kind="road" /></section>
              <section className="panel local-panel"><div className="panel-heading"><div><p className="section-kicker">SETTLEMENTS</p><h2>Village updates</h2></div><span className="count-chip">{communityData.villages?.length || 0}</span></div><RecordList records={communityData.villages} kind="village" /></section>
              <section className="panel local-panel"><div className="panel-heading"><div><p className="section-kicker">OBSERVATIONS</p><h2>Sensor readings</h2></div><span className="count-chip">{communityData.sensors?.length || 0}</span></div><RecordList records={communityData.sensors} kind="sensor" /></section>
              <section className="panel local-panel"><div className="panel-heading"><div><p className="section-kicker">COMMUNITY REPORTS</p><h2>Local advisories</h2></div><span className="count-chip">{communityData.warnings?.length || 0}</span></div><RecordList records={communityData.warnings} kind="warning" /></section>
            </div>
        </section>

        <footer>
          <span>HimPrahari © 2026 · Technology for a Safer Himalayas</span>
          <span>Demo dataset is bundled locally · No live climate feeds are queried</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
