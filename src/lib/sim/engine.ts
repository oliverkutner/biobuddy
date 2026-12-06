import type { BudgetPreset, CompleteOnboardingOutput } from '#lib/schemas/onboarding.js';
import { getBillSchedule, getUpcomingBills } from './bills';
import { bodyTraits, evolveBody } from './body';
import { createInitialChats, triggerDailyChats } from './chats';
import {
	BODY_TYPE_META,
	BUDGET_PRESETS,
	NOTIFICATION_DECK,
	NOTIFICATION_MAP,
	STARTER_ITEMS,
	BIO_BACKUP_DAILY_DIVIDEND,
	GOAL_PERKS
} from './deck';
import { getCareerInfo, pickDilemmaForDay, rollMarketNews } from './events';
import { hashStringToSeed, nextRand } from './rng';
import {
	advanceMarketDay,
	applyMarketNewsShock,
	computePortfolioSummary,
	createInitialMarketState,
	ensureMarketState
} from './markets';
import { SHOP_MAP } from './shop';
import { createInitialRelationships, rollWeatherForDay, WEATHER_META } from './social';
import {
	evaluateStoryProgress,
	getCurrentStoryAct,
	getScenarioStory,
	getTimeWindowBuff
} from './stories';
import type {
	ActiveHabit,
	AuditVerdict,
	DailyRecap,
	ExecutiveAudit,
	GameState,
	NotificationCard,
	RoomObjectId,
	RoomObjectMeta,
	RunStatus,
	TelemetryPoint
} from './types';

const SHARED_ROOM_EXTRAS: Pick<Record<RoomObjectId, RoomObjectMeta>, 'pet' | 'mirror'> = {
	pet: {
		id: 'pet',
		name: 'Mochi the Pixel Cat',
		actionLabel: 'Pet Mochi',
		effectSummary: '-8 Stress · +3 Health · +2 Energy',
		maxUsesPerDay: 3
	},
	mirror: {
		id: 'mirror',
		name: 'Wall Mirror & Wardrobe',
		actionLabel: 'Edit Look',
		effectSummary: 'Change hair, outfit & mood mid-run',
		maxUsesPerDay: 99
	}
};

export const SCENARIO_ROOM_OBJECTS: Record<BudgetPreset, Record<RoomObjectId, RoomObjectMeta>> = {
	'broke-intern': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Floor Mattress',
			actionLabel: 'Crash Nap',
			effectSummary: '+15 ENG · -8 STR · +1 VIT',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Ramen Crate',
			actionLabel: 'Boil Noodles & Water',
			effectSummary: '+5 VIT · +9 ENG · -$3',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Floor Towel',
			actionLabel: 'Bodyweight Push-Ups',
			effectSummary: '+8 VIT · -7 STR · -6 ENG',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'Vibe-Code Rig',
			actionLabel: 'Ship Side Gig',
			effectSummary: '+$38 · -12 ENG · +10 STR',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Milk-Crate Shelf',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: '“SHIP IT” Poster',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: +15% Desk Pay)',
			maxUsesPerDay: 1
		}
	},
	'mid-burnout': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Platform Bed',
			actionLabel: 'Power Nap',
			effectSummary: '+18 Energy · -10 Stress · +2 Health',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Kitchenette',
			actionLabel: 'Whole-Food Meal',
			effectSummary: '+8 Health · +10 Energy · -$6',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Yoga Mat & Bell',
			actionLabel: '20m Mobility & Lift',
			effectSummary: '+9 Health · -8 Stress · -6 Energy',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'WFH Oak Desk',
			actionLabel: 'Freelance Shift',
			effectSummary: '+$48 · -12 Energy · +9 Stress',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Supplement Cupboard',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: '“8 HOURS” Sleep Poster',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: -15% Daily Stress)',
			maxUsesPerDay: 1
		}
	},
	'credit-curious': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Recovery Bed',
			actionLabel: '8h Sleep Stack',
			effectSummary: '+21 Energy · -11 Stress · +3 Health',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Smart Kitchen',
			actionLabel: 'Organic Macro Bowl',
			effectSummary: '+10 Health · +11 Energy · -$12',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Home Gym Rack',
			actionLabel: 'Zone-2 & Hypertrophy',
			effectSummary: '+11 Health · -9 Stress · -7 Energy',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'Podcast & Pitch Desk',
			actionLabel: 'Advisory Call',
			effectSummary: '+$65 · -14 Energy · +12 Stress',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Apothecary Cabinet',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: '“COMPOUND > HYPE” Print',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: +20% Yield)',
			maxUsesPerDay: 1
		}
	},
	'night-shift': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Blackout Recovery Bed',
			actionLabel: 'Deep Day-Sleep',
			effectSummary: '+22 Energy · -11 Stress · +2 Health',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Espresso & Prep Fridge',
			actionLabel: 'Shift Meal & Cold Brew',
			effectSummary: '+7 Health · +12 Energy · -$5',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Decompression Mat',
			actionLabel: 'Back & Mobility Reset',
			effectSummary: '+8 Health · -10 Stress · -5 Energy',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'Overtime Shift Terminal',
			actionLabel: 'Pick Up Extra Hours',
			effectSummary: '+$54 · -14 Energy · +11 Stress',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Medicine Locker',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: 'Circadian Star Chart',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: +3 Bed Energy)',
			maxUsesPerDay: 1
		}
	},
	'suburban-parent': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Parent Bed + Monitor',
			actionLabel: 'Steal 45m Nap',
			effectSummary: '+19 Energy · -12 Stress · +2 Health',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Family Pantry & Fridge',
			actionLabel: 'Actual Adult Dinner',
			effectSummary: '+10 Health · +10 Energy · -$8',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Living Room Mat',
			actionLabel: '15m Quiet Kettlebell',
			effectSummary: '+9 Health · -9 Stress · -5 Energy',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'Cluttered WFH Desk',
			actionLabel: 'Sprint While Quiet',
			effectSummary: '+$58 · -13 Energy · +11 Stress',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Pantry Vitamin Cupboard',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: '“BREATHE” Botanical Print',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: Calmer Naps)',
			maxUsesPerDay: 1
		}
	},
	'nomad-minimalist': {
		...SHARED_ROOM_EXTRAS,
		bed: {
			id: 'bed',
			name: 'Hostel Cot & Earplugs',
			actionLabel: 'Siesta Nap',
			effectSummary: '+16 Energy · -9 Stress · +2 Health',
			maxUsesPerDay: 3
		},
		kitchen: {
			id: 'kitchen',
			name: 'Travel Kettle & Fruit',
			actionLabel: 'Market Fruit & Tea',
			effectSummary: '+8 Health · +9 Energy · -$4',
			maxUsesPerDay: 3
		},
		workout: {
			id: 'workout',
			name: 'Travel Band Mat',
			actionLabel: 'Resistance Flow',
			effectSummary: '+9 Health · -8 Stress · -5 Energy',
			maxUsesPerDay: 3
		},
		desk: {
			id: 'desk',
			name: 'Folding Nomad Laptop',
			actionLabel: 'Client Async Sprint',
			effectSummary: '+$46 · -11 Energy · +8 Stress',
			maxUsesPerDay: 3
		},
		shelf: {
			id: 'shelf',
			name: 'Gear & Stack Shelf',
			actionLabel: 'Open Stack',
			effectSummary: 'Manage active habits & gear',
			maxUsesPerDay: 99
		},
		poster: {
			id: 'poster',
			name: 'World Map Pixel Print',
			actionLabel: 'Daily Boost',
			effectSummary: '+4 Energy · -5 Stress (Passive: -$3/d Rent)',
			maxUsesPerDay: 1
		}
	}
};

export function getRoomObjectsForPreset(preset: BudgetPreset): Record<RoomObjectId, RoomObjectMeta> {
	return SCENARIO_ROOM_OBJECTS[preset] ?? SCENARIO_ROOM_OBJECTS['mid-burnout'];
}

export const ROOM_OBJECTS: Record<RoomObjectId, RoomObjectMeta> = SCENARIO_ROOM_OBJECTS['mid-burnout'];

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
	return Math.round(val * 10) / 10;
}

function round2(val: number): number {
	return Math.round(val * 100) / 100;
}

