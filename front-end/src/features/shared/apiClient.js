const API_BASE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_BASE_URL) ||
  "http://localhost:4000";

const AUTH_TOKEN_STORAGE_KEY = "medaxis_auth_jwt_v1";

export function isBackendSyncEnabled() {
  if (
    typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.MODE === "test"
  ) {
    return false;
  }
  return typeof fetch === "function";
}

export function getStoredAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token) {
  try {
    if (!token) {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  if (!isBackendSyncEnabled()) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  const authToken = token !== undefined ? token : getStoredAuthToken();

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function syncBackendInBackground(path, options = {}, onSnapshot = null) {
  if (!isBackendSyncEnabled()) return;
  apiRequest(path, options).then((res) => {
    if (res?.ok && res.data && onSnapshot) {
      onSnapshot(res.data);
    }
  });
}
