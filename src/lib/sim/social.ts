import { nextRand } from './rng';
import type { GameState, NpcId, NpcRelationships, PlatformSource, WeatherKind } from './types';

export interface WeatherMeta {
	id: WeatherKind;
	label: string;
	short: string;
	buffNote: string;
}

export const WEATHER_META: Record<WeatherKind, WeatherMeta> = {
	sunny: {
		id: 'sunny',
		label: 'Sunny Day',
		short: 'SUN',
		buffNote: '+2 Health on Workouts'
	},
	rainy: {
		id: 'rainy',
		label: 'Cozy Rain',
		short: 'RAIN',
		buffNote: '-3 Stress on Bed Naps'
	},
	cloudy: {
		id: 'cloudy',
		label: 'Overcast',
		short: 'CLD',
		buffNote: 'Steady Focus Day'
	},
	golden: {
		id: 'golden',
		label: 'Golden Glow',
		short: 'GOLD',
		buffNote: '-2 Extra Stress on Poster & Bed'
	}
};

export function rollWeatherForDay(rngSeed: number): { weather: WeatherKind; nextSeed: number } {
	const r = nextRand(rngSeed);
	const v = r.value;
	let weather: WeatherKind;
	if (v < 0.36) weather = 'sunny';
	else if (v < 0.64) weather = 'rainy';
	else if (v < 0.84) weather = 'cloudy';
	else weather = 'golden';
	return { weather, nextSeed: r.nextSeed };
}

export interface NpcActionSpec {
	id: 'chat' | 'hangout' | 'perk';
	label: string;
	effectLabel: string;
	cost: number;
	minBond?: number;
	perkCooldownDays?: number;
}

export interface NpcContactMeta {
	id: NpcId;
	name: string;
	role: string;
	handle: string;
	platform: PlatformSource;
	initialBond: number;
	bio: string;
	actions: NpcActionSpec[];
}

export const NPC_CONTACTS: NpcContactMeta[] = [
	{
		id: 'maya',
		name: 'Maya Chen',
		role: 'Best Friend',
		handle: '@MayaAndSam2026',
		platform: 'InstaGlow',
		initialBond: 48,
		bio: 'Grounded designer friend. Great for stress relief and freelance referrals.',
		actions: [
			{
				id: 'chat',
				label: 'Text Maya',
				effectLabel: 'Free · -6 Stress · +10 Bond',
				cost: 0
			},
			{
				id: 'hangout',
				label: 'Park Coffee',
				effectLabel: '-$10 · -16 Stress · +5 Health · +16 Bond',
				cost: 10
			},
			{
				id: 'perk',
				label: 'Ask Referral',
				effectLabel: '+$75 Freelance Lead (Bond ≥ 70)',
				cost: 0,
				minBond: 70,
				perkCooldownDays: 4
			}
		]
	},
	{
		id: 'kyle',
		name: 'Kyle Vance',
		role: 'Crypto & Hustle Pal',
		handle: '@DeskZenFounder',
		platform: 'BrainTok',
		initialBond: 36,
		bio: 'Loud, optimistic, occasionally spots lucrative side flips and skill XP.',
		actions: [
			{
				id: 'chat',
				label: 'Debate Tech',
				effectLabel: 'Free · +14 XP · +2 Stress · +10 Bond',
				cost: 0
			},
			{
				id: 'hangout',
				label: 'Gym & Shakes',
				effectLabel: '-$12 · +8 Energy · +5 Health · +16 Bond',
				cost: 12
			},
			{
				id: 'perk',
				label: 'Side Flip Tip',
				effectLabel: '+$65 Flip Profit (Bond ≥ 70)',
				cost: 0,
				minBond: 70,
				perkCooldownDays: 4
			}
		]
	},
	{
		id: 'mom',
		name: 'Mom',
		role: 'Family Support',
		handle: 'Boring Doctor Newsletter',
		platform: 'RealityCheck',
		initialBond: 62,
		bio: 'Asks if you ate real vegetables. Can spot emergency rent if you stay close.',
		actions: [
			{
				id: 'chat',
				label: 'Call Mom',
				effectLabel: 'Free · -10 Stress · +4 Health · +10 Bond',
				cost: 0
			},
			{
				id: 'hangout',
				label: 'Home Dinner',
				effectLabel: 'Free · +10 Health · +12 Energy · -10 Stress · +16 Bond',
				cost: 0
			},
			{
				id: 'perk',
				label: 'Emergency Spot',
				effectLabel: '+$120 Interest-Free Help (Bond ≥ 75)',
				cost: 0,
				minBond: 75,
				perkCooldownDays: 7
			}
		]
	}
];

export function createInitialRelationships(): NpcRelationships {
	return {
		maya: { bond: 48, lastContactDay: 0, lastPerkDay: -10 },
		kyle: { bond: 36, lastContactDay: 0, lastPerkDay: -10 },
		mom: { bond: 62, lastContactDay: 0, lastPerkDay: -10 }
	};
}

