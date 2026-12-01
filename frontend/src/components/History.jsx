export default function History({ logs }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>Audit &amp; Scan History</h2>
          <p className="muted">All analyzed messages stored automatically in SQLite.</p>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">
          <p className="muted">
            No scans recorded yet. Switch to Threat Scanner to run a test.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Scanned Message</th>
                <th>Verdict</th>
                <th>Risk Score</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((item) => {
                const badgeType =
                  item.risk_level === "High Risk"
                    ? "danger"
                    : item.risk_level === "Suspicious"
                    ? "warning"
                    : "safe";
                return (
                  <tr key={item.id}>
                    <td className="id-cell">{item.id}</td>
                    <td className="msg-cell" title={item.message}>
                      {item.message}
                    </td>
                    <td>
                      <span className={`badge ${badgeType}`}>{item.risk_level}</span>
                    </td>
                    <td className="score-cell">
                      <strong>{item.score}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}