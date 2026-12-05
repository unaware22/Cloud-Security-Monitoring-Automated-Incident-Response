import { recordSecurityEvent } from './security';
import { SecuritySeverity } from './types';

interface RateLimitBucket {
  count: number;
  resetAt: number;
  notified?: boolean; // the lockout event was already recorded
}

const rateLimitStore = new Map<string, RateLimitBucket>();

// Periodically clean up expired entries
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateLimitStore.entries()) {
    if (bucket.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}, 60000).unref();

export interface RateLimitConfig {
  actionName: string;
  limit: number;
  windowMs: number; // e.g. 60000 for 1 minute
  severity?: SecuritySeverity;
  // When set, reaching the limit locks the identifier for this long from that
  // attempt (an account-lockout duration), instead of waiting for the window.
  lockoutMs?: number;
}

export const RATE_LIMIT_RULES: Record<string, RateLimitConfig> = {
  // Admin login limiting: 5 attempts per 15 minutes, then a 15-minute lockout
  // (CIS Windows 11 Benchmark 1.2.1, 1.2.2, 1.2.4). Limiting only: scripted
  // attempts are blocked separately through Turnstile failures (rule 110307).
  ADMIN_LOGIN: {
    actionName: 'admin_login',
    limit: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    severity: 'critical',
    lockoutMs: 15 * 60 * 1000,
  },
  ADMIN_SECURITY: {
    actionName: 'admin_security',
    limit: 5,
    windowMs: 15 * 60 * 1000,
    severity: 'critical',
  },
  ADMIN_IP_CONTROL: {
    actionName: 'admin_ip_control',
    limit: 20,
    windowMs: 5 * 60 * 1000,
    severity: 'critical',
  },
  CHECK_ORDER: {
    actionName: 'check_order',
    limit: 120,
    windowMs: 60 * 1000, // 1 minute
    severity: 'low',
  },
  ORDER_DETAIL: {
    actionName: 'order_detail', limit: 30, windowMs: 60 * 1000, severity: 'medium',
  },
  VERIFY_PAYMENT: {
    actionName: 'verify_payment', limit: 12, windowMs: 60 * 1000, severity: 'medium',
  },
  CHECKOUT: {
    actionName: 'checkout',
    limit: 10,
    windowMs: 60 * 1000, // 1 minute
    severity: 'medium',
  },
  CANCEL_ORDER: {
    actionName: 'cancel_order',
    limit: 6,
    windowMs: 60 * 1000, // 1 minute
    severity: 'medium',
  },
  WEBHOOK: {
    actionName: 'webhook',
    limit: 30,
    windowMs: 60 * 1000, // 1 minute
    severity: 'high',
  },
  GENERAL_API: {
    actionName: 'general_api',
    limit: 100,
    windowMs: 60 * 1000, // 1 minute
    severity: 'low',
  },
  USER_LOGIN: {
    actionName: 'user_login',
    // This is a coarse request-flood guard. Failed-authentication patterns
    // are counted separately so five distinct accounts can always reach the
    // credential-stuffing detector before this guard rejects the request.
    limit: 30,
    windowMs: 15 * 60 * 1000, // 15 minutes
    severity: 'high',
  },
  USER_REGISTER: {
    actionName: 'user_register',
    limit: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    severity: 'medium',
  },
  FORGOT_PASSWORD: {
    actionName: 'forgot_password',
    limit: 5,
    windowMs: 10 * 60 * 1000, // 10 minutes
    severity: 'medium',
  },
  RESEND_VERIFICATION: {
    actionName: 'resend_verification',
    limit: 5,
    windowMs: 10 * 60 * 1000, // 10 minutes cooldown
    severity: 'medium',
  },
  CHANGE_PASSWORD: {
    actionName: 'change_password',
    limit: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    severity: 'high',
  },
  APPLY_VOUCHER: {
    actionName: 'apply_voucher',
    limit: 20,
    windowMs: 60 * 1000, // 1 minute
    severity: 'medium',
  },
};

export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
  context?: {
    endpoint: string;
    method: string;
    userAgent?: string;
    requestId?: string;
  }
): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
  const now = Date.now();
  const key = `${config.actionName}:${identifier}`;
  const bucket = rateLimitStore.get(key);

  if (!bucket || bucket.resetAt <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + config.windowMs,
    });
    return { allowed: true, remaining: config.limit - 1, resetTime: now + config.windowMs };
  }

  if (bucket.count >= config.limit) {
    // Record one security event per lockout, not one per refused request.
    if (context && !bucket.notified) {
      bucket.notified = true;
      const eventType =
        config.actionName === 'admin_login'
          ? 'admin_bruteforce_attempt'
          : config.actionName === 'user_login'
          ? 'user_bruteforce_attempt'
          : config.actionName === 'user_register'
          ? 'user_registration_bot_attempt'
          : config.actionName === 'forgot_password'
          ? 'user_password_reset_abuse'
          : config.actionName === 'apply_voucher'
          ? 'voucher_abuse_attempt'
          : config.actionName === 'check_order' || config.actionName === 'order_detail'
          ? 'order_enumeration_attempt'
          : config.actionName === 'checkout'
          ? 'checkout_abuse'
          : config.actionName === 'cancel_order'
          ? 'order_cancellation_abuse'
          : 'rate_limit_exceeded';

      await recordSecurityEvent({
        eventType: eventType as any,
        severity: config.severity || 'medium',
        ipAddress: identifier,
        method: context.method,
        endpoint: context.endpoint,
        userAgent: context.userAgent,
        payloadSnippet: `Exceeded rate limit for ${config.actionName}: ${bucket.count} requests`,
        statusCode: 429,
        description: `Rate limit of ${config.limit} reached on ${config.actionName}`,
        requestId: context.requestId,
      });
    }

    return { allowed: false, remaining: 0, resetTime: bucket.resetAt };
  }

  bucket.count += 1;
  if (config.lockoutMs && bucket.count >= config.limit) {
    bucket.resetAt = now + config.lockoutMs;
  }
  return { allowed: true, remaining: config.limit - bucket.count, resetTime: bucket.resetAt };
}

/**
 * Clears an authentication bucket after a successful login. This makes the
 * counter represent consecutive unsuccessful attempts instead of total login
 * traffic from an IP address.
 */
export function resetRateLimit(identifier: string, config: RateLimitConfig): void {
  rateLimitStore.delete(`${config.actionName}:${identifier}`);
}
