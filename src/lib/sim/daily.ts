import type { BudgetPreset } from '#lib/schemas/onboarding.js';
import { hashStringToSeed } from './rng.js';

/**
 * Daily Protocol: every player gets the same seed, scenario and avatar for a given local date,
 * so runs are comparable and shareable ("I survived today's protocol with $412 net worth").
 */
const DAILY_PRESETS: BudgetPreset[] = [
	'broke-intern',
	'mid-burnout',
	'credit-curious',
	'night-shift',
	'suburban-parent',
	'nomad-minimalist'
];

/** Local calendar date as YYYY-MM-DD (the player's "today", not UTC). */
export function localDateKey(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function dailyPresetFor(dateKey: string): BudgetPreset {
	return DAILY_PRESETS[hashStringToSeed(`preset:${dateKey}`) % DAILY_PRESETS.length];
}