export function computeRoutineMinutes(habits: ActiveHabit[]): number {
	const raw = habits.reduce((sum, h) => sum + h.dailyTimeMinutes, 0);
	return Math.max(0, Math.round(raw));
}

export function computeDailyRecurringCost(habits: ActiveHabit[]): number {
	return round2(habits.reduce((sum, h) => sum + h.dailyCost, 0));
}

export function computeDailyLivingSavings(habits: ActiveHabit[]): number {
	return round2(habits.reduce((sum, h) => sum + h.dailyLivingSavings, 0));
}

export function createInitialGameState(
	ids: { runId: string; playerId: string },
	input: CompleteOnboardingOutput,
	opts: { dailySeed?: string } = {}
): { state: GameState; initialSnapshot: TelemetryPoint } {
	const bodyMeta = BODY_TYPE_META[input.avatar.bodyType];
	const goalPerk = GOAL_PERKS[input.avatar.primaryGoal];
	const budgetMeta = BUDGET_PRESETS[input.avatar.budgetPreset];

	const starterHabits: ActiveHabit[] = input.avatar.starterItems.map((itemId) => {
		const meta = STARTER_ITEMS[itemId];
		const effects =
			itemId === 'water-bottle'
				? { v: 0.08, e: 0.14, s: -0.1 }
				: itemId === 'cheap-sneakers'
					? { v: 0.22, e: 0.12, s: -0.15 }
					: itemId === 'knockoff-glasses'
						? { v: 0.04, e: 0.12, s: -0.02 }
						: { v: 0.1, e: 0.08, s: -0.18 };

		return {
			id: `starter:${itemId}`,
			title: meta.name,
			platform: 'RealityCheck',
			category: itemId === 'knockoff-glasses' ? 'plausible' : 'fundamental',
			domain:
				itemId === 'cheap-sneakers'
					? 'movement'
					: itemId === 'water-bottle'
						? 'nutrition'
						: 'sleep',
			dayAdopted: 1,
			dailyCost: 0,
			dailyLivingSavings: 0,
			dailyTimeMinutes: meta.dailyMinutes,
			vitalityPerDay: effects.v,
			energyPerDay: effects.e,
			stressPerDay: effects.s,
			visualTag: meta.visualTag,
			isStarter: true
		};
	});

	const routineMinutes = computeRoutineMinutes(starterHabits);
	const handle =
		input.account.mode === 'fruitid' ? input.account.handle : input.account.handle || 'guest_subject';

	// Daily Protocol runs share one seed per date so every player faces the same feed & markets
	const rngSeed = opts.dailySeed
		? hashStringToSeed(`daily:${opts.dailySeed}`)
		: hashStringToSeed(`${ids.runId}:${handle}:${input.avatar.bodyType}`);

	const state: GameState = {
		runId: ids.runId,
		playerId: ids.playerId,
		handle,
		mode: input.account.mode,
		displayName: input.avatar.displayName,
		avatar: input.avatar,
		day: 1,
		vitality: Math.min(100, bodyMeta.startingVitality + goalPerk.vitality),
		energy: Math.min(100, bodyMeta.startingEnergy + goalPerk.energy),
		stress: Math.max(0, bodyMeta.startingStress + goalPerk.stress),
		cash: budgetMeta.startingCash + goalPerk.cash,
		debt: budgetMeta.startingDebt,
		debtApr: budgetMeta.debtApr,
		dailyIncome: budgetMeta.dailyIncome,
		dailyLivingCost: budgetMeta.dailyLivingCost,
		routineMinutes,
		frictionTolerance: budgetMeta.frictionTolerance,
		maxSlots: budgetMeta.maxSlots,
		activeHabits: starterHabits,
		dismissedIds: [],
		rngSeed,
		totalSpentOnGrifts: 0,
		totalInterestPaid: 0,
		totalFundamentalsAdopted: starterHabits.filter((h) => h.category === 'fundamental').length,
		hourOfDay: 8,
		roomUsesToday: {},
		market: createInitialMarketState(rngSeed),
		weather: 'sunny',
		relationships: createInitialRelationships(),
		bioAge: 30.0 + goalPerk.bioAge,
		flowStreak: 0,
		bsImmunity: 0,
		projectProgress: 0,
		projectShipped: false,
		lastDailyRecap: null,
		clearedActCheckpoints: [],
		hardcoreMode: false,
		nudgesConsent: input.account.consentAlgorithmicNudges ?? false,
		bioBackupConsent: input.account.consentBiologicalBackup ?? false,
		dailySeed: opts.dailySeed,
		status: 'active'
	};
	state.chatThreads = createInitialChats(state);

	const initialSnapshot: TelemetryPoint = {
		day: 1,
		vitality: state.vitality,
		energy: state.energy,
		stress: state.stress,
		cash: state.cash,
		debt: state.debt,
		netWorth: round2(state.cash - state.debt),
		routineMinutes: state.routineMinutes,
		eventNote: 'Baseline biometric intake recorded.'
	};

	return { state, initialSnapshot };
}

/** Why an advertiser targeted this player, or null if the card's audience rule doesn't match */
export function adTargetReason(
	card: NotificationCard,
	avatar: Pick<GameState['avatar'], 'sex' | 'heightCm' | 'bodyFat'>
): string | null {
	const rule = card.audience;
	if (!rule) return null;
	if (rule.sex && avatar.sex !== rule.sex) return null;
	if (rule.maxHeightCm !== undefined && (avatar.heightCm ?? 175) > rule.maxHeightCm) return null;
	if (rule.minBodyFat !== undefined && (avatar.bodyFat ?? 35) < rule.minBodyFat) return null;
	return rule.reason;
}

/**
 * Deterministic weighted notification feed based on body composition, cash/debt strain, and stress.
 */
export function getFeedNotifications(state: GameState, count = 4): NotificationCard[] {
	const activeIds = new Set(state.activeHabits.map((h) => h.id));
	const cooldownIds = new Set(
		state.dismissedIds.filter((d) => d.untilDay > state.day).map((d) => d.id)
	);

	// Escalation cards only target players already hooked on their base grift
	const offerable = NOTIFICATION_DECK.filter(
		(card) => !activeIds.has(card.id) && (!card.requiresHabit || activeIds.has(card.requiresHabit))
	);
	let candidates = offerable.filter((card) => !cooldownIds.has(card.id));

	if (candidates.length < count) {
		candidates = offerable;
	}

	const upcomingBills = getUpcomingBills(state);
	const billUrgent = upcomingBills.utilityInDays <= 1 || upcomingBills.rentInDays <= 1;
	const isLateNight = (state.hourOfDay ?? 8) >= 21;
	const bsImmunity = state.bsImmunity ?? 0;

	const weighted = candidates.map((card) => {
		let weight = card.bodyWeights[state.avatar.bodyType] ?? 1;
		// Demographic targeting: the advertiser paid to find you specifically
		if (adTargetReason(card, state.avatar)) weight *= 2.6;
		if (state.cash < 150 && card.lowCashBoost) {
			weight *= card.lowCashBoost;
		}
		if (state.stress > 60 && card.highStressBoost) {
			weight *= card.highStressBoost;
		}
		// Adaptive Predatory Ad Algorithm: actively hunts low energy, pre-bill panic, and late-night doomscrolling
		if (card.category === 'grift') {
			weight *= 1.15;
			if (state.energy < 40) weight *= 1.9;
			if (billUrgent && card.payLaterEligible) weight *= 1.8;
			if (isLateNight) weight *= 1.65;
			// You consented to "algorithmic nudges" on Day 1. The algorithm remembers.
			if (state.nudgesConsent) weight *= 1.5;
			// You sold your sleep data. Advertisers know exactly when you're too tired to say no.
			if (state.bioBackupConsent && state.energy < 40) weight *= 1.6;
			// Escalations are the algorithm's favourite: it knows you already bought in
			if (card.requiresHabit) weight *= 2.2;
		}
		// High BS Immunity surfaces rare high-ROI free fundamentals
		if (card.category === 'fundamental' && bsImmunity >= 60) {
			weight *= 1.75;
		}
		return { card, weight };
	});

	const picked: NotificationCard[] = [];
	const pool = [...weighted];
	let seed = (state.rngSeed ^ (state.day * 2654435761)) >>> 0;

	// Ensure at least 1 fundamental or grounded option is visible when possible
	const fundamentalPool = pool.filter((item) => item.card.category === 'fundamental');
	if (fundamentalPool.length > 0 && count >= 3) {
		const r = nextRand(seed);
		seed = r.nextSeed;
		const fIdx = Math.floor(r.value * fundamentalPool.length);
		const chosen = fundamentalPool[fIdx];
		picked.push(chosen.card);
		const poolIdx = pool.findIndex((p) => p.card.id === chosen.card.id);
		if (poolIdx >= 0) pool.splice(poolIdx, 1);
	}

	while (picked.length < count && pool.length > 0) {
		const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
		const r = nextRand(seed);
		seed = r.nextSeed;
		let threshold = r.value * totalWeight;
		let chosenIdx = 0;
		for (let i = 0; i < pool.length; i++) {
			threshold -= pool[i].weight;
			if (threshold <= 0) {
				chosenIdx = i;
				break;
			}
		}
		picked.push(pool[chosenIdx].card);
		pool.splice(chosenIdx, 1);
	}

	// Disclose the targeting on the card itself ("Why you see this")
	return picked.map((card) => {
		const targetedReason = adTargetReason(card, state.avatar);
		return targetedReason ? { ...card, targetedReason } : card;
	});
}

