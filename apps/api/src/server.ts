import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { createTokenService } from './auth/tokens.js';
import { loadConfig } from './config.js';
import { createStore } from './domain/store.js';

const config = loadConfig();
const app = createApp({ config, store: createStore(), tokens: await createTokenService(config) });
// Solo escucha en la máquina local.
serve({ fetch: app.fetch, port: config.PORT, hostname: '127.0.0.1' }, (i) =>
  console.info(JSON.stringify({ evento: 'api.inicio', puerto: i.port })),
);
