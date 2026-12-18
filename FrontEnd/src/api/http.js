import { FETCH_URL } from '../config.js';
import { getToken, logout } from '../utils/auth.js';

// Thin fetch wrapper: attaches `Authorization: Bearer <token>`, parses JSON and
// throws an Error (with .status) for non-2xx responses. A 401 on an
// authenticated call clears the session and sends the user back to /login.
export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${FETCH_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      logout();
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    const err = new Error(data?.message || data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}
