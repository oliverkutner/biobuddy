import { describe, expect, it } from 'vitest';
import type { CompleteOnboardingOutput } from '#lib/schemas/onboarding.js';
import {
	applyDecision,
	createInitialGameState,
	fastForward,
	getFeedNotifications
} from './engine.js';
import { hashStringToSeed, nextRand } from './rng.js';
import type { GameState } from './types.js';

function onboarding(
	preset: CompleteOnboardingOutput['avatar']['budgetPreset'] = 'broke-intern'
): CompleteOnboardingOutput {
	return {
		account: {
			mode: 'guest',
			handle: 'tester',
			consentBiologicalBackup: false,
			consentAlgorithmicNudges: false
		},
		avatar: {
			displayName: 'Test Subject',
			bodyType: 'average',
			heightCm: 175,
			muscle: 45,
			bodyFat: 35,
			skinTone: 'warm',
			hairStyle: 'messy',
			hairColor: 'espresso',
			expression: 'skeptical',
			outfit: 'hoodie',
			starterItems: ['water-bottle'],
			budgetPreset: preset,
			primaryGoal: 'sanity'
		}
	};
}

function newRun(runId = 'run_test', preset?: Parameters<typeof onboarding>[0]): GameState {
	return createInitialGameState({ runId, playerId: 'p1' }, onboarding(preset)).state;
}

describe('rng', () => {
	it('is deterministic for a given seed', () => {
		expect(nextRand(42)).toEqual(nextRand(42));
		expect(hashStringToSeed('abc')).toBe(hashStringToSeed('abc'));
	});

	it('produces values in [0, 1)', () => {
		let seed = 1;
		for (let i = 0; i < 1000; i++) {
			const r = nextRand(seed);
			expect(r.value).toBeGreaterThanOrEqual(0);
			expect(r.value).toBeLessThan(1);
			seed = r.nextSeed;
		}
	});
});

describe('createInitialGameState', () => {
	it('starts an active run on day 1 with starter habits', () => {
		const s = newRun();
		expect(s.day).toBe(1);
		expect(s.status).toBe('active');
		expect(s.activeHabits.every((h) => h.isStarter)).toBe(true);
	});

	it('derives the same seed for the same run identity', () => {
		expect(newRun('a').rngSeed).toBe(newRun('a').rngSeed);
		expect(newRun('a').rngSeed).not.toBe(newRun('b').rngSeed);
	});
});

describe('feed', () => {
	it('is deterministic for identical state', () => {
		const s = newRun();
		const ids = (st: GameState) => getFeedNotifications(st, 4).map((c) => c.id);
		expect(ids(s)).toEqual(ids(newRun()));
	});

	it('never offers a card that is already adopted', () => {
		const s = newRun();
		const active = new Set(s.activeHabits.map((h) => h.id));
		for (const c of getFeedNotifications(s, 8)) expect(active.has(c.id)).toBe(false);
	});
});

describe('applyDecision', () => {
	it('dismissing a card hides it from the feed', () => {
		const s = newRun();
		const card = getFeedNotifications(s, 1)[0];
		const { state } = applyDecision(s, card.id, 'dismiss');
		expect(getFeedNotifications(state, 8).map((c) => c.id)).not.toContain(card.id);
	});

	it('does not mutate the previous state', () => {
		const s = newRun();
		const before = structuredClone(s);
		const card = getFeedNotifications(s, 1)[0];
		applyDecision(s, card.id, 'dismiss');
		expect(s).toEqual(before);
	});
});

describe('fastForward', () => {
	it('advances the day counter and is reproducible', () => {
		const a = fastForward(newRun(), 7).state;
		const b = fastForward(newRun(), 7).state;
		expect(a.day).toBe(8);
		expect(a).toEqual(b);
	});

	it('keeps core stats inside 0..100', () => {
		let s = newRun();
		for (let i = 0; i < 6 && s.status === 'active'; i++) s = fastForward(s, 7).state;
		for (const k of ['vitality', 'energy', 'stress'] as const) {
			expect(s[k]).toBeGreaterThanOrEqual(0);
			expect(s[k]).toBeLessThanOrEqual(100);
		}
	});

	it('always reaches an ending eventually', () => {
		let s = newRun();
		for (let i = 0; i < 20 && s.status === 'active'; i++) s = fastForward(s, 30).state;
		expect(['bankrupt', 'burnout', 'deadline', 'enlightened']).toContain(s.status);
	});

	it('goes bankrupt when debt passes the limit', () => {
		const s = { ...newRun(), debt: 5000 };
		expect(fastForward(s, 1).state.status).toBe('bankrupt');
	});
});
