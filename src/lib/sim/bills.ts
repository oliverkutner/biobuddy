import type { PixelIconName } from '#lib/pixel-icons.js';
import type { BudgetPreset } from '#lib/schemas/onboarding.js';
import { bodyTraits } from './body';
import { getCareerInfo } from './events';
import { getScenarioStory, getTimeWindowBuff } from './stories';
import type { GameState, WorkGigId } from './types';

export interface ScenarioBillSchedule {
	utilityName: string;
	utilityAmount: number;
	utilityIntervalDays: number;
	rentName: string;
	rentAmount: number;
	rentIntervalDays: number;
	hourlyMeterDrain: number;
}

export const SCENARIO_BILLS: Record<BudgetPreset, ScenarioBillSchedule> = {
	'broke-intern': {
		utilityName: 'Power & Wi-Fi Bill',
		utilityAmount: 24,
		utilityIntervalDays: 3,
		rentName: 'Room Rent',
		rentAmount: 95,
		rentIntervalDays: 7,
		hourlyMeterDrain: 0.55
	},
	'mid-burnout': {
		utilityName: 'Electric, Water & Wi-Fi',
		utilityAmount: 38,
		utilityIntervalDays: 3,
		rentName: 'Studio Rent',
		rentAmount: 155,
		rentIntervalDays: 7,
		hourlyMeterDrain: 0.85
	},
	'credit-curious': {
		utilityName: 'Loft Utilities & Fiber',
		utilityAmount: 52,
		utilityIntervalDays: 3,
		rentName: 'Designer Loft Rent',
		rentAmount: 210,
		rentIntervalDays: 7,
		hourlyMeterDrain: 1.15
	},
	'night-shift': {
		utilityName: 'Utilities & AC Bill',
		utilityAmount: 34,
		utilityIntervalDays: 3,
		rentName: 'Apartment Rent',
		rentAmount: 135,
		rentIntervalDays: 7,
		hourlyMeterDrain: 0.75
	},
	'suburban-parent': {
		utilityName: 'Family Utilities & Water',
		utilityAmount: 48,
		utilityIntervalDays: 3,
		rentName: 'Mortgage & HOA',
		rentAmount: 190,
		rentIntervalDays: 7,
		hourlyMeterDrain: 1.0
	},
	'nomad-minimalist': {
		utilityName: 'eSIM & Co-Working Pass',
		utilityAmount: 22,
		utilityIntervalDays: 3,
		rentName: 'Weekly Hostel Bunk',
		rentAmount: 105,
		rentIntervalDays: 7,
		hourlyMeterDrain: 0.5
	}
};

export interface WorkGigMeta {
	id: WorkGigId;
	name: string;
	tagline: string;
	pay: number;
	energyCost: number;
	stressCost: number;
	hours: number;
	icon: PixelIconName;
	reaction: string;
}

export const WORK_GIGS: WorkGigMeta[] = [
	{
		id: 'micro-task',
		name: 'Quick Bug Fix / Micro-Gig',
		tagline: 'Fast remote ticket. Low stress, quick cash.',
		pay: 26,
		energyCost: 8,
		stressCost: 4,
		hours: 1,
		icon: 'laptop',
		reaction: '“Patched a CSS bug in 45 minutes. Easy +$26.”'
	},
	{
		id: 'client-sprint',
		name: 'Freelance Client Sprint',
		tagline: 'Focused deep-work block for solid pay.',
		pay: 58,
		energyCost: 16,
		stressCost: 9,
		hours: 2,
		icon: 'card',
		reaction: '“Invoice marked paid! +$58 landed in the wallet.”'
	},
	{
		id: 'delivery-shift',
		name: 'Evening Courier Shift',
		tagline: 'Big payout, heavy on legs and cortisol.',
		pay: 88,
		energyCost: 24,
		stressCost: 13,
		hours: 3,
		icon: 'shopping-bag',
		reaction: '“Delivered 9 artisanal salads. Pocketed +$88.”'
	},
	{
		id: 'sell-clutter',
		name: 'Flip Unused Gear Online',
		tagline: 'Declutter your room for instant bill money.',
		pay: 34,
		energyCost: 5,
		stressCost: 2,
		hours: 1,
		icon: 'box',
		reaction: '“Sold an unopened bio-gadget online for +$34.”'
	}
];

export const WORK_GIG_MAP = new Map<WorkGigId, WorkGigMeta>(WORK_GIGS.map((g) => [g.id, g]));

export const MAX_GIGS_PER_DAY = 4;

export function getBillSchedule(preset: BudgetPreset): ScenarioBillSchedule {
	return SCENARIO_BILLS[preset] ?? SCENARIO_BILLS['mid-burnout'];
}

