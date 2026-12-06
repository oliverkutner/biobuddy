import { json } from '@sveltejs/kit';
import * as v from 'valibot';
import { FastForwardPayloadSchema } from '#lib/schemas/onboarding.js';
import { loadRunBundle, persistRunUpdate, RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import { fastForward, getFeedNotifications } from '#lib/sim/engine.js';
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

	const parsed = v.safeParse(FastForwardPayloadSchema, rawBody);
	if (!parsed.success) {
		return json(
			{ error: 'Invalid fast-forward interval.', issues: v.flatten(parsed.issues) },
			{ status: 400 }
		);
	}

	const bundle = await loadRunBundle(platform, runId);
	if (!bundle) {
		return json({ error: 'Active run not found in D1.' }, { status: 404 });
	}

	const { state, milestones, audit } = fastForward(bundle.state, parsed.output.days);

	await persistRunUpdate(platform, state, milestones, {
		dayStart: audit.dayStart,
		dayEnd: audit.dayEnd,
		kind: 'fast_forward',
		title: `+${parsed.output.days}d Executive Audit: ${audit.headline}`,
		summary: audit
	});

	const updatedBundle = await loadRunBundle(platform, runId);

	return json({
		state,
		audit,
		snapshots: updatedBundle?.snapshots ?? [...bundle.snapshots, ...milestones],
		audits: updatedBundle?.audits ?? bundle.audits,
		feed: getFeedNotifications(state, 4)
	});
};
