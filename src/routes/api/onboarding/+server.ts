import { json } from '@sveltejs/kit';
import * as v from 'valibot';
import { CompleteOnboardingSchema } from '#lib/schemas/onboarding.js';
import { getDb, requireD1 } from '#lib/server/db/index.js';
import { auditLogs, players, runs, snapshots } from '#lib/server/db/schema.js';
import { hashPasswordSha256, RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import { createInitialGameState, getFeedNotifications } from '#lib/sim/engine.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, platform, cookies }) => {
	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const parsed = v.safeParse(CompleteOnboardingSchema, rawBody);
	if (!parsed.success) {
		return json(
			{
				error: 'Validation failed on server.',
				issues: v.flatten(parsed.issues)
			},
			{ status: 400 }
		);
	}

	const data = parsed.output;
	const db = getDb(requireD1(platform));
	const playerId = crypto.randomUUID();
	const runId = crypto.randomUUID();
	const now = new Date();

	const passwordHash =
		data.account.mode === 'fruitid' ? await hashPasswordSha256(data.account.password) : null;

	const { state, initialSnapshot } = createInitialGameState({ runId, playerId }, data);

	await db.insert(players).values({
		id: playerId,
		mode: data.account.mode,
		handle: state.handle,
		email: data.account.mode === 'fruitid' ? data.account.email : null,
		passwordHash,
		consentBiologicalBackup: data.account.consentBiologicalBackup,
		consentAlgorithmicNudges: data.account.consentAlgorithmicNudges,
		createdAt: now
	});

	await db.insert(runs).values({
		id: runId,
		playerId,
		displayName: state.displayName,
		avatarJson: JSON.stringify(state.avatar),
		day: state.day,
		vitality: state.vitality,
		energy: state.energy,
		stress: state.stress,
		cash: state.cash,
		debt: state.debt,
		debtApr: state.debtApr,
		dailyIncome: state.dailyIncome,
		dailyLivingCost: state.dailyLivingCost,
		routineMinutes: state.routineMinutes,
		frictionTolerance: state.frictionTolerance,
		maxSlots: state.maxSlots,
		activeHabitsJson: JSON.stringify(state.activeHabits),
		dismissedIdsJson: JSON.stringify(state.dismissedIds),
		rngSeed: state.rngSeed,
		totalSpentOnGrifts: state.totalSpentOnGrifts,
		totalInterestPaid: state.totalInterestPaid,
		totalFundamentalsAdopted: state.totalFundamentalsAdopted,
		status: state.status,
		updatedAt: now
	});

	await db.insert(snapshots).values({
		id: crypto.randomUUID(),
		runId,
		day: initialSnapshot.day,
		vitality: initialSnapshot.vitality,
		energy: initialSnapshot.energy,
		stress: initialSnapshot.stress,
		cash: initialSnapshot.cash,
		debt: initialSnapshot.debt,
		netWorth: initialSnapshot.netWorth,
		routineMinutes: initialSnapshot.routineMinutes,
		eventNote: initialSnapshot.eventNote,
		createdAt: now
	});

	await db.insert(auditLogs).values({
		id: crypto.randomUUID(),
		runId,
		dayStart: 1,
		dayEnd: 1,
		kind: 'decision',
		title: 'Subject Enrolled in Biobuddy Protocol',
		summaryJson: JSON.stringify({
			message: `Enrolled as ${state.displayName} (${state.avatar.bodyType}) with $${state.cash.toFixed(0)} cash and ${state.activeHabits.length} starter item(s).`
		}),
		createdAt: now
	});

	cookies.set(RUN_COOKIE_NAME, runId, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: false,
		maxAge: 60 * 60 * 24 * 30
	});

	return json({
		state,
		snapshots: [initialSnapshot],
		feed: getFeedNotifications(state, 4),
		audits: []
	});
};
