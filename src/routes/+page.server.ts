import { loadRunBundle, RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import { getFeedNotifications } from '#lib/sim/engine.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, platform }) => {
	const runId = cookies.get(RUN_COOKIE_NAME);
	if (!runId) {
		return {
			activeRun: null
		};
	}

	try {
		const bundle = await loadRunBundle(platform, runId);
		if (!bundle) {
			return { activeRun: null };
		}
		return {
			activeRun: {
				state: bundle.state,
				snapshots: bundle.snapshots,
				audits: bundle.audits,
				feed: getFeedNotifications(bundle.state, 4)
			}
		};
	} catch {
		return { activeRun: null };
	}
};
