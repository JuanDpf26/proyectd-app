import { ApiError, ROLE_LABELS, UserAccount } from '../types';
import { generateSupportCode, getMemorySession } from './store';

const BASE = '/api/v1';

interface ErrorBody {
  error?: string;
  requestId?: string;
  code?: string;
}

/** Código corto que el usuario puede dictar a soporte (derivado del requestId del servidor). */
function supportCodeFrom(requestId?: string): string {
  return requestId ? requestId.replaceAll('-', '').slice(0, 8).toUpperCase() : generateSupportCode();
}

/**
 * Llamada a la API. El token vive solo en memoria (sesión del módulo store);
 * nunca se guarda en localStorage ni en cookies.
 */
export async function http<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const session = getMemorySession();
    if (session) headers.Authorization = `Bearer ${session.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError(
      'No fue posible conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      generateSupportCode(),
      'SIN_CONEXION',
    );
  }

  const payload = (await response.json().catch(() => ({}))) as ErrorBody & { data?: T };
  if (!response.ok) {
    throw new ApiError(
      payload.error ?? 'No se pudo completar la operación. Inténtalo de nuevo.',
      supportCodeFrom(payload.requestId),
      payload.code ?? (response.status === 403 ? 'ACCESO_DENEGADO' : 'OPERACION_RECHAZADA'),
    );
  }
  return payload.data as T;
}

/** Usuario del API → cuenta que muestran las pantallas. */
export interface ApiUser extends Omit<UserAccount, 'roleNote'> {}

export function toUserAccount(user: ApiUser): UserAccount {
  const roleNote =
    user.status === 'invitado'
      ? 'Invitación pendiente'
      : user.status === 'inactivo'
        ? 'Cuenta desactivada'
        : ROLE_LABELS[user.role];
  return { ...user, roleNote };
}
