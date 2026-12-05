import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseWazuhTimestamp } from '@/lib/effectiveness';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Called by n8n workflow 1 after the Telegram node (node "Record Alert to
// Dashboard"), with the same X-Security-Automation-Token as the IP response
// sync. One record per Wazuh alert; repeated posts update the same row.

// n8n "Fields Below" keeps the type an expression returns: empty expressions
// become "", and numbers (such as Telegram's message_id) stay numbers.
const optionalText = (max: number) =>
  z.preprocess(
    (v) => {
      if (v === null || v === undefined) return undefined;
      if (typeof v === 'number') return String(v);
      return typeof v === 'string' && v.trim() === '' ? undefined : v;
    },
    z.string().trim().max(max).optional()
  );

const AlertSchema = z.object({
  alert_id: z.coerce.string().trim().min(1).max(240),
  rule_id: z.coerce.string().trim().min(1).max(32),
  rule_level: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.coerce.number().int().min(0).max(16).optional()
  ),
  description: optionalText(500),
  event_type: optionalText(100),
  source_ip: optionalText(45),
  request_id: optionalText(120),
  agent: optionalText(120),
  event_at: optionalText(64),
  alert_at: z.coerce.string().trim().min(10).max(64),
  telegram_ok: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().toLowerCase() === 'true' : v),
    z.boolean()
  ),
  telegram_message_id: optionalText(64),
});

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.SECURITY_AUTOMATION_TOKEN;
  const supplied = req.headers.get('x-security-automation-token');
  if (!expected || expected.length < 32 || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const parsed = AlertSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Bad Request', fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const a = parsed.data;
  const alertAt = parseWazuhTimestamp(a.alert_at);
  if (!alertAt) {
    return NextResponse.json({ error: 'Bad Request', message: 'alert_at is not a valid time.' }, { status: 400 });
  }
  const eventAt = parseWazuhTimestamp(a.event_at);
  const data = {
    ruleId: a.rule_id,
    ruleLevel: a.rule_level ?? null,
    description: a.description ?? null,
    eventType: a.event_type ?? null,
    sourceIp: a.source_ip && a.source_ip !== 'N/A' ? a.source_ip : null,
    requestId: a.request_id ?? null,
    agentName: a.agent ?? null,
    eventAt,
    alertAt,
    telegramOk: a.telegram_ok,
    telegramMessageId: a.telegram_message_id ?? null,
    notifiedAt: new Date(),
  };

  try {
    await prisma.wazuhAlert.upsert({
      where: { alertId: a.alert_id },
      create: { alertId: a.alert_id, ...data },
      update: data,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Alert Record] Unable to persist alert:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
