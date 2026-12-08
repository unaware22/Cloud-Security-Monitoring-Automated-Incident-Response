import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth';
import {
  GRACE_AFTER_MS,
  SCENARIO_IDS,
  SCENARIOS,
  WINDOW_BEFORE_MS,
  evaluateRun,
  labelFor,
  summarize,
} from '@/lib/effectiveness';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function hasValidOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0].trim();
  const requestHost = forwardedHost || req.headers.get('host');
  if (!requestHost) return false;
  try {
    return new URL(origin).host === requestHost;
  } catch {
    return false;
  }
}

const ipv4 = z
  .string()
  .trim()
  .regex(/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/, 'IP harus IPv4');

const CreateSchema = z.object({
  version: z.string().trim().min(1).max(20).default('V1'),
  scenario: z.enum(SCENARIO_IDS),
  wazuhState: z.enum(['on', 'off']).default('on'),
  variant: z.string().trim().max(120).optional(),
  testerIp: z.union([ipv4, z.literal('')]).optional(),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  finish: z.boolean().optional(),
  dashboardMatch: z.boolean().nullable().optional(),
  note: z.string().trim().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const versions = (
    await prisma.effectivenessRun.findMany({ distinct: ['version'], select: { version: true } })
  ).map((v) => v.version);
  const version = req.nextUrl.searchParams.get('version') || [...versions].sort().pop() || 'V1';

  const runs = await prisma.effectivenessRun.findMany({
    where: { version },
    orderBy: { startedAt: 'desc' },
    take: 1000,
  });

  const now = new Date();
  let alerts: Awaited<ReturnType<typeof prisma.wazuhAlert.findMany>> = [];
  let blocks: Awaited<ReturnType<typeof prisma.ipControlAction.findMany>> = [];
  if (runs.length > 0) {
    const from = new Date(Math.min(...runs.map((r) => r.startedAt.getTime())) - WINDOW_BEFORE_MS);
    const to = new Date(Math.max(...runs.map((r) => (r.endedAt ?? now).getTime())) + GRACE_AFTER_MS);
    [alerts, blocks] = await Promise.all([
      prisma.wazuhAlert.findMany({ where: { alertAt: { gte: from, lte: to } } }),
      prisma.ipControlAction.findMany({
        where: { action: 'block', status: 'blocked', createdAt: { gte: from, lte: to } },
      }),
    ]);
  }

  const evaluations = runs.map((run) => evaluateRun(run, alerts, blocks, now));

  // An attack run closes itself once its target alert is recorded: endedAt
  // becomes the alert time, so blocks and Telegram results that arrive within
  // the next 120 seconds still count. Normal runs, and attacks that are never
  // detected (FN), are still closed with the Selesai button.
  for (const [i, run] of runs.entries()) {
    const alert = evaluations[i].alert;
    if (run.endedAt || run.label !== 'attack' || !alert) continue;
    const endedAt = new Date(Math.max(alert.alertAt.getTime(), run.startedAt.getTime()));
    await prisma.effectivenessRun.updateMany({ where: { id: run.id, endedAt: null }, data: { endedAt } });
    runs[i] = { ...run, endedAt };
    evaluations[i] = evaluateRun(runs[i], alerts, blocks, now);
  }

  // Metrics come from the runs made with Wazuh on. The runs made with Wazuh
  // off are summarized separately, only to compare the two conditions.
  const pick = (state: 'on' | 'off', scenario?: string) =>
    evaluations.filter((_, i) => runs[i].wazuhState === state && (!scenario || runs[i].scenario === scenario));
  const byScenario = SCENARIOS.map((s) => summarize(s.id, pick('on', s.id)));
  const byScenarioOff = SCENARIOS.map((s) => summarize(s.id, pick('off', s.id)));

  return NextResponse.json({
    success: true,
    data: {
      version,
      versions: versions.includes(version) ? versions : [...versions, version],
      scenarios: SCENARIOS,
      runs: runs.map((run, i) => ({ ...run, evaluation: evaluations[i] })),
      summary: { byScenario, total: summarize('TOTAL', pick('on')), byScenarioOff },
      alertsLast24h: await prisma.wazuhAlert.count({
        where: { alertAt: { gte: new Date(now.getTime() - 24 * 3600 * 1000) } },
      }),
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasValidOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Bad Request', message: 'Data percobaan tidak valid.', fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const run = await prisma.effectivenessRun.create({
    data: {
      version: parsed.data.version,
      scenario: parsed.data.scenario,
      label: labelFor(parsed.data.scenario),
      wazuhState: parsed.data.wazuhState,
      variant: parsed.data.variant || null,
      testerIp: parsed.data.testerIp || null,
      createdBy: session.email,
    },
  });
  return NextResponse.json({ success: true, data: run });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasValidOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = UpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Bad Request', message: 'Data tidak valid.' }, { status: 400 });
  }

  const { id, finish, dashboardMatch, note } = parsed.data;
  const existing = await prisma.effectivenessRun.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not Found' }, { status: 404 });

  const run = await prisma.effectivenessRun.update({
    where: { id },
    data: {
      ...(finish && !existing.endedAt ? { endedAt: new Date() } : {}),
      ...(dashboardMatch !== undefined ? { dashboardMatch } : {}),
      ...(note !== undefined ? { note: note || null } : {}),
    },
  });
  return NextResponse.json({ success: true, data: run });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasValidOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = req.nextUrl.searchParams.get('id') || '';
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }
  await prisma.effectivenessRun.deleteMany({ where: { id } });
  return NextResponse.json({ success: true });
}
