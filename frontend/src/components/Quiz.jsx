import { useState } from "react";
import { API_URL } from "../api";

const QUESTIONS = [
  {
    q: "You get a text saying 'Your parcel is on hold—pay ₹49 at tinyurl.com/pay-now'. What is this?",
    options: ["Legitimate delivery notice", "Likely phishing / smishing scam"],
    answer: 1,
    why: "Urgency combined with a shortened payment link is a classic smishing tactic.",
  },
  {
    q: "A message claims to be from IT support and asks for your login password and OTP to 'sync mail'. What should you do?",
    options: ["Share the OTP quickly", "Refuse and report it to official IT"],
    answer: 1,
    why: "Legitimate IT teams never ask for your password or OTP over chat or email.",
  },
  {
    q: "How can you safely verify a suspicious bank or account alert?",
    options: ["Click the link inside the message", "Open the official website or app yourself"],
    answer: 1,
    why: "Navigating directly to the official app or domain prevents lookalike website traps.",
  },
];

export default function Quiz() {
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function handleSubmit() {
    const score = QUESTIONS.reduce(
      (acc, item, idx) => (selected[idx] === item.answer ? acc + 1 : acc),
      0
    );
    setSubmitted(true);
    setSaveError("");

    try {
      const res = await fetch(`${API_URL}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score, total: QUESTIONS.length }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch {
      setSaveError(
        `Scored locally, but could not save results to ${API_URL}/quiz because the FastAPI backend is unreachable.`
      );
    }
  }

  const score = QUESTIONS.reduce(
    (acc, item, idx) => (selected[idx] === item.answer ? acc + 1 : acc),
    0
  );

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>Employee &amp; User Awareness Training</h2>
          <p className="muted">Interactive phishing simulation check for end-user readiness.</p>
        </div>
      </div>

      {QUESTIONS.map((item, qIdx) => (
        <div key={qIdx} className="quiz-card">
          <p className="quiz-q">
            {qIdx + 1}. {item.q}
          </p>
          {item.options.map((opt, oIdx) => {
            const isChecked = selected[qIdx] === oIdx;
            return (
              <label
                key={oIdx}
                className={`option-label ${isChecked ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  name={`q-${qIdx}`}
                  checked={isChecked}
                  onChange={() => setSelected({ ...selected, [qIdx]: oIdx })}
                />
                <span>{opt}</span>
              </label>
            );
          })}
          {submitted && <p className="explain">✓ {item.why}</p>}
        </div>
      ))}

      <button type="button" className="primary" onClick={handleSubmit}>
        Submit Assessment
      </button>

      {submitted && (
        <div className="quiz-banner">
          Assessment Complete: You scored {score} out of {QUESTIONS.length} (
          {Math.round((score / QUESTIONS.length) * 100)}%).
        </div>
      )}

      {saveError && (
        <div className="quiz-warning" role="status">
          ⚠️ {saveError}
        </div>
      )}
    </div>
  );
}