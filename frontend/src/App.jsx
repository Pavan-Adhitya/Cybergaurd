import { useCallback, useEffect, useState } from "react";
import { API_URL, checkBackendHealth } from "./api";
import "./App.css";
import History from "./components/History";
import Quiz from "./components/Quiz";
import Scanner from "./components/Scanner";

export default function App() {
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("scanner");
  const [backendStatus, setBackendStatus] = useState("checking");
  const [backendError, setBackendError] = useState("");

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/history`);
      if (!res.ok) {
        throw new Error(`Failed to fetch scan history (HTTP ${res.status})`);
      }
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
      setBackendStatus("online");
      setBackendError("");
      return true;
    } catch {
      setBackendStatus("offline");
      setBackendError(`Could not reach FastAPI backend on ${API_URL}.`);
      return false;
    }
  }, []);

  const checkConnection = useCallback(async () => {
    const health = await checkBackendHealth();
    if (health.ok) {
      await fetchHistory();
    } else {
      setBackendStatus("offline");
      setBackendError(
        health.error || `Could not reach FastAPI backend on ${API_URL}.`
      );
    }
  }, [fetchHistory]);

  useEffect(() => {
    let active = true;

    async function syncBackend() {
      const health = await checkBackendHealth();
      if (!active) return;
      if (health.ok) {
        await fetchHistory();
      } else {
        setBackendStatus("offline");
        setBackendError(
          health.error || `Could not reach FastAPI backend on ${API_URL}.`
        );
      }
    }

    void syncBackend();
    const intervalId = setInterval(() => {
      void syncBackend();
    }, 15000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [fetchHistory]);

  function handleConnectionChange(isOnline, message = "") {
    if (isOnline) {
      setBackendStatus("online");
      setBackendError("");
    } else {
      setBackendStatus("offline");
      setBackendError(
        message || `Could not reach FastAPI backend on ${API_URL}.`
      );
    }
  }

  const statusLabel =
    backendStatus === "online"
      ? "Backend Connected"
      : backendStatus === "checking"
      ? "Checking Backend..."
      : "Backend Offline";

  const highRiskCount = logs.filter((l) => l.risk_level === "High Risk").length;
  const safeCount = logs.filter((l) => l.risk_level === "Safe").length;

  return (
    <div className="app-shell">
      <nav className="navbar">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              🛡️
            </div>
            <div className="brand-meta">
              <h1>PhishGuard</h1>
              <p>Threat Detection &amp; Security Awareness Platform</p>
            </div>
          </div>
          <div className={`status-pill ${backendStatus}`} title={backendError || `${API_URL}/health`}>
            <span className={`status-dot ${backendStatus}`}></span>
            <span>{statusLabel}</span>
          </div>
        </div>
      </nav>

      <div className="workspace">
        <aside className="sidebar" aria-label="Workspace Navigation">
          <div className="profile-card">
            <div className="profile-avatar" aria-hidden="true">
              PG
            </div>
            <div className="profile-info">
              <div className="profile-name">PhishGuard</div>
              <div className="profile-handle">@security.workspace</div>
            </div>
          </div>

          <div className="tabs" role="tablist" aria-label="PhishGuard Modules">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "scanner"}
              className={`tab-btn ${activeTab === "scanner" ? "active" : ""}`}
              onClick={() => setActiveTab("scanner")}
            >
              <span className="tab-icon" aria-hidden="true">
                🔍
              </span>
              <span className="tab-label">Threat Scanner</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "history"}
              className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
              onClick={() => setActiveTab("history")}
            >
              <span className="tab-icon" aria-hidden="true">
                📋
              </span>
              <span className="tab-label">Scan Logs ({logs.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "quiz"}
              className={`tab-btn ${activeTab === "quiz" ? "active" : ""}`}
              onClick={() => setActiveTab("quiz")}
            >
              <span className="tab-icon" aria-hidden="true">
                🎓
              </span>
              <span className="tab-label">Awareness Training</span>
            </button>
          </div>
        </aside>

        <main className="container">
          {backendStatus === "offline" && (
            <div className="connection-banner" role="alert">
              <div className="connection-banner-header">
                <div>
                  <strong>FastAPI Backend Unavailable</strong>
                  <p className="connection-banner-msg">
                    {backendError || `Could not reach FastAPI backend on ${API_URL}.`}
                  </p>
                </div>
                <button
                  type="button"
                  className="chip retry-btn"
                  onClick={() => {
                    setBackendStatus("checking");
                    checkConnection();
                  }}
                >
                  Retry Connection
                </button>
              </div>
              <ul className="troubleshooting-list">
                <li>
                  Run <code>start.bat</code> in the project root to launch both backend and frontend.
                </li>
                <li>
                  Or start the backend manually in <code>backend/</code>:{" "}
                  <code>.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000</code>
                </li>
                <li>
                  Verify{" "}
                  <a href={`${API_URL}/health`} target="_blank" rel="noreferrer">
                    {API_URL}/health
                  </a>{" "}
                  returns <code>{`{"status":"ok"}`}</code>.
                </li>
              </ul>
            </div>
          )}

          <section className="stats-grid" aria-label="Scan Metrics">
            <div className="stat-card">
              <div className="stat-label">Total Messages Scanned</div>
              <div className="stat-value">{logs.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">High-Risk Threats Caught</div>
              <div className="stat-value danger">{highRiskCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Verified Safe Messages</div>
              <div className="stat-value safe">{safeCount}</div>
            </div>
          </section>

          {activeTab === "scanner" && (
            <Scanner
              onScanSaved={fetchHistory}
              onConnectionChange={handleConnectionChange}
            />
          )}
          {activeTab === "history" && <History logs={logs} />}
          {activeTab === "quiz" && <Quiz />}
        </main>
      </div>
    </div>
  );
}