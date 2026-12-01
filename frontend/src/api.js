export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export async function checkBackendHealth(timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}/health`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = `Backend health check failed (HTTP ${res.status})`;
      try {
        const body = await res.json();
        if (body?.detail) detail = body.detail;
      } catch {
        // Ignore JSON parse errors on error responses
      }
      return { ok: false, error: detail };
    }
    const data = await res.json();
    if (data?.status !== "ok") {
      return { ok: false, error: `Unexpected health response from ${API_URL}/health.` };
    }
    return { ok: true, data };
  } catch (err) {
    const message =
      err?.name === "AbortError"
        ? `Connection to FastAPI backend on ${API_URL} timed out.`
        : `Could not reach FastAPI backend on ${API_URL}.`;
    return { ok: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}
