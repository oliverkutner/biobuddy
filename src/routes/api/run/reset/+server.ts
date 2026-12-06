import { json } from '@sveltejs/kit';
import { RUN_COOKIE_NAME } from '#lib/server/game-store.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	cookies.delete(RUN_COOKIE_NAME, { path: '/' });
	return json({ ok: true });
};
