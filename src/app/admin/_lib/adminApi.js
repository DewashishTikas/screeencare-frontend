const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000';

/**
 * Shared fetch helper for all Admin API calls with session cookies included.
 */
export async function adminFetch(path, options = {}) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data;
}
