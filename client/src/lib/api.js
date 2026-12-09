const BASE = import.meta.env.VITE_API_URL || '/api';

export const token = {
  get: () => localStorage.getItem('token'),
  set: (t) => localStorage.setItem('token', t),
  clear: () => localStorage.removeItem('token'),
};

export async function api(path, { method = 'GET', body, file } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (file) headers['Content-Type'] = 'application/pdf';
  if (token.get()) headers.Authorization = `Bearer ${token.get()}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: file || (body && JSON.stringify(body)) });
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token.get()) {
      token.clear();
      window.location.assign('/login');
    }
    throw new Error(data.message || 'Cannot reach the server. Check that it is running.');
  }
  return data;
}