export function applyDecision(
	prev: GameState,
	cardId: string,
	action: 'adopt' | 'adopt_paylater' | 'dismiss'
): {
	state: GameState;
	note: string;
	snapshot?: TelemetryPoint;
} {
	const card = NOTIFICATION_MAP.get(cardId);
	if (!card) {
		throw new Error('Notification card no longer exists in deck.');
	}

	const next: GameState = {
		...prev,
		activeHabits: [...prev.activeHabits],
		dismissedIds: prev.dismissedIds.filter((d) => d.untilDay > prev.day)
	};

	if (action === 'dismiss') {
		next.dismissedIds.push({ id: card.id, untilDay: prev.day + 6 });
		// Dismissing a grift levels up BS Immunity (Ad X-Ray) and gives clarity/sanity relief!
		if (card.category === 'grift') {
			const nextImmunity = clamp((prev.bsImmunity ?? 0) + 15, 0, 100);
			next.bsImmunity = nextImmunity;
			const relief = nextImmunity >= 80 ? 3 : 1.5;
			next.stress = round1(clamp(next.stress - relief, 0, 100));
			return {
				state: next,
				note: `Dodged "${card.title}" (+15 BS Immunity → ${nextImmunity}%).`
			};
		}
		return {
			state: next,
			note: `Snoozed "${card.title}" for later.`
		};
	}

	// Prevent double-adopting the exact same card
	if (next.activeHabits.some((h) => h.id === card.id)) {
		return { state: next, note: `"${card.title}" is already active in your stack.` };
	}

	// Special PayLater365 cash advance card
	if (card.id === 'paylater-wellness-pass') {
		next.cash = round2(next.cash + 200);
		next.debt = round2(next.debt + 260);
		next.stress = round1(clamp(next.stress + 6, 0, 100));
		next.energy = round1(clamp(next.energy + 3, 0, 100));
		next.dismissedIds.push({ id: card.id, untilDay: prev.day + 10 });
		const snap = makeSnapshot(next, 'Accepted PayLater365 $200 advance (+$260 debt).');
		return {
			state: next,
			note: 'Received $200 cash boost. Added $260 to your PayLater365 balance at compounding APR.',
			snapshot: snap
		};
	}

	const cost = card.upfrontCost;
	const usePayLater =
		!prev.hardcoreMode &&
		(action === 'adopt_paylater' || (cost > 0 && next.cash < cost && card.payLaterEligible));

	if (cost > 0) {
		if (usePayLater) {
			// Pay 25% now (or $0 if broke), finance remainder + 12% PayLater365 origination fee
			const downPayment = Math.min(next.cash, round2(cost * 0.25));
			const financed = round2((cost - downPayment) * 1.12);
			next.cash = round2(next.cash - downPayment);
			next.debt = round2(next.debt + financed);
			next.stress = round1(clamp(next.stress + 3.5, 0, 100));
		} else {
			if (next.cash < cost) {
				// Overdraft directly into PayLater365 debt with $15 penalty
				const shortfall = round2(cost - next.cash);
				next.cash = 0;
				next.debt = round2(next.debt + shortfall + 15);
				next.stress = round1(clamp(next.stress + 5, 0, 100));
			} else {
				next.cash = round2(next.cash - cost);
			}
		}

		if (card.category === 'grift') {
			next.totalSpentOnGrifts = round2(next.totalSpentOnGrifts + cost);
			next.bsImmunity = clamp((prev.bsImmunity ?? 0) - 12, 0, 100);
			next.bioAge = round1(clamp((prev.bioAge ?? 30) + 0.3, 18, 65));
		}
	}

	const newHabit: ActiveHabit = {
		id: card.id,
		title: card.title,
		platform: card.platform,
		category: card.category,
		domain: card.domain,
		dayAdopted: next.day,
		dailyCost: card.dailyCost,
		dailyLivingSavings: card.dailyLivingSavings ?? 0,
		dailyTimeMinutes: card.dailyTimeMinutes,
		vitalityPerDay: card.vitalityPerDay,
		energyPerDay: card.energyPerDay,
		stressPerDay: card.stressPerDay,
		visualTag: card.visualTag,
		financedWithPayLater: usePayLater
	};

	next.activeHabits.push(newHabit);
	next.routineMinutes = computeRoutineMinutes(next.activeHabits);

	if (card.category === 'fundamental') {
		next.totalFundamentalsAdopted += 1;
	}

	// Acute immediate effect (grifts feel exciting on Day 0!)
	next.vitality = round1(clamp(next.vitality + (card.acuteVitality ?? 0), 0, 100));
	next.energy = round1(clamp(next.energy + (card.acuteEnergy ?? 0), 0, 100));
	next.stress = round1(clamp(next.stress + (card.acuteStress ?? 0), 0, 100));

	// Over-slot friction warning penalty
	const nonStarterCount = next.activeHabits.filter((h) => !h.isStarter).length;
	if (nonStarterCount > next.maxSlots) {
		next.stress = round1(clamp(next.stress + 4, 0, 100));
	}

	const payTag = usePayLater ? ' via PayLater365' : cost > 0 ? ` ($${cost})` : '';
	// A close Mom notices the installment plan (flavor only, no stat change)
	const momBond = prev.relationships?.mom.bond ?? 0;
	const momNote =
		usePayLater && momBond >= 70 ? ' Mom texted: "Sweetie, that\'s a loan with a pastel logo."' : '';
	const note = `Adopted "${card.title}"${payTag}.${momNote}`;
	return {
		state: next,
		note,
		snapshot: makeSnapshot(next, note)
	};
}

export function dropHabit(prev: GameState, habitId: string): { state: GameState; note: string } {
	const idx = prev.activeHabits.findIndex((h) => h.id === habitId);
	if (idx === -1) {
		throw new Error('Habit not found in active routine.');
	}
	const removed = prev.activeHabits[idx];
	const nextHabits = prev.activeHabits.filter((h) => h.id !== habitId);
	const next: GameState = {
		...prev,
		activeHabits: nextHabits,
		routineMinutes: computeRoutineMinutes(nextHabits),
		stress: round1(clamp(prev.stress - (removed.category === 'grift' ? 3 : 1), 0, 100))
	};
	return {
		state: next,
		note: `Dropped "${removed.title}". Freed ${Math.max(0, removed.dailyTimeMinutes)}m/day and $${removed.dailyCost.toFixed(2)}/day.`
	};
}

export function payDownDebt(
	prev: GameState,
	requestedAmount: number
): { state: GameState; note: string; snapshot: TelemetryPoint } {
	if (prev.debt <= 0) {
		throw new Error('You have no PayLater365 debt to repay.');
	}
	const payable = round2(Math.min(requestedAmount, prev.cash, prev.debt));
	if (payable <= 0) {
		throw new Error('Not enough cash on hand to make a debt payment.');
	}
	const next: GameState = {
		...prev,
		cash: round2(prev.cash - payable),
		debt: round2(Math.max(0, prev.debt - payable)),
		stress: round1(clamp(prev.stress - Math.min(8, payable / 35), 0, 100))
	};
	const note = `Paid $${payable.toFixed(2)} toward PayLater365 balance.`;
	return { state: next, note, snapshot: makeSnapshot(next, note) };
}

