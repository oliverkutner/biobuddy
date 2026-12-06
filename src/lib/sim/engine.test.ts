import { describe, expect, it } from 'vitest';
import type { CompleteOnboardingOutput } from '#lib/schemas/onboarding.js';
import {
	adTargetReason,
	applyDecision,
	createInitialGameState,
	fastForward,
	getFeedNotifications
} from './engine.js';
import { applyHoursSpent, needWarning } from './bills.js';
import { dailyPresetFor, localDateKey } from './daily.js';
import { NOTIFICATION_MAP } from './deck.js';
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
			sex: 'unspecified',
			heightCm: 175,
			muscle: 45,
			bodyFat: 35,
			skinTone: 'warm',
			hairStyle: 'messy',
			hairColor: 'espresso',
			expression: 'skeptical',
			pants: 'joggers',
			shoes: 'sneakers',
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

describe('daily protocol', () => {
	it('gives every player the same seed and feed for a date', () => {
		const a = createInitialGameState({ runId: 'r1', playerId: 'p1' }, onboarding(), {
			dailySeed: '2026-12-06'
		}).state;
		const b = createInitialGameState({ runId: 'r2', playerId: 'p2' }, onboarding(), {
			dailySeed: '2026-12-06'
		}).state;
		expect(a.rngSeed).toBe(b.rngSeed);
		expect(getFeedNotifications(a, 4)).toEqual(getFeedNotifications(b, 4));
		expect(a.dailySeed).toBe('2026-12-06');
	});

	it('picks a stable scenario per date and formats local dates', () => {
		expect(dailyPresetFor('2026-12-06')).toBe(dailyPresetFor('2026-12-06'));
		expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
	});
});

describe('escalation cards', () => {
	it('are only offered while the base grift is active', () => {
		const s = newRun();
		const pool = (st: GameState) => getFeedNotifications(st, 40).map((c) => c.id);
		expect(pool(s)).not.toContain('mouth-tape-pro-plus');
		const hooked = applyDecision({ ...s, cash: 500 }, 'mouth-tape-sealer', 'adopt').state;
		expect(pool(hooked)).toContain('mouth-tape-pro-plus');
	});
});

describe('algorithmic nudges consent', () => {
	it('surfaces more grifts across a month of feeds', () => {
		const griftCount = (consent: boolean) => {
			let total = 0;
			const base = { ...newRun(), nudgesConsent: consent };
			for (let day = 1; day <= 60; day++) {
				total += getFeedNotifications({ ...base, day }, 4).filter(
					(c) => c.category === 'grift'
				).length;
			}
			return total;
		};
		expect(griftCount(true)).toBeGreaterThan(griftCount(false));
	});

	it('is read from the signup choice', () => {
		const input = onboarding();
		input.account.consentAlgorithmicNudges = true;
		expect(createInitialGameState({ runId: 'r', playerId: 'p' }, input).state.nudgesConsent).toBe(
			true
		);
	});
});

describe('delayed reveals', () => {
	it('names a grift when its hype wears off on day 6', () => {
		let s = applyDecision({ ...newRun(), cash: 500 }, 'mouth-tape-sealer', 'adopt').state;
		const seen: string[] = [];
		for (let i = 0; i < 7; i++) {
			s = fastForward(s, 1).state;
			seen.push(...(s.lastDailyRecap?.reveals ?? []));
		}
		expect(seen.some((r) => r.includes('Mouth-Tape') && r.includes('hype wore off'))).toBe(true);
	});
});

describe('mom and paylater', () => {
	it('only comments when the bond is high', () => {
		const card = 'step-coach-premium';
		const low = newRun();
		expect(applyDecision(low, card, 'adopt_paylater').note).not.toContain('Mom');
		const close: GameState = {
			...low,
			relationships: { ...low.relationships!, mom: { ...low.relationships!.mom, bond: 90 } }
		};
		expect(applyDecision(close, card, 'adopt_paylater').note).toContain('Mom texted');
	});
});

