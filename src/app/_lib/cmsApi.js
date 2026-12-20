const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000';

const inFlightRequests = new Map();

/**
 * Fetch a CMS section from the backend with graceful fallback.
 * Deduplicates concurrent requests for the same key and bypasses browser HTTP cache
 * so admin edits appear immediately on page navigation/reload.
 */
export async function fetchCmsSection(key, fallback = null) {
  const normalizedKey = String(key || '').toLowerCase().trim();
  if (!normalizedKey) return fallback;

  if (inFlightRequests.has(normalizedKey)) {
    return inFlightRequests.get(normalizedKey);
  }

  const promise = (async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/cms/${encodeURIComponent(normalizedKey)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return fallback;
      const json = await res.json();
      if (json && json.data && typeof json.data === 'object') {
        return fallback && typeof fallback === 'object'
          ? { ...fallback, ...json.data }
          : json.data;
      }
      return fallback;
    } catch {
      return fallback;
    } finally {
      inFlightRequests.delete(normalizedKey);
    }
  })();

  inFlightRequests.set(normalizedKey, promise);
  return promise;
}

/**
 * Submit a job/internship application from the public Careers page.
 */
export async function submitCareerApplication(payload) {
  const res = await fetch(`${BACKEND_URL}/cms/careers/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to submit application');
  }
  return data;
}
