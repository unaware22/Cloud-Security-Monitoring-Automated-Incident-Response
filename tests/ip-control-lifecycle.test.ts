import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getIpControlConfiguration,
  getIpControlLifecycleData,
} from '../src/lib/ip-control';

test('keeps lifecycle metadata on a block event', () => {
  const expiresAt = new Date('2026-09-30T15:30:00Z');
  assert.deepEqual(
    getIpControlLifecycleData('block', {
      blockMode: 'temporary',
      timeoutSeconds: 1800,
      expiresAt,
    }),
    { blockMode: 'temporary', timeoutSeconds: 1800, expiresAt }
  );
});

test('clears stale lifecycle metadata on an unblock event', () => {
  assert.deepEqual(
    getIpControlLifecycleData('unblock', {
      blockMode: 'permanent',
      timeoutSeconds: 1800,
      expiresAt: new Date('2026-09-30T15:30:00Z'),
    }),
    { blockMode: null, timeoutSeconds: null, expiresAt: null }
  );
});

test('does not clear existing block metadata when an update omits it', () => {
  assert.deepEqual(getIpControlLifecycleData('block', {}), {});
});

test('allows https or private VPC http for n8n IP control webhook and rejects public http', () => {
  const prevUrl = process.env.N8N_IP_CONTROL_WEBHOOK_URL;
  const prevToken = process.env.N8N_IP_CONTROL_WEBHOOK_TOKEN;
  const validToken = 'a'.repeat(32);

  try {
    process.env.N8N_IP_CONTROL_WEBHOOK_TOKEN = validToken;

    process.env.N8N_IP_CONTROL_WEBHOOK_URL = 'https://n8n.example.org/webhook/saladinshop-ip-control';
    assert.ok(getIpControlConfiguration());

    process.env.N8N_IP_CONTROL_WEBHOOK_URL = 'http://172.31.23.40:5678/webhook/saladinshop-ip-control';
    assert.ok(getIpControlConfiguration());

    process.env.N8N_IP_CONTROL_WEBHOOK_URL = 'http://10.0.1.5:5678/webhook/saladinshop-ip-control';
    assert.ok(getIpControlConfiguration());

    process.env.N8N_IP_CONTROL_WEBHOOK_URL = 'http://public.example.org:5678/webhook/saladinshop-ip-control';
    assert.equal(getIpControlConfiguration(), null);

    process.env.N8N_IP_CONTROL_WEBHOOK_URL = 'http://8.8.8.8:5678/webhook/saladinshop-ip-control';
    assert.equal(getIpControlConfiguration(), null);
  } finally {
    if (prevUrl === undefined) delete process.env.N8N_IP_CONTROL_WEBHOOK_URL;
    else process.env.N8N_IP_CONTROL_WEBHOOK_URL = prevUrl;
    if (prevToken === undefined) delete process.env.N8N_IP_CONTROL_WEBHOOK_TOKEN;
    else process.env.N8N_IP_CONTROL_WEBHOOK_TOKEN = prevToken;
  }
});