export function useRoomObject(
	prev: GameState,
	objectId: RoomObjectId,
	perfectBonus = false
): {
	state: GameState;
	note: string;
	reaction: string;
	blocked?: boolean;
} {
	const preset = prev.avatar.budgetPreset;
	const meta = getRoomObjectsForPreset(preset)[objectId];
	const usedToday = prev.roomUsesToday?.[objectId] ?? 0;

	if (objectId === 'shelf' || objectId === 'mirror') {
		return {
			state: prev,
			note: `Checked ${meta.name}.`,
			reaction:
				objectId === 'mirror'
					? '“Quick mirror check. Looking sharp.”'
					: '“Inspecting the daily protocol stack.”'
		};
	}

	if (usedToday >= meta.maxUsesPerDay) {
		const blockedMessages: Record<RoomObjectId, string> = {
			bed: '“Already napped three times today. Hit +1D for tonight’s sleep.”',
			kitchen: '“Kitchen closed for today. Advance +1D to eat again.”',
			workout: '“Muscles filed a formal grievance. Advance +1D to recover.”',
			desk: '“Brain melted after three shifts. Hit +1D for tomorrow’s inbox.”',
			shelf: '“Stack cupboard is always open.”',
			poster: '“Already soaked up today’s wall inspiration. Come back tomorrow.”',
			pet: '“Mochi is napping in a sunbeam. Pet again tomorrow.”',
			mirror: '“Mirror is always open.”'
		};
		return {
			state: prev,
			note: `${meta.name} already used ${meta.maxUsesPerDay}x today.`,
			reaction: blockedMessages[objectId],
			blocked: true
		};
	}

	const scale = usedToday === 0 ? 1 : usedToday === 1 ? 0.8 : 0.6;
	const hoursSpent =
		objectId === 'desk'
			? 2
			: objectId === 'bed'
				? 2
				: objectId === 'poster' || objectId === 'pet'
					? 0
					: 1;
	const next: GameState = {
		...prev,
		hourOfDay: Math.min(23.5, (prev.hourOfDay ?? 8) + hoursSpent),
		roomUsesToday: {
			...(prev.roomUsesToday ?? {}),
			[objectId]: usedToday + 1
		}
	};

	let note: string;
	let reaction: string;
	const upgrades = new Set(prev.roomUpgrades ?? []);
	const body = bodyTraits(prev.avatar, prev.roomUpgrades ?? []);

	if (objectId === 'pet') {
		next.stress = round1(clamp(prev.stress - 8 * scale, 0, 100));
		next.vitality = round1(clamp(prev.vitality + 3 * scale, 0, 100));
		next.energy = round1(clamp(prev.energy + 2 * scale, 0, 100));
		note = 'Petted Mochi the Pixel Cat (-8 Stress, +3 Health).';
		reaction = '“Purr-powered cortisol reduction. Science can’t beat Mochi.”';
	} else if (objectId === 'poster') {
		const story = getScenarioStory(preset);
		const goldenBonus = prev.weather === 'golden' ? 2 : 0;
		const flowBonus = perfectBonus ? 4 : 0;
		next.energy = round1(clamp(prev.energy + 4 + (perfectBonus ? 3 : 0), 0, 100));
		next.stress = round1(clamp(prev.stress - (5 + goldenBonus + flowBonus), 0, 100));
		note = `Inspired by ${story.poster.title}${perfectBonus ? ' (FLOW!)' : ''}.`;
		reaction = perfectBonus
			? '“Deep breath rhythm locked in! Stress dropped off a cliff.”'
			: story.poster.reaction;
	} else if (objectId === 'bed') {
		const baseEng =
			preset === 'broke-intern'
				? 15
				: preset === 'credit-curious'
					? 21
					: preset === 'night-shift'
						? 22
						: preset === 'suburban-parent'
							? 19
							: preset === 'nomad-minimalist'
								? 16
								: 18;
		const baseStr =
			preset === 'broke-intern'
				? 8
				: preset === 'suburban-parent'
					? 12
					: preset === 'credit-curious' || preset === 'night-shift'
						? 11
						: preset === 'nomad-minimalist'
							? 9
							: 10;
		const vit = preset === 'broke-intern' ? 1 : preset === 'credit-curious' ? 3 : 2;
		const posterEngBonus = preset === 'night-shift' ? 3 : 0;
		const posterStrBonus = preset === 'suburban-parent' ? 3 : 0;
		const weatherStrBonus = prev.weather === 'rainy' ? 3 : prev.weather === 'golden' ? 2 : 0;
		const eng =
			baseEng +
			posterEngBonus +
			(upgrades.has('upg-mattress-topper') ? 6 : 0) +
			(upgrades.has('upg-bedframe') ? 5 : 0) +
			(upgrades.has('upg-floor-lamp') ? 2 : 0) +
			(upgrades.has('upg-blackout-curtains') ? 3 : 0) +
			body.bedEnergyBonus;
		const str =
			baseStr +
			posterStrBonus +
			weatherStrBonus +
			(upgrades.has('upg-mattress-topper') ? 3 : 0) +
			(upgrades.has('upg-bedframe') ? 2 : 0) +
			(upgrades.has('upg-floor-lamp') ? 2 : 0) +
			(upgrades.has('upg-blackout-curtains') ? 2 : 0);
		const timeWindow = getTimeWindowBuff(prev.hourOfDay ?? 8);
		const earlyBedBonus = timeWindow.id === 'evening' ? 0.25 : 0.1;
		next.energy = round1(clamp(prev.energy + eng * scale, 0, 100));
		next.stress = round1(clamp(prev.stress - str * scale, 0, 100));
		next.vitality = round1(clamp(prev.vitality + vit * scale, 0, 100));
		next.bioAge = round1(clamp((prev.bioAge ?? 30) - earlyBedBonus * scale, 18, 65));
		note = `Used ${meta.name}: ${meta.actionLabel}.`;
		reaction =
			preset === 'broke-intern'
				? '“No bedframe, no debt. Floor mattress stays undefeated.”'
				: preset === 'credit-curious'
					? '“Slept on a $2,400 recovery mattress. Still woke up checking Pingly.”'
					: preset === 'night-shift'
						? '“Blackout curtains shut at 2 PM. Pure circadian defiance.”'
						: preset === 'suburban-parent'
							? '“45 uninterrupted minutes. Better than any $90 supplement.”'
							: preset === 'nomad-minimalist'
								? '“Earplugs in, hostel bunk unlocked.”'
								: '“Bed: $0/month subscription. Sleep influencers are furious.”';
	} else if (objectId === 'kitchen') {
		const targetCost =
			preset === 'broke-intern'
				? 3
				: preset === 'credit-curious'
					? 12
					: preset === 'suburban-parent'
						? 8
						: preset === 'night-shift'
							? 5
							: preset === 'nomad-minimalist'
								? 4
								: 6;
		const mealCost = prev.cash >= targetCost ? targetCost : 0;
		const vitBase =
			(preset === 'broke-intern'
				? 5
				: preset === 'credit-curious' || preset === 'suburban-parent'
					? 10
					: preset === 'night-shift'
						? 7
						: 8) + (upgrades.has('upg-air-fryer') ? 4 : 0);
		const engBase =
			(preset === 'broke-intern' || preset === 'nomad-minimalist'
				? 9
				: preset === 'night-shift'
					? 12
					: preset === 'credit-curious'
						? 11
						: 10) + (upgrades.has('upg-air-fryer') ? 3 : 0);
		const vitGain = (mealCost > 0 ? vitBase : 4) * scale;
		const engGain = (mealCost > 0 ? engBase : 6) * scale * body.mealEnergyMult;
		next.cash = round2(Math.max(0, prev.cash - mealCost));
		next.vitality = round1(clamp(prev.vitality + vitGain, 0, 100));
		next.energy = round1(clamp(prev.energy + engGain, 0, 100));
		next.stress = round1(clamp(prev.stress - 2 * scale, 0, 100));
		next.bioAge = round1(
			clamp((prev.bioAge ?? 30) - (preset === 'broke-intern' && mealCost > 0 ? 0.05 : 0.15) * scale, 18, 65)
		);
		note = mealCost > 0 ? `${meta.actionLabel} (-$${mealCost}).` : 'Tap water and pantry oats ($0).';
		reaction =
			mealCost === 0
				? '“Tap water and plain oats. Honestly still beats green sludge.”'
				: preset === 'broke-intern'
					? '“Boiled $3 ramen on a milk crate. Sodium levels: legendary.”'
					: preset === 'credit-curious'
						? '“Cold-pressed organic macro bowl. Felt morally superior for 12 minutes.”'
						: preset === 'night-shift'
							? '“Cold brew and meal-prep chicken at odd hours. Works.”'
							: '“Actual vegetables and water. Zero promo codes required.”';
	} else if (objectId === 'workout') {
		const vit = preset === 'broke-intern' || preset === 'night-shift' ? 8 : preset === 'credit-curious' ? 11 : 9;
		const str = preset === 'broke-intern' ? 7 : preset === 'night-shift' ? 10 : preset === 'credit-curious' || preset === 'suburban-parent' ? 9 : 8;
		const eng = preset === 'credit-curious' ? 7 : preset === 'night-shift' || preset === 'suburban-parent' || preset === 'nomad-minimalist' ? 5 : 6;
		const sunnyVitBonus = prev.weather === 'sunny' ? 2 : 0;
		const timeWindow = getTimeWindowBuff(prev.hourOfDay ?? 8);
		const morningMult = timeWindow.id === 'morning' ? 1.5 : 1;
		const flowVit = perfectBonus ? 3 : 0;
		const flowStr = perfectBonus ? 5 : 0;
		next.vitality = round1(
			clamp(prev.vitality + (vit * morningMult + sunnyVitBonus + flowVit) * scale, 0, 100)
		);
		next.stress = round1(
			clamp(prev.stress - (str + flowStr) * scale * body.workoutStressMult, 0, 100)
		);
		next.energy = round1(clamp(prev.energy - eng * scale * body.workoutEnergyMult, 0, 100));
		next.avatar = evolveBody(prev.avatar, 'workout', scale);
		next.bioAge = round1(
			clamp((prev.bioAge ?? 30) - (0.2 + (timeWindow.id === 'morning' ? 0.15 : 0)) * scale, 18, 65)
		);
		note = `Used ${meta.name}: ${meta.actionLabel}${timeWindow.id === 'morning' ? ' (AM SUN 1.5x)' : ''}${perfectBonus ? ' (FLOW!)' : ''} · Muscle ${next.avatar.muscle?.toFixed(1)}.`;
		reaction =
			preset === 'broke-intern'
				? '“40 push-ups on a floor towel. Gym membership successfully dodged.”'
				: preset === 'credit-curious'
					? '“Logged Zone-2 metrics across three wearables. Basically immortal.”'
					: '“Moved my body for 20 minutes. Cortisol quietly left the room.”';
	} else {
		const payBase =
			preset === 'broke-intern'
				? 38
				: preset === 'credit-curious'
					? 65
					: preset === 'suburban-parent'
						? 58
						: preset === 'night-shift'
							? 54
							: preset === 'nomad-minimalist'
								? 46
								: 48;
		const engCost = preset === 'credit-curious' || preset === 'night-shift' ? 14 : preset === 'suburban-parent' ? 13 : preset === 'nomad-minimalist' ? 11 : 12;
		const strCost = preset === 'credit-curious' ? 12 : preset === 'night-shift' || preset === 'suburban-parent' ? 11 : preset === 'broke-intern' ? 10 : preset === 'nomad-minimalist' ? 8 : 9;
		const career = getCareerInfo(prev.skillXp);
		const story = getScenarioStory(preset);
		const timeWindow = getTimeWindowBuff(prev.hourOfDay ?? 8);
		const focusWindowMult = timeWindow.id === 'focus' ? 1.25 : 1;
		const flowMult = (prev.flowStreak ?? 0) >= 2 ? 1.35 : 1;
		const posterPayMult = preset === 'broke-intern' ? 1.15 : 1;
		const skillMult = perfectBonus ? 1.35 : 1;
		const earned = round2(
			payBase *
				posterPayMult *
				career.payMultiplier *
				skillMult *
				focusWindowMult *
				flowMult *
				scale *
				body.gigPayMult
		);
		const lampRelief = (upgrades.has('upg-floor-lamp') ? 2 : 0) + (perfectBonus ? 3 : 0);
		const xpGain =
			Math.round((perfectBonus ? 22 : 15) * flowMult) + (upgrades.has('upg-neon-sign') ? 5 : 0);
		const projGain = perfectBonus ? 18 : 12;
		const nextProj = Math.min(100, (prev.projectProgress ?? 0) + projGain);
		const justShipped = !prev.projectShipped && nextProj >= 100;

		next.cash = round2(prev.cash + earned);
		next.energy = round1(clamp(prev.energy - Math.max(4, engCost - lampRelief) * scale, 0, 100));
		next.stress = round1(clamp(prev.stress + Math.max(2, strCost - lampRelief) * scale, 0, 100));
		next.skillXp = (prev.skillXp ?? 0) + xpGain;
		next.projectProgress = nextProj;
		next.projectShipped = Boolean(prev.projectShipped || justShipped);
		note = `${meta.actionLabel}${perfectBonus ? ' (PERFECT!)' : ''}${timeWindow.id === 'focus' ? ' (PEAK +25%)' : ''} (+$${earned.toFixed(0)} · +${xpGain} XP).`;
		reaction = justShipped
			? `“LAUNCHED ${story.projectName}! Unlocking +$${story.projectPassivePay}/day passive income!”`
			: preset === 'broke-intern'
				? `“Prompted a landing page in 40 minutes for +$${earned.toFixed(0)}.”`
				: preset === 'credit-curious'
					? `“Said ‘synergize longevity’ on a podcast call for +$${earned.toFixed(0)}.”`
					: `“Shipped client work and banked +$${earned.toFixed(0)}.”`;
	}

	next.status = evaluateStatus(next);
	return { state: next, note, reaction };
}

