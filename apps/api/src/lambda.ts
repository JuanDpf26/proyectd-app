import { createApp } from './app.js';
import { createTokenService } from './auth/tokens.js';
import { loadConfig } from './config.js';
import { createStore } from './domain/store.js';

// Evento mínimo de API Gateway HTTP (formato 2.0); evita una dependencia solo para esto.
interface HttpApiEvent {
  rawPath: string;
  rawQueryString?: string;
  headers?: Record<string, string>;
  body?: string;
  isBase64Encoded?: boolean;
  requestContext: { http: { method: string }; domainName?: string };
}

const config = loadConfig();
const app = createApp({ config, store: createStore(), tokens: await createTokenService(config) });

export async function handler(event: HttpApiEvent) {
  const host = event.requestContext.domainName ?? 'localhost';
  const url = `https://${host}${event.rawPath}${event.rawQueryString ? `?${event.rawQueryString}` : ''}`;
  const method = event.requestContext.http.method;
  const body = event.body
    ? event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body
    : undefined;
  const res = await app.fetch(new Request(url, { method, headers: event.headers, ...(body && method !== 'GET' ? { body } : {}) }));
  const headers: Record<string, string> = {};
  res.headers.forEach((v, k) => (headers[k] = v));
  return { statusCode: res.status, headers, body: await res.text() };
}
