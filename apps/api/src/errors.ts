import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 422 | 429,
    public publicMessage: string,
    public internalDetail?: string,
    public code?: string,
  ) {
    super(publicMessage);
  }
}

/** Manejador central: al cliente solo mensaje genérico y requestId; el detalle va al log. */
export function errorHandler(err: Error, c: Context) {
  const requestId = c.get('requestId') as string;
  if (err instanceof HttpError) {
    if (err.internalDetail) console.warn(JSON.stringify({ requestId, evento: 'error.http', detalle: err.internalDetail }));
    return c.json({ error: err.publicMessage, requestId, ...(err.code ? { code: err.code } : {}) }, err.status);
  }
  if (err instanceof ZodError) {
    return c.json({ error: 'Los datos enviados no son válidos.', requestId }, 422);
  }
  if (err instanceof HTTPException) {
    return c.json({ error: 'No se pudo procesar la solicitud.', requestId }, err.status);
  }
  console.error(JSON.stringify({ requestId, evento: 'error.interno', mensaje: err.message }));
  return c.json({ error: 'Ocurrió un error. Indica este código a soporte.', requestId }, 500);
}
