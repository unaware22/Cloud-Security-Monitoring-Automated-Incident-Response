import crypto from 'node:crypto';
import net from 'node:net';
import { config } from './config.js';

export type IpControlActionName = 'block' | 'unblock';
export type IpControlStatus =
  | 'pending'
  | 'blocked'
  | 'already_blocked'
  | 'unblocked'
  | 'already_unblocked'
  | 'rejected'
  | 'failed';

export type IpControlBlockMode = 'temporary' | 'permanent';

export function isPublicIpv4(value: string): boolean {
  if (net.isIP(value) !== 4) return false;
  const [first, second, third] = value.split('.').map(Number);
  if (first === 0 || first === 10 || first === 127 || first >= 224) return false;
  if (first === 100 && second >= 64 && second <= 127) return false;
  if (first === 169 && second === 254) return false;
  if (first === 172 && second >= 16 && second <= 31) return false;
  if (first === 192 && second === 168) return false;
  if (first === 192 && second === 0 && third === 2) return false;
  if (first === 198 && (second === 18 || second === 19)) return false;
  if (first === 198 && second === 51 && third === 100) return false;
  if (first === 203 && second === 0 && third === 113) return false;
  return true;
}

function isPrivateVpcOrLoopbackIpv4(value: string): boolean {
  if (net.isIP(value) !== 4) return false;
  const [first, second] = value.split('.').map(Number);
  if (first === 10 || first === 127) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 192 && second === 168) return true;
  return false;
}

export function buildIpControlExternalId(
  action: IpControlActionName,
  alertId: string,
): string {
  return crypto.createHash('sha256').update(`${action}:${alertId}`).digest('hex');
}

export function getIpControlConfiguration(): {
  webhookUrl: string;
  webhookToken: string;
} | null {
  const webhookUrl = config.n8nIpControlWebhookUrl;
  const webhookToken = config.n8nIpControlWebhookToken;
  if (!webhookUrl || !webhookToken || webhookToken.length < 32) return null;

  try {
    const parsed = new URL(webhookUrl);
    const isHttps = parsed.protocol === 'https:';
    const isPrivateVpcHttp =
      parsed.protocol === 'http:' && isPrivateVpcOrLoopbackIpv4(parsed.hostname);
    if (!isHttps && !isPrivateVpcHttp) return null;
  } catch {
    return null;
  }

  return { webhookUrl, webhookToken };
}
