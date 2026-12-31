import { createApp } from './app.js';
import { config } from './config.js';
import { expireStalePendingOrders, initDatabase, withDbLock } from './db.js';
import { registerSecurityDbModule } from './securityDb.js';

async function bootstrap(): Promise<void> {
  registerSecurityDbModule();
  await initDatabase();
  // Auto-cancel unpaid orders older than 15 minutes on startup & every 30 seconds
  await withDbLock(() => expireStalePendingOrders());
  const expiryTimer = setInterval(() => {
    void withDbLock(() => expireStalePendingOrders()).catch(() => {});
  }, 30_000);
  expiryTimer.unref();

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