export function purchaseShopItem(
	prev: GameState,
	itemId: string,
	usePayLater = false
): {
	state: GameState;
	note: string;
	reaction: string;
	blocked?: boolean;
} {
	const item = SHOP_MAP.get(itemId);
	if (!item) {
		return {
			state: prev,
			note: 'Item not found in shop.',
			reaction: '“That listing vanished from the storefront.”',
			blocked: true
		};
	}

	const totalCost = round2(item.price + (item.deliveryFee ?? 0));
	const alreadyOwnedUpgrade =
		item.category === 'upgrade' && (prev.roomUpgrades ?? []).includes(item.id);
	const alreadyOwnedGear =
		item.category === 'gear' &&
		(prev.activeHabits.some((h) => h.id === item.id) ||
			(item.visualTag && prev.activeHabits.some((h) => h.visualTag === item.visualTag)));

	if (alreadyOwnedUpgrade || alreadyOwnedGear) {
		return {
			state: prev,
			note: `You already own ${item.name}.`,
			reaction: `“Already have ${item.name} in the room.”`,
			blocked: true
		};
	}

	const payLater = !prev.hardcoreMode && usePayLater && Boolean(item.payLaterEligible);
	if (!payLater && prev.cash < totalCost) {
		return {
			state: prev,
			note: `Need $${totalCost.toFixed(0)} cash (you have $${prev.cash.toFixed(0)}).`,
			reaction: '“Card declined. Time to click the Desk or use PayLater365.”',
			blocked: true
		};
	}

	const next: GameState = {
		...prev,
		activeHabits: [...prev.activeHabits],
		roomUpgrades: [...(prev.roomUpgrades ?? [])]
	};

	if (payLater) {
		const down = Math.min(next.cash, round2(totalCost * 0.25));
		const financed = round2((totalCost - down) * 1.12);
		next.cash = round2(next.cash - down);
		next.debt = round2(next.debt + financed);
		next.stress = round1(clamp(next.stress + 3, 0, 100));
	} else {
		next.cash = round2(next.cash - totalCost);
	}

	if (item.category === 'delivery') {
		next.vitality = round1(clamp(next.vitality + (item.deltaVitality ?? 0), 0, 100));
		next.energy = round1(clamp(next.energy + (item.deltaEnergy ?? 0), 0, 100));
		next.stress = round1(clamp(next.stress + (item.deltaStress ?? 0), 0, 100));
		const ageShift =
			item.id === 'del-ramen-crate' || item.id === 'del-double-espresso' ? 0.35 : -0.2;
		next.bioAge = round1(clamp((prev.bioAge ?? 30) + ageShift, 18, 65));
		if (item.id === 'del-ramen-crate' || item.id === 'del-double-espresso') {
			next.avatar = evolveBody(next.avatar, 'junk-food');
		} else if (item.id === 'del-salad-dash' || item.id === 'del-grocery-oats') {
			next.avatar = evolveBody(next.avatar, 'clean-food');
		}
	} else if (item.category === 'gear') {
		next.activeHabits.push({
			id: item.id,
			title: item.name,
			platform: 'FruitHealth',
			category: (item.dailyCost ?? 0) >= 1 ? 'grift' : 'plausible',
			domain: item.visualTag === 'walking_shoes' ? 'movement' : 'sleep',
			dayAdopted: next.day,
			dailyCost: item.dailyCost ?? 0,
			dailyLivingSavings: 0,
			dailyTimeMinutes: item.dailyTimeMinutes ?? 5,
			vitalityPerDay: item.vitalityPerDay ?? 0.08,
			energyPerDay: item.energyPerDay ?? 0.08,
			stressPerDay: item.stressPerDay ?? 0.05,
			visualTag: item.visualTag,
			financedWithPayLater: payLater
		});
		next.routineMinutes = computeRoutineMinutes(next.activeHabits);
	} else if (item.category === 'upgrade') {
		next.roomUpgrades?.push(item.id);
	}

	next.status = evaluateStatus(next);
	const note = `Bought ${item.name} ($${totalCost.toFixed(0)}${payLater ? ' via PayLater365' : ''}).`;
	return { state: next, note, reaction: item.reaction };
}

