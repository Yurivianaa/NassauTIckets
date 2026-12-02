const BASE = import.meta.env.VITE_API_URL || '/api';
export const getToken = () => sessionStorage.getItem('token');

async function req(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Sem conexão com o servidor'), { offline: true });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Erro inesperado'), { status: res.status, offline: res.status >= 502 });
  return data;
}

export const api = {
  login: (b) => req('/auth/login', { method: 'POST', body: b }),
  emit: (type) => req('/tickets', { method: 'POST', body: { type } }),
  panel: () => req('/panel'),
  queue: () => req('/attendant/queue'),
  current: () => req('/attendant/current'),
  next: () => req('/attendant/next', { method: 'POST' }),
  act: (id, action) => req(`/tickets/${id}/${action}`, { method: 'POST' }),
  report: (kind, ref) => req(`/reports?kind=${kind}&ref=${ref}`),
  users: () => req('/users'),
  addUser: (b) => req('/users', { method: 'POST', body: b }),
};