describe('disguised cards', () => {
	it('wear a different tag than their true category', () => {
		for (const id of ['step-coach-premium', 'doctors-hate-water']) {
			const card = NOTIFICATION_MAP.get(id)!;
			expect(card.looksLike).toBeDefined();
			expect(card.looksLike).not.toBe(card.category);
		}
	});
});

describe('turn-based hours', () => {
	it('drains needs only for hours an action spent', () => {
		const before = { ...newRun(), hourOfDay: 10 };
		const after = { ...before, hourOfDay: 13 };
		const spent = applyHoursSpent(before, after);
		expect(spent.hourOfDay).toBe(13);
		expect(spent.energy).toBeLessThan(before.energy);
		expect(applyHoursSpent(before, { ...before })).toEqual(before);
	});

	it('drains more for more hours spent', () => {
		const before = { ...newRun(), hourOfDay: 9 };
		const short = applyHoursSpent(before, { ...before, hourOfDay: 10 });
		const long = applyHoursSpent(before, { ...before, hourOfDay: 15 });
		expect(long.energy).toBeLessThan(short.energy);
	});

	it('warns once when a need crosses its danger line', () => {
		const base = newRun();
		expect(needWarning({ ...base, energy: 40 }, { ...base, energy: 20 })).not.toBeNull();
		expect(needWarning({ ...base, energy: 20 }, { ...base, energy: 18 })).toBeNull();
	});
});

describe('ad targeting', () => {
	const card = (id: string) => {
		const found = NOTIFICATION_MAP.get(id);
		if (!found) throw new Error(`missing card ${id}`);
		return found;
	};

	it('targets short players with height ads and discloses why', () => {
		const short = { sex: 'unspecified' as const, heightCm: 162, bodyFat: 30 };
		const tall = { ...short, heightCm: 185 };
		expect(adTargetReason(card('heightmaxx-insoles'), short)).toMatch(/170 cm/);
		expect(adTargetReason(card('heightmaxx-insoles'), tall)).toBeNull();
	});

	it('only targets the advertised sex; unspecified dodges both', () => {
		const male = { sex: 'male' as const, heightCm: 180, bodyFat: 30 };
		const none = { ...male, sex: 'unspecified' as const };
		expect(adTargetReason(card('looksmaxx-jaw-chisel'), male)).not.toBeNull();
		expect(adTargetReason(card('looksmaxx-jaw-chisel'), none)).toBeNull();
		expect(adTargetReason(card('detox-flat-tummy-tea'), male)).toBeNull();
	});

	it('targeted ads show up more often in the feed', () => {
		const count = (heightCm: number) => {
			let hits = 0;
			for (let i = 0; i < 60; i++) {
				const s = newRun(`run_${i}`);
				const st = { ...s, avatar: { ...s.avatar, heightCm } };
				if (getFeedNotifications(st, 4).some((c) => c.id === 'heightmaxx-insoles')) hits++;
			}
			return hits;
		};
		expect(count(160)).toBeGreaterThan(count(190));
	});
});

describe('onboarding choices have effects', () => {
	const withGoal = (primaryGoal: CompleteOnboardingOutput['avatar']['primaryGoal']) => {
		const input = onboarding();
		return createInitialGameState(
			{ runId: 'run_goal', playerId: 'p1' },
			{ ...input, avatar: { ...input.avatar, primaryGoal } }
		).state;
	};

	it('each goal grants its starting perk', () => {
		const sleep = withGoal('sleep');
		expect(withGoal('sleep').energy).toBeGreaterThan(withGoal('sanity').energy);
		expect(withGoal('longevity').bioAge ?? 30).toBeLessThan(sleep.bioAge ?? 30);
		expect(withGoal('aesthetics').vitality).toBeGreaterThan(sleep.vitality);
		expect(withGoal('sanity').cash).toBeGreaterThan(sleep.cash);
	});

	it('biological backup pays a daily data dividend', () => {
		const base = newRun();
		const sold = { ...base, bioBackupConsent: true };
		const kept = { ...base, bioBackupConsent: false };
		expect(fastForward(sold, 1).state.cash).toBeGreaterThan(fastForward(kept, 1).state.cash);
	});
});
