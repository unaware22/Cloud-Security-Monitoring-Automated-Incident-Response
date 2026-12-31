import { createApp } from './app.js';
import { config } from './config.js';
import { initDatabase } from './db.js';
import { registerSecurityDbModule } from './securityDb.js';

async function bootstrap(): Promise<void> {
  registerSecurityDbModule();
  await initDatabase();
  const app = createApp();
  const bindHost = (process.env.BIND_HOST ?? '127.0.0.1').trim() || '127.0.0.1';
  app.listen(config.port, bindHost, () => {
    console.log(
      `[SERUPAI API] listening on http://${bindHost}:${config.port} (mode=${config.paymentMode}, env=${config.nodeEnv})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error('[SERUPAI API] startup error:', err instanceof Error ? err.message : 'unknown');
  process.exit(1);
});
