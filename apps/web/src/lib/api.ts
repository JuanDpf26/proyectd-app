/** Cliente de la API. El token vive solo en memoria: se pierde al recargar, por diseño. */
let token: string | null = null;
let onUnauthorized: () => void = () => {};

export const setToken = (t: string | null) => { token = t; };
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(public status: number, message: string, public requestId?: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    method: init.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  }).catch(() => {
    throw new ApiError(0, 'No hay conexión con el servidor. Intenta de nuevo.');
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; requestId?: string };
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, data.error ?? 'Ocurrió un error.', data.requestId);
  }
  return data as T;
}