export function getUpcomingBills(state: GameState): {
	schedule: ScenarioBillSchedule;
	utilityInDays: number;
	rentInDays: number;
} {
	const base = getBillSchedule(state.avatar.budgetPreset);
	const mult = state.hardcoreMode ? 1.4 : 1;
	const schedule: ScenarioBillSchedule =
		mult === 1
			? base
			: {
					...base,
					utilityAmount: Math.round(base.utilityAmount * mult),
					rentAmount: Math.round(base.rentAmount * mult),
					hourlyMeterDrain: Math.round(base.hourlyMeterDrain * mult * 100) / 100
				};
	const uRem = schedule.utilityIntervalDays - (state.day % schedule.utilityIntervalDays);
	const rRem = schedule.rentIntervalDays - (state.day % schedule.rentIntervalDays);
	return {
		schedule,
		utilityInDays: uRem === 0 ? schedule.utilityIntervalDays : uRem,
		rentInDays: rRem === 0 ? schedule.rentIntervalDays : rRem
	};
}

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
	return Math.round(val * 10) / 10;
}

function round2(val: number): number {
	return Math.round(val * 100) / 100;
}

export function performWorkGig(
	prev: GameState,
	gigId: WorkGigId,
	perfectBonus = false
): {
	state: GameState;
	note: string;
	reaction: string;
	blocked?: boolean;
} {
	const gig = WORK_GIG_MAP.get(gigId);
	if (!gig) {
		return {
			state: prev,
			note: 'Gig not found.',
			reaction: '“That gig listing just disappeared.”',
			blocked: true
		};
	}

	const doneToday = prev.gigsDoneToday ?? 0;
	if (doneToday >= MAX_GIGS_PER_DAY) {
		return {
			state: prev,
			note: `Already completed ${MAX_GIGS_PER_DAY} gigs today.`,
			reaction: '“Zero hours left today. Nap or advance to tomorrow.”',
			blocked: true
		};
	}

	if (prev.energy < gig.energyCost) {
		return {
			state: prev,
			note: `Need at least ${gig.energyCost} Energy for ${gig.name}.`,
			reaction: '“Too exhausted to work. Click the Bed to recharge first.”',
			blocked: true
		};
	}

	const career = getCareerInfo(prev.skillXp);
	const story = getScenarioStory(prev.avatar.budgetPreset);
	const payBonus = prev.avatar.budgetPreset === 'broke-intern' && gigId !== 'sell-clutter' ? 1.15 : 1;
	const skillMult = perfectBonus ? 1.35 : 1;
	const timeWindow = getTimeWindowBuff(prev.hourOfDay ?? 8);
	const focusWindowMult = timeWindow.id === 'focus' ? 1.25 : 1;
	const flowMult = (prev.flowStreak ?? 0) >= 2 ? 1.35 : 1;
	const heightPremium = bodyTraits(prev.avatar).gigPayMult;
	const earned = round2(
		gig.pay * payBonus * career.payMultiplier * skillMult * focusWindowMult * flowMult * heightPremium
	);
	const xpGain = Math.round(
		((gigId === 'delivery-shift' ? 22 : gigId === 'client-sprint' ? 18 : 12) + (perfectBonus ? 8 : 0)) *
			flowMult
	);
	const stressAdd = Math.max(1, gig.stressCost - (perfectBonus ? 3 : 0));

	const prevProj = prev.projectProgress ?? 0;
	const projGain = gigId === 'sell-clutter' ? 4 : perfectBonus ? 15 : 10;
	const nextProj = Math.min(100, prevProj + projGain);
	const justShipped = !prev.projectShipped && nextProj >= 100;

	const next: GameState = {
		...prev,
		cash: round2(prev.cash + earned),
		energy: round1(clamp(prev.energy - gig.energyCost, 0, 100)),
		stress: round1(clamp(prev.stress + stressAdd, 0, 100)),
		hourOfDay: Math.min(23.75, (prev.hourOfDay ?? 8) + gig.hours),
		gigsDoneToday: doneToday + 1,
		skillXp: (prev.skillXp ?? 0) + xpGain,
		projectProgress: nextProj,
		projectShipped: Boolean(prev.projectShipped || justShipped)
	};

	const bonusTags: string[] = [];
	if (perfectBonus) bonusTags.push('PERFECT');
	if (timeWindow.id === 'focus') bonusTags.push('PEAK +25%');
	if ((prev.flowStreak ?? 0) >= 2) bonusTags.push('FLOW 1.35x');

	return {
		state: next,
		note: `${gig.name}${bonusTags.length > 0 ? ` (${bonusTags.join(' · ')})` : ''}: +$${earned.toFixed(0)} · +${xpGain} XP`,
		reaction: justShipped
			? `“LAUNCHED ${story.projectName}! Now earning +$${story.projectPassivePay}/day passive income!”`
			: perfectBonus
				? `“PERFECT FOCUS! Shipped ${gig.name} for +$${earned.toFixed(0)}!”`
				: gig.reaction
	};
}

