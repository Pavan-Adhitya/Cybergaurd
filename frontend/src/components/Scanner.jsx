import { useState } from "react";
import { API_URL } from "../api";

const SAMPLE_PHISH =
  "URGENT: Your bank account will be locked in 2 hours. Verify your OTP and PIN at http://bit.ly/verify-bank-security-now";
const SAMPLE_SUSPICIOUS =
  "Hello, our courier could not deliver your parcel. Update your delivery preferences at https://track-parcel-update.info";
const SAMPLE_SAFE =
  "Hi team, reminder that our weekly product pitch slides are due Friday at 4 PM in the shared folder.";

export default function Scanner({ onScanSaved, onConnectionChange }) {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleScan(textToScan = message) {
    if (!textToScan.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToScan }),
      });

      if (!res.ok) {
        let detail = `Backend returned HTTP ${res.status}`;
        try {
          const errBody = await res.json();
          if (errBody?.detail) {
            detail =
              typeof errBody.detail === "string"
                ? errBody.detail
                : JSON.stringify(errBody.detail);
          }
        } catch {
          // Ignore non-JSON error body
        }
        throw new Error(detail);
      }

      const data = await res.json();
      if (!data || typeof data.risk_level !== "string" || !Array.isArray(data.reasons)) {
        throw new Error("Received unexpected response format from backend.");
      }

      setResult(data);
      if (onConnectionChange) onConnectionChange(true, "");
      if (onScanSaved) onScanSaved();
    } catch (err) {
      setResult(null);
      const isNetworkFailure =
        err instanceof TypeError ||
        (err?.message && err.message.toLowerCase().includes("failed to fetch"));
      const errorMessage = isNetworkFailure
        ? `Could not reach FastAPI backend on ${API_URL}.`
        : err?.message || `Scan failed while contacting ${API_URL}.`;

      setError({
        message: errorMessage,
        isConnectionError: isNetworkFailure,
      });

      if (isNetworkFailure && onConnectionChange) {
        onConnectionChange(false, errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }

  function loadSample(sampleText) {
    setMessage(sampleText);
    handleScan(sampleText);
  }

  const levelKey =
    result?.risk_level === "High Risk"
      ? "danger"
      : result?.risk_level === "Suspicious"
      ? "warning"
      : "safe";

  const displayScore = result
    ? levelKey === "danger"
      ? 10
      : Math.min(10, result.score)
    : 0;

  const meterPercent = result ? Math.min(100, Math.max(12, displayScore * 10)) : 0;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>Message &amp; Link Threat Analyzer</h2>
          <p className="muted">
            Paste any email, SMS, or suspicious link to inspect phishing indicators in real time.
          </p>
        </div>
      </div>

      <textarea
        rows="5"
        placeholder="Paste suspicious email content, SMS text, or URL here..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <div className="toolbar">
        <div className="sample-group">
          <span className="sample-label">Quick Demo Presets:</span>
          <button type="button" className="chip" onClick={() => loadSample(SAMPLE_PHISH)}>
            🚨 High Risk Email
          </button>
          <button type="button" className="chip" onClick={() => loadSample(SAMPLE_SUSPICIOUS)}>
            ⚠️ Suspicious Link
          </button>
          <button type="button" className="chip" onClick={() => loadSample(SAMPLE_SAFE)}>
            ✅ Safe Message
          </button>
          {message && (
            <button
              type="button"
              className="chip chip-clear"
              onClick={() => {
                setMessage("");
                setResult(null);
                setError(null);
              }}
            >
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          className="primary"
          onClick={() => handleScan()}
          disabled={loading}
        >
          {loading ? "Analyzing..." : "Analyze Threat"}
        </button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <div className="error-banner-top">
            <strong>Scan Failed</strong>
            <button
              type="button"
              className="chip retry-btn"
              onClick={() => handleScan()}
              disabled={loading}
            >
              Retry Scan
            </button>
          </div>
          <p className="error-banner-msg">{error.message}</p>
          <ul className="troubleshooting-list">
            <li>
              Confirm the FastAPI backend is running on <code>{API_URL}</code>.
            </li>
            <li>
              Start both servers with <code>start.bat</code> from the project root, or run{" "}
              <code>.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000</code>{" "}
              inside <code>backend/</code>.
            </li>
            <li>
              Check{" "}
              <a href={`${API_URL}/health`} target="_blank" rel="noreferrer">
                {API_URL}/health
              </a>{" "}
              in your browser to verify the API is healthy.
            </li>
          </ul>
        </div>
      )}

      {result && (
        <div className={`result-panel ${levelKey}`}>
          <div className="result-top">
            <span className={`badge ${levelKey}`}>
              {levelKey === "danger" ? "🚨" : levelKey === "warning" ? "⚠️" : "✅"}{" "}
              {result.risk_level}
            </span>
            <span className="score-pill">Threat Score: {displayScore} / 10</span>
          </div>

          <div className="meter-track">
            <div
              className={`meter-fill ${levelKey}`}
              style={{ width: `${meterPercent}%` }}
            ></div>
          </div>

          <ul className="reason-list">
            {result.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>

          <div className="tip-box">
            <strong>💡 Security Recommendation:</strong> {result.tip}
          </div>
        </div>
      )}
    </div>
  );
}