export function ensureRelationships(state: GameState): NpcRelationships {
	if (state.relationships && state.relationships.maya && state.relationships.kyle && state.relationships.mom) {
		return state.relationships;
	}
	return createInitialRelationships();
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

export function interactWithNpc(
	prev: GameState,
	npcId: NpcId,
	actionId: 'chat' | 'hangout' | 'perk'
): { state: GameState; note: string; reaction: string; blocked?: boolean } {
	const meta = NPC_CONTACTS.find((c) => c.id === npcId);
	if (!meta) {
		return { state: prev, note: 'Contact not found.', reaction: '“Wrong number.”', blocked: true };
	}
	const action = meta.actions.find((a) => a.id === actionId);
	if (!action) {
		return { state: prev, note: 'Action not found.', reaction: '“Not available.”', blocked: true };
	}

	const rels = ensureRelationships(prev);
	const cur = rels[npcId];

	if (actionId !== 'perk' && cur.lastContactDay >= prev.day) {
		return {
			state: prev,
			note: `Already hung out or talked with ${meta.name} today.`,
			reaction: `“Already caught up with ${meta.name} today. Text again tomorrow.”`,
			blocked: true
		};
	}

	if (action.cost > 0 && prev.cash < action.cost) {
		return {
			state: prev,
			note: `Need $${action.cost} cash for ${action.label}.`,
			reaction: '“Short on cash right now. Work a shift or pick a free chat.”',
			blocked: true
		};
	}

	if (actionId === 'perk') {
		if (action.minBond && cur.bond < action.minBond) {
			return {
				state: prev,
				note: `Need Bond ${action.minBond}+ with ${meta.name}.`,
				reaction: `“Keep texting ${meta.name} to reach Bond ${action.minBond} first.”`,
				blocked: true
			};
		}
		const cd = action.perkCooldownDays ?? 4;
		if (prev.day - cur.lastPerkDay < cd) {
			const wait = cd - (prev.day - cur.lastPerkDay);
			return {
				state: prev,
				note: `Available again in ${wait}d.`,
				reaction: `“${meta.name} can help again in ${wait} day${wait === 1 ? '' : 's'}.”`,
				blocked: true
			};
		}
	}

	let cash = round2(prev.cash - action.cost);
	let vitality = prev.vitality;
	let energy = prev.energy;
	let stress = prev.stress;
	let skillXp = prev.skillXp ?? 0;
	let bond = cur.bond;
	let lastContactDay = cur.lastContactDay;
	let lastPerkDay = cur.lastPerkDay;
	let reaction: string;
	let note: string;

	if (npcId === 'maya') {
		if (actionId === 'chat') {
			stress = round1(clamp(stress - 6, 0, 100));
			bond = clamp(bond + 10, 0, 100);
			lastContactDay = prev.day;
			note = 'Texted Maya (-6 Stress, +10 Bond).';
			reaction = '“Maya sent three memes and zero affiliate links. Instant calm.”';
		} else if (actionId === 'hangout') {
			stress = round1(clamp(stress - 16, 0, 100));
			vitality = round1(clamp(vitality + 5, 0, 100));
			bond = clamp(bond + 16, 0, 100);
			lastContactDay = prev.day;
			note = 'Park coffee with Maya (-$10, -16 Stress, +5 Health).';
			reaction = '“Actual sunlight and a friend who listens. Cortisol obliterated.”';
		} else {
			cash = round2(cash + 75);
			skillXp += 15;
			lastPerkDay = prev.day;
			note = 'Maya referred a freelance client (+$75, +15 XP).';
			reaction = '“Maya hooked me up with a clean +$75 design referral!”';
		}
	} else if (npcId === 'kyle') {
		if (actionId === 'chat') {
			skillXp += 14;
			stress = round1(clamp(stress + 2, 0, 100));
			bond = clamp(bond + 10, 0, 100);
			lastContactDay = prev.day;
			note = 'Debated tech with Kyle (+14 XP, +10 Bond).';
			reaction = '“Kyle ranted for 20 minutes, but actually dropped a useful trick (+14 XP).”';
		} else if (actionId === 'hangout') {
			energy = round1(clamp(energy + 8, 0, 100));
			vitality = round1(clamp(vitality + 5, 0, 100));
			bond = clamp(bond + 16, 0, 100);
			lastContactDay = prev.day;
			note = 'Gym & shakes with Kyle (-$12, +8 Energy, +5 Health).';
			reaction = '“Solid lift with Kyle. Surprisingly motivational.”';
		} else {
			cash = round2(cash + 65);
			lastPerkDay = prev.day;
			note = 'Kyle’s side flip tip paid +$65.';
			reaction = '“Followed Kyle’s resale flip tip and cleared +$65 cash!”';
		}
	} else {
		if (actionId === 'chat') {
			stress = round1(clamp(stress - 10, 0, 100));
			vitality = round1(clamp(vitality + 4, 0, 100));
			bond = clamp(bond + 10, 0, 100);
			lastContactDay = prev.day;
			note = 'Called Mom (-10 Stress, +4 Health, +10 Bond).';
			reaction = '“Mom reminded me to drink water and sleep. Undefeated advice.”';
		} else if (actionId === 'hangout') {
			vitality = round1(clamp(vitality + 10, 0, 100));
			energy = round1(clamp(energy + 12, 0, 100));
			stress = round1(clamp(stress - 10, 0, 100));
			bond = clamp(bond + 16, 0, 100);
			lastContactDay = prev.day;
			note = 'Home dinner at Mom’s (+10 Health, +12 Energy, -10 Stress).';
			reaction = '“Left Mom’s house with Tupperware and zero stress.”';
		} else {
			cash = round2(cash + 120);
			stress = round1(clamp(stress - 6, 0, 100));
			lastPerkDay = prev.day;
			note = 'Mom spotted +$120 emergency rent help (0% APR!).';
			reaction = '“Mom wired $120 at 0% APR. PayLater365 is devastated.”';
		}
	}

	// Seeing people takes time: a text is quick, a hangout eats the afternoon
	const hoursSpent = actionId === 'hangout' ? 2 : 0.5;
	const next: GameState = {
		...prev,
		hourOfDay: Math.min(23.5, (prev.hourOfDay ?? 8) + hoursSpent),
		cash,
		vitality,
		energy,
		stress,
		skillXp,
		relationships: {
			...rels,
			[npcId]: { bond, lastContactDay, lastPerkDay }
		}
	};

	return { state: next, note, reaction };
}
