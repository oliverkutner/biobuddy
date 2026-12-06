import { describe, expect, it } from 'vitest';
import type { CompleteOnboardingOutput } from '#lib/schemas/onboarding.js';
import {
	adTargetReason,
	applyDecision,
	createInitialGameState,
	fastForward,
	getFeedNotifications,
	useRoomObject
} from './engine.js';
import { effectParts, SHOP_CATALOG } from './shop.js';
import { applyHoursSpent, needWarning } from './bills.js';
import { bodyEffectLines, bodyTraits, evolveBody, pctDelta } from './body.js';
import { dailyPresetFor, localDateKey } from './daily.js';
import { NOTIFICATION_MAP } from './deck.js';
import { hashStringToSeed, nextRand } from './rng.js';
import { computeEndingArchetype } from './chats.js';
import { LIFE_DILEMMAS, resolveLifeDilemma } from './events.js';
import {
	decisionPathTags,
	dominantPath,
	getPath,
	goalVerdict,
	pathEpilogue,
	recordPath
} from './path.js';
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

describe('choice paths', () => {
	const grift = [...NOTIFICATION_MAP.values()].find((c) => c.category === 'grift')!;
	const fundamental = [...NOTIFICATION_MAP.values()].find((c) => c.category === 'fundamental')!;

	it('recordPath counts tags without mutating the previous state', () => {
		const s = newRun();
		const next = recordPath(s, ['hustle', 'hustle', 'cash']);
		expect(getPath(next)).toMatchObject({ hustle: 2, cash: 1, rest: 0 });
		expect(getPath(s).hustle).toBe(0);
		expect(recordPath(s, [])).toBe(s);
	});

	it('feed decisions map to belief and money tags', () => {
		expect(decisionPathTags(grift, 'dismiss')).toEqual(['skeptic']);
		expect(decisionPathTags(fundamental, 'dismiss')).toEqual([]);
		expect(decisionPathTags(grift, 'adopt')).toEqual(['hype']);
		expect(decisionPathTags(grift, 'adopt_paylater')).toEqual(['hype', 'leverage']);
		expect(decisionPathTags(fundamental, 'adopt')).toEqual(['skeptic']);
	});

	it('a side only dominates with 3+ picks and a 2-point lead', () => {
		const base = { hustle: 0, rest: 0, hype: 0, skeptic: 0, leverage: 0, cash: 0 };
		expect(dominantPath({ ...base, hustle: 3, rest: 1 }).work).toBe('hustle');
		expect(dominantPath({ ...base, hustle: 3, rest: 2 }).work).toBeNull();
		expect(dominantPath({ ...base, hustle: 2 }).work).toBeNull();
		expect(dominantPath({ ...base, cash: 4, leverage: 1 }).money).toBe('cash');
	});

	it('dilemma choices record their path tag', () => {
		const dilemma = LIFE_DILEMMAS.find((d) => d.options.some((o) => o.id === 'pay-in-4'))!;
		const s = { ...newRun(), activeDilemma: dilemma };
		expect(getPath(resolveLifeDilemma(s, 'pay-in-4').state).leverage).toBe(1);
		expect(getPath(resolveLifeDilemma(s, 'pay-cash').state).cash).toBe(1);
	});

	it('epilogue quotes the run back and the goal is graded', () => {
		const s = recordPath({ ...newRun(), debt: 120 }, [
			'leverage',
			'leverage',
			'leverage',
			'leverage'
		]);
		const lines = pathEpilogue(s);
		expect(lines).toHaveLength(3);
		expect(lines[2]).toContain('financed 4 purchases');
		expect(goalVerdict(s).met).toBe(false);
		expect(goalVerdict({ ...s, debt: 0 }).met).toBe(true);
	});

	it('path-based ending archetypes', () => {
		const base = { ...newRun(), bioAge: 31 };
		const leveraged = recordPath({ ...base, debt: 200 }, ['leverage', 'leverage', 'leverage']);
		expect(computeEndingArchetype(leveraged).id).toBe('installment-royalty');
		expect(computeEndingArchetype({ ...leveraged, debt: 0 }).id).not.toBe('installment-royalty');
		const hyped = recordPath(base, ['hype', 'hype', 'hype']);
		expect(computeEndingArchetype(hyped).id).toBe('algorithm-favorite');
		const grinder = recordPath({ ...base, stress: 75 }, ['hustle', 'hustle', 'hustle']);
		expect(computeEndingArchetype(grinder).id).toBe('grindset-casualty');
		expect(computeEndingArchetype({ ...grinder, stress: 40 }).id).toBe('quietly-thriving');
	});
});

