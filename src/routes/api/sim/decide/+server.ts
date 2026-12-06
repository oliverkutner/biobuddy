import { json } from '@sveltejs/kit';
import * as v from 'valibot';
import { DecisionPayloadSchema } from '#lib/schemas/onboarding.js';
import { loadRunBundle, persistRunUpdate, RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import { applyDecision, getFeedNotifications } from '#lib/sim/engine.js';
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

	const parsed = v.safeParse(DecisionPayloadSchema, rawBody);
	if (!parsed.success) {
		return json({ error: 'Invalid decision payload.', issues: v.flatten(parsed.issues) }, { status: 400 });
	}

	const bundle = await loadRunBundle(platform, runId);
	if (!bundle) {
		return json({ error: 'Active run not found in D1.' }, { status: 404 });
	}

	try {
		const { state, note, snapshot } = applyDecision(
			bundle.state,
			parsed.output.cardId,
			parsed.output.action
		);

		await persistRunUpdate(platform, state, snapshot ? [snapshot] : [], {
			dayStart: state.day,
			dayEnd: state.day,
			kind: 'decision',
			title: parsed.output.action === 'dismiss' ? 'Dismissed Offer' : 'Adopted Protocol',
			summary: { message: note }
		});

		const updatedBundle = await loadRunBundle(platform, runId);
		return json({
			state,
			note,
			snapshots: updatedBundle?.snapshots ?? bundle.snapshots,
			audits: updatedBundle?.audits ?? bundle.audits,
			feed: getFeedNotifications(state, 4)
		});
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Unable to apply decision.' },
			{ status: 400 }
		);
	}
};
