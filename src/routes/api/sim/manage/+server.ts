import { json } from '@sveltejs/kit';
import * as v from 'valibot';
import { ManageRunPayloadSchema } from '#lib/schemas/onboarding.js';
import { loadRunBundle, persistRunUpdate, RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import { dropHabit, getFeedNotifications, payDownDebt } from '#lib/sim/engine.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, platform, cookies }) => {
	const runId = cookies.get(RUN_COOKIE_NAME);
	if (!runId) {
		return json({ error: 'No active Biobuddy session found.' }, { status: 401 });
	}

	let rawBody: unknown;
	try {
		rawBody = await request.json();
	} catch {
		return json({ error: 'Invalid JSON payload.' }, { status: 400 });
	}

	const parsed = v.safeParse(ManageRunPayloadSchema, rawBody);
	if (!parsed.success) {
		return json(
			{ error: 'Invalid management payload.', issues: v.flatten(parsed.issues) },
			{ status: 400 }
		);
	}

	const bundle = await loadRunBundle(platform, runId);
	if (!bundle) {
		return json({ error: 'Active run not found in D1.' }, { status: 404 });
	}

	try {
		if (parsed.output.kind === 'drop_habit') {
			const { state, note } = dropHabit(bundle.state, parsed.output.habitId);
			await persistRunUpdate(platform, state, [], {
				dayStart: state.day,
				dayEnd: state.day,
				kind: 'habit_drop',
				title: 'Protocol Pruned',
				summary: { message: note }
			});
			const updated = await loadRunBundle(platform, runId);
			return json({
				state,
				note,
				snapshots: updated?.snapshots ?? bundle.snapshots,
				audits: updated?.audits ?? bundle.audits,
				feed: getFeedNotifications(state, 4)
			});
		} else {
			const { state, note, snapshot } = payDownDebt(bundle.state, parsed.output.amount);
			await persistRunUpdate(platform, state, [snapshot], {
				dayStart: state.day,
				dayEnd: state.day,
				kind: 'debt_payment',
				title: 'PayLater365 Repayment',
				summary: { message: note }
			});
			const updated = await loadRunBundle(platform, runId);
			return json({
				state,
				note,
				snapshots: updated?.snapshots ?? bundle.snapshots,
				audits: updated?.audits ?? bundle.audits,
				feed: getFeedNotifications(state, 4)
			});
		}
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Unable to update protocol.' },
			{ status: 400 }
		);
	}
};
