const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
const CLIENT_CACHE_TTL_MS = 10000

let cachedOfferResponse = null
let cachedAt = 0
let inFlightPromise = null

export async function fetchActiveOfferStatus() {
  const now = Date.now()
  if (cachedOfferResponse && now - cachedAt < CLIENT_CACHE_TTL_MS) {
    return cachedOfferResponse
  }
  if (inFlightPromise) {
    return inFlightPromise
  }

  inFlightPromise = fetch(`${BACKEND_URL}/offers/active`, {
    credentials: 'include',
    cache: 'no-store',
  })
    .then(async (res) => {
      if (!res.ok) return null
      const json = await res.json().catch(() => null)
      if (json) {
        cachedOfferResponse = json
        cachedAt = Date.now()
      }
      return json
    })
    .catch(() => null)
    .finally(() => {
      inFlightPromise = null
    })

  return inFlightPromise
}
