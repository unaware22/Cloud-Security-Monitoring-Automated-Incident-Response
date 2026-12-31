import crypto from 'node:crypto';
import { config } from './config.js';

export const DEVICE_COOKIE_NAME = 'sv_did';
export const DEVICE_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 3600;
export const DEVICE_BAN_DURATION_MS = 30 * 60 * 1000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function signDeviceId(deviceId: string): string {
  return crypto
    .createHmac('sha256', `device-cookie:${config.deviceCookieSecret}`)
    .update(deviceId)
    .digest('base64url');
}

export function verifyDeviceCookie(value: string | undefined): string | null {
  if (!value) return null;
  const sep = value.indexOf('.');
  if (sep <= 0) return null;
  const deviceId = value.slice(0, sep);
  const sig = value.slice(sep + 1);
  if (!UUID_PATTERN.test(deviceId)) return null;

  const expected = Buffer.from(signDeviceId(deviceId));
  const supplied = Buffer.from(sig);
  if (expected.length !== supplied.length) return null;
  return crypto.timingSafeEqual(expected, supplied) ? deviceId : null;
}

export function issueDeviceCookie(): { deviceId: string; cookieValue: string } {
  const deviceId = crypto.randomUUID();
  return {
    deviceId,
    cookieValue: `${deviceId}.${signDeviceId(deviceId)}`,
  };
}

export function deviceReference(deviceId: string): string {
  return crypto.createHash('sha256').update(`ref:${deviceId}`).digest('hex').slice(0, 12);
}

export function accountReference(emailOrId: string): string {
  return crypto
    .createHash('sha256')
    .update(`acct:${emailOrId.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 12);
}