describe('room furniture upgrades', () => {
	const fresh = () => ({ ...newRun(), energy: 40, stress: 50, hourOfDay: 10 });
	const withUpg = (id: string) => ({ ...fresh(), roomUpgrades: [id] });

	it('neon sign adds +5 XP to desk work', () => {
		const base = useRoomObject(fresh(), 'desk').state.skillXp ?? 0;
		const neon = useRoomObject(withUpg('upg-neon-sign'), 'desk').state.skillXp ?? 0;
		expect(neon - base).toBe(5);
	});

	it('blackout curtains make bed rest more restful', () => {
		const base = useRoomObject(fresh(), 'bed').state;
		const curtains = useRoomObject(withUpg('upg-blackout-curtains'), 'bed').state;
		expect(curtains.energy).toBeGreaterThan(base.energy);
		expect(curtains.stress).toBeLessThan(base.stress);
	});

	it('monstera slows hourly stress build-up', () => {
		const later = (s: GameState) => applyHoursSpent(s, { ...s, hourOfDay: 14 }).stress;
		expect(later(withUpg('upg-monstera'))).toBeLessThan(later(fresh()));
	});

	it('all room upgrades are purchasable shop items', () => {
		const ids = SHOP_CATALOG.filter((i) => i.category === 'upgrade').map((i) => i.id);
		expect(ids).toEqual(
			expect.arrayContaining(['upg-monstera', 'upg-blackout-curtains', 'upg-neon-sign'])
		);
	});
});

describe('body builds', () => {
	const avg = { muscle: 45, bodyFat: 35, heightCm: 175 };

	it('every build trades a perk for a cost', () => {
		const strong = bodyTraits({ ...avg, muscle: 90 });
		const soft = bodyTraits({ ...avg, muscle: 10 });
		expect(strong.workoutEnergyMult).toBeLessThan(soft.workoutEnergyMult);
		expect(strong.energyDrainMult).toBeGreaterThan(soft.energyDrainMult);

		const reserves = bodyTraits({ ...avg, bodyFat: 80 });
		const shredded = bodyTraits({ ...avg, bodyFat: 8 });
		expect(reserves.stressGainMult).toBeLessThan(shredded.stressGainMult);
		expect(reserves.workoutEnergyMult).toBeGreaterThan(shredded.workoutEnergyMult);
	});

	it('height: tall earns a pay premium but hangs off cheap beds; compact fits any bed', () => {
		const tall = bodyTraits({ ...avg, heightCm: 195 });
		expect(tall.gigPayMult).toBeGreaterThan(1);
		expect(tall.bedEnergyBonus).toBe(-2);
		expect(bodyTraits({ ...avg, heightCm: 195 }, ['upg-bedframe']).bedEnergyBonus).toBe(0);
		expect(bodyTraits({ ...avg, heightCm: 160 }).bedEnergyBonus).toBe(2);
		expect(bodyTraits(avg).gigPayMult).toBe(1);
	});

	it('workouts build muscle and food shifts body fat, within 0–100', () => {
		const s = { ...newRun(), energy: 80, hourOfDay: 10 };
		const after = useRoomObject(s, 'workout').state.avatar;
		expect(after.muscle).toBeGreaterThan(s.avatar.muscle ?? 45);
		expect(after.bodyFat).toBeLessThan(s.avatar.bodyFat ?? 35);
		expect(evolveBody({ ...avg, bodyFat: 100 }, 'junk-food').bodyFat).toBe(100);
		expect(evolveBody({ ...avg, bodyFat: 0 }, 'clean-food').bodyFat).toBe(0);
	});

	it('a stronger body spends less energy on the same workout', () => {
		const run = (muscle: number) => {
			const s = { ...newRun(), energy: 80, hourOfDay: 10 };
			return useRoomObject({ ...s, avatar: { ...s.avatar, muscle } }, 'workout').state.energy;
		};
		expect(run(90)).toBeGreaterThan(run(10));
	});

	it('effect lines report what the sim actually uses', () => {
		const lines = bodyEffectLines({ ...avg, heightCm: 195 });
		expect(lines.find((l) => l.label === 'Height premium on pay')?.value).toBe('+6%');
		expect(lines.find((l) => l.label === 'Feet hang off the bed')?.good).toBe(false);
		expect(pctDelta(1)).toBe('±0%');
		expect(bodyEffectLines(avg).every((l) => l.value === '±0%')).toBe(true);
	});
});

describe('effectParts', () => {
	it('marks lower stress as good and lower vitality as bad', () => {
		expect(effectParts('+18 ENG · +6 STR · -2 VIT').map((p) => p.tone)).toEqual([
			'good',
			'bad',
			'bad'
		]);
		expect(effectParts('+9 VIT · -3 STR').map((p) => p.tone)).toEqual(['good', 'good']);
		expect(effectParts('3D Gear · +0.25 VIT/d · -0.15 STR/d').map((p) => p.tone)).toEqual([
			'neutral',
			'good',
			'good'
		]);
	});
});