function makeSnapshot(state: GameState, eventNote: string): TelemetryPoint {
	const portfolioValue = state.market ? computePortfolioSummary(state.market).totalValue : 0;
	return {
		day: state.day,
		vitality: round1(state.vitality),
		energy: round1(state.energy),
		stress: round1(state.stress),
		cash: round2(state.cash),
		debt: round2(state.debt),
		netWorth: round2(state.cash + portfolioValue - state.debt),
		routineMinutes: state.routineMinutes,
		eventNote
	};
}

function getMilestoneDays(startDay: number, days: 1 | 7 | 30 | 180): Set<number> {
	const set = new Set<number>();
	const endDay = startDay + days;
	if (days === 1) {
		set.add(endDay);
		return set;
	}
	const step = days === 7 ? 2 : days === 30 ? 5 : 20;
	for (let d = startDay + step; d < endDay; d += step) {
		set.add(d);
	}
	set.add(endDay);
	return set;
}

/**
 * Deterministic multi-day fast-forward engine.
 * Computes all daily ticks in memory and returns ONLY milestone snapshots + final state + Executive Audit.
 */
export function fastForward(
	prev: GameState,
	days: 1 | 7 | 30 | 180
): {
	state: GameState;
	milestones: TelemetryPoint[];
	audit: ExecutiveAudit;
} {
	const startDay = prev.day;
	const milestoneDays = getMilestoneDays(startDay, days);
	const milestones: TelemetryPoint[] = [];

	const initialMarket = ensureMarketState(prev);
	const state: GameState = {
		...prev,
		activeHabits: prev.activeHabits.map((h) => ({ ...h })),
		dismissedIds: prev.dismissedIds.filter((d) => d.untilDay > prev.day),
		hourOfDay: 8,
		roomUsesToday: {},
		gigsDoneToday: 0,
		market: initialMarket
	};

	const billSchedule = getBillSchedule(state.avatar.budgetPreset);
	const storyMeta = getScenarioStory(state.avatar.budgetPreset);
	const startBioAge = state.bioAge ?? 30.0;
	let interestAccrued = 0;
	let feesCharged = 0;
	let griftSpendDelta = 0;
	let burnoutDays = 0;
	let frictionOverloadDays = 0;
	let overdraftEvents = 0;
	let marketMtmDelta = 0;
	let marketDividendsDelta = 0;
	let billsPaidDelta = 0;

	const startVitality = state.vitality;
	const startEnergy = state.energy;
	const startStress = state.stress;
	const startCash = state.cash;
	const startDebt = state.debt;
	const startPortfolio = computePortfolioSummary(initialMarket).totalValue;

	const reveals: string[] = [];

	for (let step = 1; step <= days; step++) {
		state.day += 1;

		// Delayed consequences: name the moment a grift's hype ends or a fundamental starts compounding
		for (const habit of state.activeHabits) {
			if (habit.isStarter) continue;
			const age = state.day - habit.dayAdopted;
			if (habit.category === 'grift' && age === 6) {
				reveals.push(`"${habit.title}" hype wore off. It is now quietly costing you.`);
			} else if (habit.category === 'fundamental' && age === 14) {
				reveals.push(`"${habit.title}" is compounding. Boring is winning.`);
			}
		}

		// Deterministic daily micro-variance (+/- 0.35)
		const r = nextRand(state.rngSeed);
		state.rngSeed = r.nextSeed;
		const dailyNoise = (r.value - 0.5) * 0.65;

		// 0. Stock & crypto market tick (prices, dividends/staking -> cash, portfolio stress)
		const upgrades = new Set(state.roomUpgrades ?? []);
		const yieldBoost =
			(state.avatar.budgetPreset === 'credit-curious' ? 1.2 : 1) *
			(upgrades.has('upg-poster-compound') ? 1.25 : 1);
		const marketStep = advanceMarketDay(state.market!, state.rngSeed);
		state.market = marketStep.market;
		state.rngSeed = marketStep.nextSeed;
		marketMtmDelta = round2(marketMtmDelta + marketStep.dailyMtmPnl);
		const boostedDiv = round2(marketStep.dividendCash * yieldBoost);
		if (boostedDiv > 0) {
			state.cash = round2(state.cash + boostedDiv);
			marketDividendsDelta = round2(marketDividendsDelta + boostedDiv);
		}

		// 1. Financials: income, living cost, habit recurring costs, PayLater365 compounding
		const dailySavings = computeDailyLivingSavings(state.activeHabits);
		const nomadPosterDiscount = state.avatar.budgetPreset === 'nomad-minimalist' ? 3 : 0;
		const catFoodCost = upgrades.has('upg-room-cat') ? 2 : 0;
		const effectiveLivingCost = Math.max(
			14,
			state.dailyLivingCost - dailySavings - nomadPosterDiscount + catFoodCost
		);
		const recurringHabitCost = computeDailyRecurringCost(state.activeHabits);

		const griftDailyCost = state.activeHabits
			.filter((h) => h.category === 'grift')
			.reduce((sum, h) => sum + h.dailyCost, 0);
		griftSpendDelta += griftDailyCost;
		state.totalSpentOnGrifts = round2(state.totalSpentOnGrifts + griftDailyCost);

		const passiveProjectPay = state.projectShipped ? storyMeta.projectPassivePay : 0;
		const dataDividend = state.bioBackupConsent ? BIO_BACKUP_DAILY_DIVIDEND : 0;
		const netDailyCash =
			state.dailyIncome +
			passiveProjectPay +
			dataDividend -
			effectiveLivingCost -
			recurringHabitCost;
		let billsToday = 0;
		const hcMult = state.hardcoreMode ? 1.4 : 1;
		if (state.day % billSchedule.utilityIntervalDays === 0) {
			billsToday += Math.round(billSchedule.utilityAmount * hcMult);
		}
		if (state.day % billSchedule.rentIntervalDays === 0) {
			billsToday += Math.round(billSchedule.rentAmount * hcMult);
		}
		if (billsToday > 0) {
			billsPaidDelta = round2(billsPaidDelta + billsToday);
		}

		state.cash = round2(state.cash + netDailyCash - billsToday);

		if (state.cash < 0) {
			const deficit = Math.abs(state.cash);
			state.cash = 0;
			const overdraftFee = 12;
			state.debt = round2(state.debt + deficit + overdraftFee);
			feesCharged += overdraftFee;
			overdraftEvents += 1;
		}

		// Compound PayLater365 debt daily
		if (state.debt > 0) {
			const dailyInterest = state.debt * (state.debtApr / 365);
			state.debt = round2(state.debt + dailyInterest);
			interestAccrued += dailyInterest;
			state.totalInterestPaid = round2(state.totalInterestPaid + dailyInterest);

			// Monthly $19 PayLater365 "Wellness Convenience Fee" if carrying > $140 balance
			if (state.day % 30 === 0 && state.debt > 140) {
				state.debt = round2(state.debt + 19);
				feesCharged += 19;
			}
		}

		// 2. Domain saturation & diminishing returns calculation
		const domainCounts: Record<string, number> = {};
		let vitDelta = -0.14; // mild natural entropy without fundamentals
		let engDelta = -0.1;
		let strDelta = 0.08;

		for (const habit of state.activeHabits) {
			const age = Math.max(0, state.day - habit.dayAdopted);
			domainCounts[habit.domain] = (domainCounts[habit.domain] ?? 0) + 1;
			const domainStackIndex = domainCounts[habit.domain];

			if (habit.category === 'fundamental') {
				// Boring fundamentals compound stronger over 14-90 days!
				const compoundFactor = Math.min(1.55, 0.72 + age / 55);
				const dim = domainStackIndex > 2 ? 0.7 : 1;
				vitDelta += habit.vitalityPerDay * compoundFactor * dim;
				engDelta += habit.energyPerDay * compoundFactor * dim;
				strDelta += habit.stressPerDay * compoundFactor * dim;
			} else if (habit.category === 'plausible') {
				// Plausible habits work nicely early, then plateau & suffer stacking diminishing returns
				const plateau = age > 45 ? 0.6 : 1.0;
				const stackPenalty = domainStackIndex === 1 ? 1 : domainStackIndex === 2 ? 0.45 : 0.15;
				vitDelta += habit.vitalityPerDay * plateau * stackPenalty;
				engDelta += habit.energyPerDay * plateau * stackPenalty;
				strDelta += habit.stressPerDay;
			} else if (habit.category === 'grift') {
				// Grifts deliver an acute placebo/hype rush in days 1-5, then crash & bleed stress
				if (age <= 5) {
					vitDelta += 0.25;
					engDelta += 0.55;
					strDelta += habit.stressPerDay * 0.55;
				} else {
					const crashMultiplier = Math.min(1.8, 1 + (age - 5) / 60);
					vitDelta += habit.vitalityPerDay * crashMultiplier;
					engDelta += habit.energyPerDay * crashMultiplier;
					strDelta += habit.stressPerDay * crashMultiplier;
				}
			} else {
				vitDelta += habit.vitalityPerDay;
				engDelta += habit.energyPerDay;
				strDelta += habit.stressPerDay;
			}
		}

		// 3. Routine friction & slot overload penalty
		state.routineMinutes = computeRoutineMinutes(state.activeHabits);
		const overloadMinutes = Math.max(0, state.routineMinutes - state.frictionTolerance);
		const nonStarterCount = state.activeHabits.filter((h) => !h.isStarter).length;
		const extraSlots = Math.max(0, nonStarterCount - state.maxSlots);

		if (overloadMinutes > 0 || extraSlots > 0) {
			frictionOverloadDays += 1;
			const frictionStress = overloadMinutes * 0.032 + extraSlots * 0.35;
			strDelta += frictionStress;
			engDelta -= frictionStress * 0.65;
			vitDelta -= frictionStress * 0.22;
		}

		// 4. Debt & volatile portfolio cortisol pressure
		if (state.debt > 150) {
			const debtStress = Math.min(1.6, (state.debt - 150) / 700);
			strDelta += debtStress;
			engDelta -= debtStress * 0.35;
		}
		if (marketStep.stressDelta !== 0) {
			strDelta += marketStep.stressDelta;
		}

		// 5. Chronic stress erodes energy & vitality; low stress helps recovery
		if (state.stress > 72) {
			burnoutDays += 1;
			engDelta -= 0.48;
			vitDelta -= 0.32;
		} else if (state.stress < 32) {
			vitDelta += 0.14;
			engDelta += 0.16;
		}

		// Apply passive room upgrade & wall poster stress dampeners
		if (strDelta > 0) {
			if (state.avatar.budgetPreset === 'mid-burnout') strDelta *= 0.85;
			if (upgrades.has('upg-poster-sleep')) strDelta *= 0.85;
			if (upgrades.has('upg-cozy-rug')) strDelta *= 0.92;
			if (upgrades.has('upg-monstera')) strDelta *= 0.92;
		}
		if (upgrades.has('upg-room-cat')) {
			strDelta -= 0.45;
		}

		state.vitality = round1(clamp(state.vitality + vitDelta + dailyNoise * 0.4, 0, 100));
		state.energy = round1(clamp(state.energy + engDelta + dailyNoise * 0.6, 0, 100));
		state.stress = round1(clamp(state.stress + strDelta - dailyNoise * 0.4, 0, 100));

		// Daily Biological Age drift & Flow State Streak evaluation
		const curBioAge = state.bioAge ?? 30.0;
		let bioDelta = 0.03;
		if (state.vitality >= 72 && state.stress <= 40) bioDelta = -0.22;
		else if (state.vitality >= 60 && state.stress <= 50) bioDelta = -0.08;
		else if (state.stress >= 72 || state.vitality < 42) bioDelta = 0.35;
		if (state.debt > 300) bioDelta += 0.1;
		state.bioAge = round1(clamp(curBioAge + bioDelta, 18.0, 65.0));

		if (state.vitality >= 65 && state.stress <= 40) {
			state.flowStreak = (state.flowStreak ?? 0) + 1;
		} else {
			state.flowStreak = 0;
		}

		// Update run status
		state.status = evaluateStatus(state);

		if (milestoneDays.has(state.day)) {
			const note =
				state.day === startDay + days
					? `Fast-forward complete (+${days}d).`
					: `Milestone Day ${state.day}`;
			milestones.push(makeSnapshot(state, note));
		}
	}

	// Roll Daily Weather, Breaking Market News + Mid-Story Life Event Dilemma on the arrived day
	const weatherRoll = rollWeatherForDay(state.rngSeed);
	state.rngSeed = weatherRoll.nextSeed;
	state.weather = weatherRoll.weather;

	const newsRoll = rollMarketNews(state.day, state.rngSeed);
	state.rngSeed = newsRoll.nextSeed;
	if (newsRoll.news && state.market) {
		state.market = applyMarketNewsShock(state.market, newsRoll.news.assetId, newsRoll.news.impactPct);
		state.lastMarketNews = newsRoll.news;
	} else {
		state.lastMarketNews = null;
	}

	if (state.status === 'active') {
		const dilemmaRoll = pickDilemmaForDay(state, state.rngSeed);
		state.rngSeed = dilemmaRoll.nextSeed;
		if (dilemmaRoll.dilemma) {
			state.activeDilemma = dilemmaRoll.dilemma;
		}
	}

	// Trigger contextual Rival / Friend branching iMessages & Act Checkpoints
	const withChats = triggerDailyChats(state);
	state.cash = withChats.cash;
	state.stress = withChats.stress;
	state.bsImmunity = withChats.bsImmunity;
	state.chatThreads = withChats.chatThreads;
	state.clearedActCheckpoints = withChats.clearedActCheckpoints;

	// Build snappy End-of-Day Recap + Tomorrow Teaser hook for 1-day rollovers
	if (days === 1) {
		const nextAct = getCurrentStoryAct(state);
		const upcoming = getUpcomingBills(state);
		const wMeta = WEATHER_META[state.weather ?? 'sunny'];
		let tomorrowTeaser: string;
		if (state.lastMarketNews) {
			tomorrowTeaser = `${wMeta.label} · Market Alert: ${state.lastMarketNews.assetId} (${state.lastMarketNews.impactPct >= 0 ? '+' : ''}${Math.round(state.lastMarketNews.impactPct * 100)}%)`;
		} else if (upcoming.rentInDays === 1) {
			tomorrowTeaser = `${wMeta.label} · ${upcoming.schedule.rentName} (-$${upcoming.schedule.rentAmount}) due tomorrow!`;
		} else if (upcoming.utilityInDays === 1) {
			tomorrowTeaser = `${wMeta.label} · ${upcoming.schedule.utilityName} (-$${upcoming.schedule.utilityAmount}) due tomorrow.`;
		} else if (state.day === nextAct.targetDay) {
			tomorrowTeaser = `${wMeta.label} · ${storyMeta.rivalHandle} checkpoint on Day ${state.day}!`;
		} else {
			tomorrowTeaser = `${wMeta.label} (${wMeta.buffNote}) · ${nextAct.objective}`;
		}

		const recap: DailyRecap = {
			dayEnded: startDay,
			nextDay: state.day,
			cashDelta: round2(state.cash - startCash),
			bioAgeBefore: startBioAge,
			bioAgeAfter: state.bioAge ?? 30.0,
			flowStreak: state.flowStreak ?? 0,
			flowActive: (state.flowStreak ?? 0) >= 2,
			weatherTomorrow: state.weather ?? 'sunny',
			tomorrowTeaser,
			actNumber: nextAct.num,
			actTitle: nextAct.title,
			projectProgress: state.projectProgress ?? 0,
			projectShipped: Boolean(state.projectShipped),
			reveals
		};
		state.lastDailyRecap = recap;
	} else {
		state.lastDailyRecap = null;
	}

	const endPortfolio = state.market ? computePortfolioSummary(state.market).totalValue : 0;

	const audit = buildExecutiveAudit({
		state,
		startDay,
		days,
		deltas: {
			vitality: round1(state.vitality - startVitality),
			energy: round1(state.energy - startEnergy),
			stress: round1(state.stress - startStress),
			cash: round2(state.cash - startCash),
			debt: round2(state.debt - startDebt),
			netWorth: round2(
				state.cash + endPortfolio - state.debt - (startCash + startPortfolio - startDebt)
			)
		},
		interestAccrued: round2(interestAccrued),
		feesCharged: round2(feesCharged),
		griftSpendDelta: round2(griftSpendDelta),
		burnoutDays,
		frictionOverloadDays,
		overdraftEvents,
		marketMtmDelta: round2(marketMtmDelta),
		marketDividendsDelta: round2(marketDividendsDelta),
		billsPaidDelta: round2(billsPaidDelta)
	});

	return { state, milestones, audit };
}