/**
 * Real-time living simulation tick (called continuously as the in-game clock advances).
 * Drains Energy, gently shifts Health & Stress based on current condition, and ticks down
 * small ongoing utility/living meter costs so the player actively fulfills needs & earns cash.
 */
type NeedLevels = Pick<GameState, 'energy' | 'stress' | 'vitality' | 'cash'>;

/** Tells the player what to do the moment a need crosses into the danger zone (null otherwise). */
export function needWarning(prev: NeedLevels, next: NeedLevels): string | null {
	if (next.energy < 28 && prev.energy >= 28) {
		return '“Running on fumes… click the Bed to recharge.”';
	}
	if (next.stress > 72 && prev.stress <= 72) {
		return '“Stress is spiking. Stretch on the Mat or tap the Wall Poster.”';
	}
	if (next.vitality < 42 && prev.vitality >= 42) {
		return '“Feeling run-down. Click the Kitchen for real food.”';
	}
	if (next.cash < 25 && prev.cash >= 25) {
		return '“Cash is getting tight. Work the Desk or check Phone → Work.”';
	}
	return null;
}

/**
 * Turn-based time: the clock only moves when an action spends hours. Applies the same hourly
 * needs drain (energy, stress, health, living-cost meter) for exactly the hours spent.
 */
export function applyHoursSpent(before: GameState, after: GameState): GameState {
	const hours = (after.hourOfDay ?? 8) - (before.hourOfDay ?? 8);
	if (hours <= 0) return after;
	const tick = applyRealtimeNeedTick({ ...after, hourOfDay: before.hourOfDay }, hours);
	return { ...tick.state, hourOfDay: after.hourOfDay };
}

export function applyRealtimeNeedTick(
	prev: GameState,
	hoursDelta: number
): {
	state: GameState;
	rolledMidnight: boolean;
	lowNeedThought: string | null;
} {
	const schedule = getBillSchedule(prev.avatar.budgetPreset);
	const nextHour = (prev.hourOfDay ?? 8) + hoursDelta;
	const rolledMidnight = nextHour >= 24;

	const isLateNight = nextHour >= 22;
	const isOverloaded = prev.routineMinutes > prev.frictionTolerance;

	// Energy drains steadily while awake (faster late at night or when routine is overloaded)
	const body = bodyTraits(prev.avatar, prev.roomUpgrades ?? []);
	const energyDrainPerHr =
		((isLateNight ? 2.6 : 1.55) + (isOverloaded ? 0.55 : 0)) * body.energyDrainMult;
	const nextEnergy = round1(clamp(prev.energy - energyDrainPerHr * hoursDelta, 0, 100));

	// Stress creeps up gradually while awake, faster when exhausted or carrying debt
	let stressGainPerHr = 0.55;
	if (nextEnergy < 30) stressGainPerHr += 0.85;
	if (prev.debt > 120) stressGainPerHr += 0.45;
	if (isOverloaded) stressGainPerHr += 0.5;
	if (prev.avatar.budgetPreset === 'mid-burnout') stressGainPerHr *= 0.85;
	if ((prev.roomUpgrades ?? []).includes('upg-poster-sleep')) stressGainPerHr *= 0.85;
	if ((prev.roomUpgrades ?? []).includes('upg-monstera')) stressGainPerHr *= 0.92;
	stressGainPerHr *= body.stressGainMult;
	const nextStress = round1(clamp(prev.stress + stressGainPerHr * hoursDelta, 0, 100));

	// Health drifts slightly down over the day (faster if running on fumes or high stress)
	let healthDrainPerHr = 0.28;
	if (nextEnergy < 22) healthDrainPerHr += 0.75;
	if (nextStress > 74) healthDrainPerHr += 0.7;
	const nextVitality = round1(clamp(prev.vitality - healthDrainPerHr * hoursDelta, 0, 100));

	// Ongoing small utility/living meter tick (power, transit, everyday spend)
	const meterCost = round2(schedule.hourlyMeterDrain * hoursDelta);
	const nextCash = round2(Math.max(0, prev.cash - meterCost));

	const lowNeedThought = needWarning(prev, {
		energy: nextEnergy,
		stress: nextStress,
		vitality: nextVitality,
		cash: nextCash
	});

	return {
		state: {
			...prev,
			hourOfDay: rolledMidnight ? 8 : Math.round(nextHour * 100) / 100,
			energy: nextEnergy,
			stress: nextStress,
			vitality: nextVitality,
			cash: nextCash
		},
		rolledMidnight,
		lowNeedThought
	};
}
