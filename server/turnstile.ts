import { config } from './config.js';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type TurnstileResponse = {
  success: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
};

export type TurnstileVerificationResult = {
  success: boolean;
  errorCodes: string[];
};

function hasConfiguredValue(value: string): boolean {
  return Boolean(value && !value.includes('REPLACE_ME'));
}

export function getTurnstileConfigurationStatus(): {
  enabled: boolean;
  misconfigured: boolean;
  siteKey: string;
} {
  const secretConfigured = hasConfiguredValue(config.turnstileSecretKey);
  const siteKeyConfigured = hasConfiguredValue(config.turnstileSiteKey);
  return {
    enabled: secretConfigured && siteKeyConfigured,
    misconfigured: secretConfigured !== siteKeyConfigured,
    siteKey: siteKeyConfigured ? config.turnstileSiteKey : '',
  };
}

function isPrivateOrLocalIp(ip?: string): boolean {
  if (!ip) return true;
  const cleanIp = ip.trim().toLowerCase().replace(/^::ffff:/, '');
  if (
    cleanIp === '127.0.0.1' ||
    cleanIp === '::1' ||
    cleanIp === 'localhost' ||
    cleanIp === 'unknown'
  ) {
    return true;
  }
  if (/^10\./.test(cleanIp)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(cleanIp)) return true;
  if (/^192\.168\./.test(cleanIp)) return true;
  if (/^(169\.254|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./.test(cleanIp)) return true;
  return false;
}

function matchesTurnstileAction(
  resultAction: string | undefined,
  expectedAction: string | string[],
): boolean {
  if (!resultAction) return true;
  const normalize = (act: string) =>
    act.toLowerCase().replace(/[-_]/g, '').replace(/^user/, '');
  const normResult = normalize(resultAction);
  const targets = Array.isArray(expectedAction) ? expectedAction : [expectedAction];
  return targets.some((target) => {
    if (!target) return true;
    return (
      resultAction.toLowerCase() === target.toLowerCase() ||
      normResult === normalize(target)
    );
  });
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string,
  expectedAction: string | string[] = 'checkout',
): Promise<TurnstileVerificationResult> {
  const secret = config.turnstileSecretKey;
  if (!secret || !token) {
    return { success: false, errorCodes: ['missing-input'] };
  }

  const formData = new URLSearchParams({ secret, response: token });
  if (remoteIp && !isPrivateOrLocalIp(remoteIp)) {
    formData.set('remoteip', remoteIp.replace(/^::ffff:/, ''));
  }

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return { success: false, errorCodes: [`siteverify-http-${response.status}`] };
    }
    const result = (await response.json()) as TurnstileResponse;
    const errorCodes = result['error-codes'] ?? [];
    if (!result.success) {
      return { success: false, errorCodes };
    }
    if (!matchesTurnstileAction(result.action, expectedAction)) {
      return { success: false, errorCodes: [...errorCodes, 'action-mismatch'] };
    }
    const expectedHosts = config.turnstileExpectedHostnames;
    const verifiedHost = (result.hostname ?? '').trim().toLowerCase().replace(/\.$/, '');
    if (expectedHosts.size > 0 && verifiedHost && !expectedHosts.has(verifiedHost)) {
      return { success: false, errorCodes: [...errorCodes, 'hostname-mismatch'] };
    }
    return { success: true, errorCodes: [] };
  } catch {
    return { success: false, errorCodes: ['siteverify-unavailable'] };
  }
}