function evaluateStatus(state: GameState): RunStatus {
	const progress = evaluateStoryProgress(state);
	if (state.debt >= 2000 || progress.netWorth <= -1400) return 'bankrupt';
	if (state.stress >= 95 && state.energy <= 10) return 'burnout';
	if (progress.allGoalsMet) return 'enlightened';
	if (state.day >= progress.story.deadlineDay) return 'deadline';
	return 'active';
}

function buildExecutiveAudit(ctx: {
	state: GameState;
	startDay: number;
	days: number;
	deltas: ExecutiveAudit['deltas'];
	interestAccrued: number;
	feesCharged: number;
	griftSpendDelta: number;
	burnoutDays: number;
	frictionOverloadDays: number;
	overdraftEvents: number;
	marketMtmDelta?: number;
	marketDividendsDelta?: number;
	billsPaidDelta?: number;
}): ExecutiveAudit {
	const { state, startDay, days, deltas } = ctx;
	const griftCount = state.activeHabits.filter((h) => h.category === 'grift').length;
	const fundCount = state.activeHabits.filter((h) => h.category === 'fundamental').length;

	let verdict: AuditVerdict = 'SUSTAINABLE';
	let headline = 'Quietly Functional (Algorithm Disappointed)';

	if (state.status === 'bankrupt' || state.debt > 900 || ctx.overdraftEvents >= 3) {
		verdict = 'DEBT SPIRAL';
		headline = 'Bio-Bankrupt in Four Easy Installments';
	} else if (griftCount >= 2 && deltas.vitality <= 0) {
		verdict = 'GRIFTED';
		headline = 'Premium Urine, Negative Equity';
	} else if (ctx.frictionOverloadDays > days * 0.45 || state.stress >= 74) {
		verdict = 'OVER-OPTIMIZED';
		headline = 'Cortisol-Maxxed Optimization Paralysis';
	} else if (state.vitality >= 78 && state.stress <= 36 && state.debt <= 0) {
		verdict = 'ZEN MONK';
		headline = 'Boringly Alive & Debt-Free';
	} else if (deltas.vitality >= 3 && deltas.stress <= 2) {
		verdict = 'SUSTAINABLE';
		headline = 'Unsexy Fundamentals Are Quietly Winning';
	}

	const findings: string[] = [];

	if (ctx.billsPaidDelta && ctx.billsPaidDelta > 0) {
		findings.push(
			`Auto-paid $${ctx.billsPaidDelta.toFixed(0)} in recurring utility bills & rent over ${days}d.`
		);
	}
	if (ctx.griftSpendDelta > 0) {
		findings.push(
			`Burned $${ctx.griftSpendDelta.toFixed(2)} on recurring bio-grifts over ${days}d (${griftCount} active hype protocol${griftCount === 1 ? '' : 's'}).`
		);
	}
	if (ctx.interestAccrued > 0 || ctx.feesCharged > 0) {
		findings.push(
			`PayLater365 extracted $${ctx.interestAccrued.toFixed(2)} in interest and $${ctx.feesCharged.toFixed(2)} in convenience/overdraft fees.`
		);
	}
	if (ctx.frictionOverloadDays > 0) {
		findings.push(
			`Routine friction (${state.routineMinutes}m/day vs ${state.frictionTolerance}m cap) triggered overload fatigue on ${ctx.frictionOverloadDays}/${days} days.`
		);
	}
	if (fundCount >= 2 && deltas.vitality > 0) {
		findings.push(
			`${fundCount} boring fundamental habits compounded into +${deltas.vitality.toFixed(1)} Vitality with minimal wallet damage.`
		);
	}
	if (ctx.marketMtmDelta && Math.abs(ctx.marketMtmDelta) >= 1) {
		const dir = ctx.marketMtmDelta >= 0 ? 'gained' : 'lost';
		const divNote =
			ctx.marketDividendsDelta && ctx.marketDividendsDelta >= 0.5
				? ` (+$${ctx.marketDividendsDelta.toFixed(2)} cash yield paid)`
				: '';
		findings.push(
			`Portfolio ${dir} ${ctx.marketMtmDelta >= 0 ? '+' : '-'}$${Math.abs(ctx.marketMtmDelta).toFixed(2)} in market swings${divNote}.`
		);
	} else if (ctx.marketDividendsDelta && ctx.marketDividendsDelta >= 0.5) {
		findings.push(
			`Investments paid +$${ctx.marketDividendsDelta.toFixed(2)} in cash dividends & staking yield.`
		);
	}
	if (findings.length === 0) {
		findings.push(
			`Net worth shifted by ${deltas.netWorth >= 0 ? '+' : '-'}$${Math.abs(deltas.netWorth).toFixed(2)} while Vitality moved ${deltas.vitality >= 0 ? '+' : ''}${deltas.vitality.toFixed(1)} pts.`
		);
	}

	const footnotes = [
		'FruitID Legal: Results do not constitute medical, financial, or jawline advice.',
		'PayLater365 Disclosure: Emotional peace is excluded from APR calculations.',
		'Biobuddy Audit Board: Sleep remains stubbornly non-monetizable.',
		'BrainTok Compliance: Every testimonial was filmed in flattering morning light.'
	];
	const lawyerFootnote = footnotes[state.day % footnotes.length];

	return {
		dayStart: startDay,
		dayEnd: state.day,
		daysElapsed: days,
		headline,
		verdict,
		deltas,
		interestAccrued: ctx.interestAccrued,
		feesCharged: ctx.feesCharged,
		griftSpendDelta: ctx.griftSpendDelta,
		findings: findings.slice(0, 4),
		lawyerFootnote
	};
}
