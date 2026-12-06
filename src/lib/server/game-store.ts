import { asc, desc, eq } from 'drizzle-orm';
import type { AvatarBuilderOutput } from '#lib/schemas/onboarding.js';
import type {
	ActiveHabit,
	AuditLogEntry,
	DismissedRecord,
	ExecutiveAudit,
	GameState,
	RunStatus,
	TelemetryPoint
} from '#lib/sim/types.js';
import { getDb, requireD1 } from './db';
import { auditLogs, players, runs, snapshots, type RunRow } from './db/schema';

export const RUN_COOKIE_NAME = 'biobuddy_run_id';

export async function hashPasswordSha256(password: string): Promise<string> {
	const data = new TextEncoder().encode(`biobuddy-salt-v1:${password}`);
	const hashBuffer = await crypto.subtle.digest('SHA-256', data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hydrateRun(run: RunRow, player: { handle: string; mode: string }): GameState {
	const avatar = JSON.parse(run.avatarJson) as AvatarBuilderOutput;
	const activeHabits = JSON.parse(run.activeHabitsJson) as ActiveHabit[];
	const dismissedIds = JSON.parse(run.dismissedIdsJson) as DismissedRecord[];

	return {
		runId: run.id,
		playerId: run.playerId,
		handle: player.handle,
		mode: player.mode === 'fruitid' ? 'fruitid' : 'guest',
		displayName: run.displayName,
		avatar,
		day: run.day,
		vitality: run.vitality,
		energy: run.energy,
		stress: run.stress,
		cash: run.cash,
		debt: run.debt,
		debtApr: run.debtApr,
		dailyIncome: run.dailyIncome,
		dailyLivingCost: run.dailyLivingCost,
		routineMinutes: run.routineMinutes,
		frictionTolerance: run.frictionTolerance,
		maxSlots: run.maxSlots,
		activeHabits,
		dismissedIds,
		rngSeed: run.rngSeed,
		totalSpentOnGrifts: run.totalSpentOnGrifts,
		totalInterestPaid: run.totalInterestPaid,
		totalFundamentalsAdopted: run.totalFundamentalsAdopted,
		status: (run.status as RunStatus) || 'active'
	};
}

export async function loadRunBundle(
	platform: App.Platform | undefined,
	runId: string
): Promise<{
	state: GameState;
	snapshots: TelemetryPoint[];
	audits: AuditLogEntry[];
} | null> {
	const db = getDb(requireD1(platform));
	const runRows = await db.select().from(runs).where(eq(runs.id, runId)).limit(1);
	if (runRows.length === 0) return null;

	const run = runRows[0];
	const playerRows = await db
		.select({ handle: players.handle, mode: players.mode })
		.from(players)
		.where(eq(players.id, run.playerId))
		.limit(1);

	const player = playerRows[0] ?? { handle: 'subject', mode: 'guest' };
	const state = hydrateRun(run, player);

	const snapRows = await db
		.select()
		.from(snapshots)
		.where(eq(snapshots.runId, runId))
		.orderBy(asc(snapshots.day), asc(snapshots.createdAt));

	const auditRows = await db
		.select()
		.from(auditLogs)
		.where(eq(auditLogs.runId, runId))
		.orderBy(desc(auditLogs.createdAt))
		.limit(20);

	const telemetry: TelemetryPoint[] = snapRows.map((s) => ({
		day: s.day,
		vitality: s.vitality,
		energy: s.energy,
		stress: s.stress,
		cash: s.cash,
		debt: s.debt,
		netWorth: s.netWorth,
		routineMinutes: s.routineMinutes,
		eventNote: s.eventNote
	}));

	const audits: AuditLogEntry[] = auditRows.map((a) => ({
		id: a.id,
		dayStart: a.dayStart,
		dayEnd: a.dayEnd,
		kind: a.kind as AuditLogEntry['kind'],
		title: a.title,
		summary: JSON.parse(a.summaryJson) as AuditLogEntry['summary'],
		createdAt: a.createdAt instanceof Date ? a.createdAt.getTime() : Number(a.createdAt)
	}));

	return { state, snapshots: telemetry, audits };
}

export async function persistRunUpdate(
	platform: App.Platform | undefined,
	state: GameState,
	newSnapshots: TelemetryPoint[],
	auditEntry?: {
		dayStart: number;
		dayEnd: number;
		kind: AuditLogEntry['kind'];
		title: string;
		summary: ExecutiveAudit | { message: string; category?: string; cost?: number };
	}
): Promise<void> {
	const db = getDb(requireD1(platform));
	const now = new Date();

	await db
		.update(runs)
		.set({
			day: state.day,
			vitality: state.vitality,
			energy: state.energy,
			stress: state.stress,
			cash: state.cash,
			debt: state.debt,
			routineMinutes: state.routineMinutes,
			activeHabitsJson: JSON.stringify(state.activeHabits),
			dismissedIdsJson: JSON.stringify(state.dismissedIds),
			rngSeed: state.rngSeed,
			totalSpentOnGrifts: state.totalSpentOnGrifts,
			totalInterestPaid: state.totalInterestPaid,
			totalFundamentalsAdopted: state.totalFundamentalsAdopted,
			status: state.status,
			updatedAt: now
		})
		.where(eq(runs.id, state.runId));

	if (newSnapshots.length > 0) {
		// Cloudflare D1 caps bound SQL parameters at 100 per query (12 cols/row -> chunk by 5 = 60 params max)
		const CHUNK_SIZE = 5;
		for (let i = 0; i < newSnapshots.length; i += CHUNK_SIZE) {
			const chunk = newSnapshots.slice(i, i + CHUNK_SIZE);
			await db.insert(snapshots).values(
				chunk.map((snap, idx) => ({
					id: crypto.randomUUID(),
					runId: state.runId,
					day: snap.day,
					vitality: snap.vitality,
					energy: snap.energy,
					stress: snap.stress,
					cash: snap.cash,
					debt: snap.debt,
					netWorth: snap.netWorth,
					routineMinutes: snap.routineMinutes,
					eventNote: snap.eventNote,
					createdAt: new Date(now.getTime() + i + idx)
				}))
			);
		}
	}

	if (auditEntry) {
		await db.insert(auditLogs).values({
			id: crypto.randomUUID(),
			runId: state.runId,
			dayStart: auditEntry.dayStart,
			dayEnd: auditEntry.dayEnd,
			kind: auditEntry.kind,
			title: auditEntry.title,
			summaryJson: JSON.stringify(auditEntry.summary),
			createdAt: now
		});
	}
}
