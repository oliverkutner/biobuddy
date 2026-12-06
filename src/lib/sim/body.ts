/**
 * Your body is a build, not a score. Every stat trades one perk for one cost,
 * so no build is strictly best (and none is a penalty for existing):
 *
 * - Muscle: workouts are cheaper and calm you more, meals refuel you more,
 *   but you burn energy faster all day ("gains require groceries").
 * - Body fat: reserves keep stress and hourly energy burn down,
 *   but workouts cost more energy.
 * - Height: tall earns the (sadly real) height premium on pay but hangs off cheap
 *   mattresses; compact fits any bed perfectly.
 *
 * Workouts and food reshape the body over a run, and the 3D avatar follows.
 */
import type { GameState } from './types';

type BodyStats = Pick<GameState['avatar'], 'muscle' | 'bodyFat' | 'heightCm'>;

export const TALL_CM = 188;
export const COMPACT_CM = 165;
export const AVERAGE_BUILD = { muscle: 45, bodyFat: 35, heightCm: 175 };

export interface BodyTraits {
	workoutEnergyMult: number;
	workoutStressMult: number;
	mealEnergyMult: number;
	energyDrainMult: number;
	stressGainMult: number;
	gigPayMult: number;
	/** Energy added to each bed rest; tall players lose it unless they own a real bedframe */
	bedEnergyBonus: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function bodyTraits(avatar: BodyStats, roomUpgrades: readonly string[] = []): BodyTraits {
	const m = (avatar.muscle ?? 45) / 100;
	const f = (avatar.bodyFat ?? 35) / 100;
	const h = avatar.heightCm ?? 175;
	const tall = h >= TALL_CM;
	const compact = h <= COMPACT_CM;
	return {
		workoutEnergyMult: round2((1.2 - 0.4 * m) * (1 + 0.25 * f)),
		workoutStressMult: round2(0.9 + 0.3 * m),
		mealEnergyMult: round2(1 + 0.25 * m),
		energyDrainMult: round2(1 + 0.2 * m - 0.15 * f),
		stressGainMult: round2(1 - 0.12 * f),
		gigPayMult: tall ? 1.06 : 1,
		bedEnergyBonus: compact ? 2 : tall && !roomUpgrades.includes('upg-bedframe') ? -2 : 0
	};
}

export type BodyEvent = 'workout' | 'junk-food' | 'clean-food';

/** How one action reshapes the body (muscle and body fat stay within 0–100) */
export function evolveBody<A extends BodyStats>(avatar: A, event: BodyEvent, scale = 1): A {
	const muscle = avatar.muscle ?? 45;
	const fat = avatar.bodyFat ?? 35;
	const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
	switch (event) {
		case 'workout':
			return { ...avatar, muscle: clamp(muscle + 0.9 * scale), bodyFat: clamp(fat - 0.5 * scale) };
		case 'junk-food':
			return { ...avatar, bodyFat: clamp(fat + 0.7) };
		case 'clean-food':
			return { ...avatar, bodyFat: clamp(fat - 0.2) };
	}
}

/** Signed percent vs. an average build, e.g. 1.09 → "+9%" */
export function pctDelta(mult: number): string {
	const pct = Math.round((mult - 1) * 100);
	return pct === 0 ? '±0%' : `${pct > 0 ? '+' : ''}${pct}%`;
}

export interface BodyEffectLine {
	label: string;
	value: string;
	/** true when this number helps you */
	good: boolean;
}

/** Human-readable effects for the Mirror, always computed from the same numbers the sim uses */
export function bodyEffectLines(
	avatar: BodyStats,
	roomUpgrades: readonly string[] = []
): BodyEffectLine[] {
	const t = bodyTraits(avatar, roomUpgrades);
	// Relative to an average build, so the default character reads ±0% across the board
	const avg = bodyTraits(AVERAGE_BUILD);
	const rel = (k: keyof BodyTraits) => t[k] / avg[k];
	const line = (label: string, k: keyof BodyTraits, higherIsGood: boolean): BodyEffectLine => ({
		label,
		value: pctDelta(rel(k)),
		good: higherIsGood ? rel(k) >= 1 : rel(k) <= 1
	});
	const lines: BodyEffectLine[] = [
		line('Workout energy cost', 'workoutEnergyMult', false),
		line('Workout stress relief', 'workoutStressMult', true),
		line('Energy from meals', 'mealEnergyMult', true),
		line('Hourly energy burn', 'energyDrainMult', false),
		line('Stress build-up', 'stressGainMult', false)
	];
	if (t.gigPayMult !== 1) {
		lines.push({ label: 'Height premium on pay', value: pctDelta(t.gigPayMult), good: true });
	}
	if (t.bedEnergyBonus !== 0) {
		lines.push({
			label: t.bedEnergyBonus > 0 ? 'Fits any bed' : 'Feet hang off the bed',
			value: `${t.bedEnergyBonus > 0 ? '+' : ''}${t.bedEnergyBonus} Energy/rest`,
			good: t.bedEnergyBonus > 0
		});
	}
	return lines;
}
