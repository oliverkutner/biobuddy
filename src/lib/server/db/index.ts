import { env } from 'cloudflare:workers';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export const getDb = (d1: D1Database) => drizzle(d1, { schema });

export type AppDatabase = ReturnType<typeof getDb>;

export function requireD1(platform?: App.Platform): D1Database {
	const d1 = platform?.env?.DB ?? env.DB;
	if (!d1) {
		throw new Error('Cloudflare D1 binding "DB" is unavailable in cloudflare:workers env.');
	}
	return d1;
}
