import type { PixelIconName } from '#lib/pixel-icons.js';
import type { VisualGearTag } from '#lib/sim/types.js';

export type ShopCategory = 'delivery' | 'gear' | 'upgrade';

export interface ShopItem {
	id: string;
	category: ShopCategory;
	name: string;
	tagline: string;
	price: number;
	deliveryFee?: number;
	icon: PixelIconName;
	payLaterEligible?: boolean;
	effectLabel: string;
	// Immediate consumable deltas (for food/deliveries)
	deltaVitality?: number;
	deltaEnergy?: number;
	deltaStress?: number;
	// Permanent 3D gear tag (equips on avatar or places in 3D room)
	visualTag?: VisualGearTag;
	dailyTimeMinutes?: number;
	dailyCost?: number;
	vitalityPerDay?: number;
	energyPerDay?: number;
	stressPerDay?: number;
	reaction: string;
}

export const SHOP_CATALOG: ShopItem[] = [
	// === FOOD & DELIVERIES ===
	{
		id: 'del-grocery-oats',
		category: 'delivery',
		name: 'Bulk Oats & Produce Bag',
		tagline: 'Zero hype, 100% grocery store sanity.',
		price: 11,
		icon: 'leaf',
		effectLabel: '+9 VIT · +10 ENG · -3 STR',
		deltaVitality: 9,
		deltaEnergy: 10,
		deltaStress: -3,
		reaction: '“Carried actual groceries inside. My bank app sighed in relief.”'
	},
	{
		id: 'del-salad-dash',
		category: 'delivery',
		name: 'DashBite Artisanal Bowl',
		tagline: '$16 bowl + $8 “small-order wellness fee”.',
		price: 16,
		deliveryFee: 8,
		icon: 'shopping-bag',
		effectLabel: '+11 VIT · +13 ENG · -4 STR',
		deltaVitality: 11,
		deltaEnergy: 13,
		deltaStress: -4,
		reaction: '“Paid $24 for lettuce delivered in a Prius. Delicious shame.”'
	},
	{
		id: 'del-ramen-crate',
		category: 'delivery',
		name: '3 AM Ramen & Neon Energy Pack',
		tagline: 'Fast calories, faster resting heart rate.',
		price: 12,
		deliveryFee: 3,
		icon: 'coffee',
		effectLabel: '+18 ENG · +6 STR · -2 VIT',
		deltaVitality: -2,
		deltaEnergy: 18,
		deltaStress: 6,
		reaction: '“Sodium and caffeine delivered to my door in 14 minutes.”'
	},
	{
		id: 'del-double-espresso',
		category: 'delivery',
		name: 'Double Espresso Express',
		tagline: 'Borrow tomorrow’s energy at 40% APR.',
		price: 7,
		deliveryFee: 3,
		icon: 'zap',
		effectLabel: '+15 ENG · +7 STR',
		deltaEnergy: 15,
		deltaStress: 7,
		reaction: '“Eyes wide open. Productivity questionable.”'
	},

	// === 3D WEARABLES & ROOM GEAR ===
	{
		id: 'gear-walking-shoes',
		category: 'gear',
		name: 'Fresh Walking Sneakers',
		tagline: 'Visible on your 3D character. Compounds quietly.',
		price: 42,
		icon: 'heart',
		effectLabel: '3D Gear · +0.25 VIT/d · -0.15 STR/d',
		visualTag: 'walking_shoes',
		dailyTimeMinutes: 10,
		dailyCost: 0,
		vitalityPerDay: 0.25,
		energyPerDay: 0.14,
		stressPerDay: -0.15,
		reaction: '“New sneakers equipped. Turns out walking is still free.”'
	},
	{
		id: 'gear-amber-glasses',
		category: 'gear',
		name: 'Amber Blue-Blocker Shades',
		tagline: 'Visible on your 3D face. Sepia mode activated.',
		price: 48,
		icon: 'sunglasses',
		payLaterEligible: true,
		effectLabel: '3D Gear · +0.14 ENG/d · uses 2 min/day',
		visualTag: 'amber_glasses',
		dailyTimeMinutes: 2,
		dailyCost: 0,
		vitalityPerDay: 0.04,
		energyPerDay: 0.14,
		stressPerDay: -0.05,
		reaction: '“Everything is orange now. Sleep influencers salute me.”'
	},
	{
		id: 'gear-smart-ring',
		category: 'gear',
		name: 'AuraLoop Smart Ring',
		tagline: 'Glowing 3D ring + $6/mo sleep guilt subscription.',
		price: 220,
		icon: 'sparkles',
		payLaterEligible: true,
		effectLabel: '3D Gear · +0.12 VIT/d · +0.25 STR/d',
		visualTag: 'smart_ring',
		dailyTimeMinutes: 6,
		dailyCost: 0.2,
		vitalityPerDay: 0.12,
		energyPerDay: 0.06,
		stressPerDay: 0.25,
		reaction: '“It already notified me that buying it raised my heart rate.”'
	},
	{
		id: 'gear-cryo-tub',
		category: 'gear',
		name: 'Indoor Cryo-Plunge Barrel',
		tagline: 'Places a 3D ice barrel right inside your room.',
		price: 290,
		icon: 'box',
		payLaterEligible: true,
		effectLabel: '3D Prop · +0.18 ENG/d · +0.3 STR/d',
		visualTag: 'ice_tub',
		dailyTimeMinutes: 15,
		dailyCost: 1.4,
		vitalityPerDay: 0.12,
		energyPerDay: 0.18,
		stressPerDay: 0.3,
		reaction: '“Dragged a giant ice barrel into my room. Neighbors are concerned.”'
	},
	{
		id: 'gear-red-light',
		category: 'gear',
		name: 'PhotonGlow Red LED Visor',
		tagline: 'Glowing 3D cyber-mask for questionable collagen.',
		price: 240,
		icon: 'fire',
		payLaterEligible: true,
		effectLabel: '3D Gear · +0.05 VIT/d · +0.28 STR/d',
		visualTag: 'red_light',
		dailyTimeMinutes: 14,
		dailyCost: 0.5,
		vitalityPerDay: 0.05,
		energyPerDay: -0.05,
		stressPerDay: 0.28,
		reaction: '“I look like a low-budget sci-fi villain. Very bio-optimal.”'
	},
	{
		id: 'gear-supp-wall',
		category: 'gear',
		name: 'Influencer Supplement Tubs',
		tagline: 'Places neon 3D powder tubs on your floor.',
		price: 88,
		icon: 'card',
		payLaterEligible: true,
		effectLabel: '3D Prop · -$2.80/d · +0.22 STR/d',
		visualTag: 'supplement_clutter',
		dailyTimeMinutes: 8,
		dailyCost: 2.8,
		vitalityPerDay: -0.04,
		energyPerDay: 0.04,
		stressPerDay: 0.22,
		reaction: '“Three neon tubs on the floor. Surely this replaces sleep.”'
	},

	// === PERMANENT ROOM UPGRADES ===
	{
		id: 'upg-mattress-topper',
		category: 'upgrade',
		name: 'Memory Foam Mattress Topper',
		tagline: 'Permanently boosts your Bed naps (+6 ENG, -3 STR).',
		price: 125,
		icon: 'bed',
		payLaterEligible: true,
		effectLabel: 'Room Upgrade · Stronger Bed Naps',
		reaction: '“Upgraded the sleep surface. Spine has issued a formal thank-you.”'
	},
	{
		id: 'upg-air-fryer',
		category: 'upgrade',
		name: 'Countertop Air Fryer Kit',
		tagline: 'Permanently boosts Kitchen meals (+4 Health, +3 Energy).',
		price: 85,
		icon: 'home',
		payLaterEligible: true,
		effectLabel: 'Room Upgrade · Better Kitchen Meals',
		reaction: '“Crispy broccoli in 8 minutes. Delivery apps are in shambles.”'
	},
	{
		id: 'upg-poster-sleep',
		category: 'upgrade',
		name: '“SLEEP > GRIND” Wall Poster',
		tagline: 'Hangs on your 3D wall. Permanently lowers daily stress by 15%.',
		price: 38,
		icon: 'moon',
		effectLabel: '3D Wall Poster · -15% Daily Stress',
		reaction: '“Hung the SLEEP > GRIND poster on the wall. Hustle bros are fuming.”'
	},
	{
		id: 'upg-poster-compound',
		category: 'upgrade',
		name: '“COMPOUNDING” Chart Poster',
		tagline: 'Hangs on your 3D wall. +25% cash yield on ETFs & staking.',
		price: 45,
		icon: 'trending-up',
		effectLabel: '3D Wall Poster · +25% Market Yield',
		reaction: '“Taped up the compounding chart. Instant long-term investor posture.”'
	},
	{
		id: 'upg-bedframe',
		category: 'upgrade',
		name: 'Solid Oak Bedframe Glow-Up',
		tagline: 'Physically upgrades your 3D bed (lifts floor mattress!) + better naps.',
		price: 110,
		icon: 'bed',
		payLaterEligible: true,
		effectLabel: '3D Room Glow-Up · +5 Energy, -2 Stress naps',
		reaction: '“Assembled a real bedframe! Back and self-respect both leveled up.”'
	},
	{
		id: 'upg-cozy-rug',
		category: 'upgrade',
		name: 'Monochrome Pixel Rug',
		tagline: 'Places a woven pixel rug in the center of your 3D room. Calms daily stress.',
		price: 65,
		icon: 'home',
		effectLabel: '3D Room Glow-Up · -8% Daily Stress',
		reaction: '“That rug really tied the pixelated room together.”'
	},
	{
		id: 'upg-floor-lamp',
		category: 'upgrade',
		name: 'Warm Arc Floor Lamp',
		tagline: 'Places a glowing 3D standing lamp in your room. +2 Energy on Desk & Bed.',
		price: 75,
		icon: 'sun',
		effectLabel: '3D Room Glow-Up · Cozy Ambient Glow',
		reaction: '“Overhead lighting officially retired. Pure cozy ambience.”'
	},
	{
		id: 'upg-room-cat',
		category: 'upgrade',
		name: 'Adopt Pixel Cat (“Mochi”)',
		tagline: 'A 3D pixel cat wanders your room! Click to pet for -8 Stress (+$2/d food).',
		price: 95,
		icon: 'heart-solid',
		effectLabel: '3D Room Pet · Click to Pet (-8 Stress)',
		reaction: '“Mochi immediately claimed the center of the floor. Worth every cent.”'
	},
	{
		id: 'upg-monstera',
		category: 'upgrade',
		name: 'Giant Monstera (“Gerald”)',
		tagline: 'A big leafy roommate in the corner. Stress builds 8% slower all day.',
		price: 42,
		icon: 'leaf',
		effectLabel: '3D Room Plant · -8% Stress Build-up',
		reaction: '“Gerald has more leaves than you have hobbies. Breathing feels easier.”'
	},
	{
		id: 'upg-blackout-curtains',
		category: 'upgrade',
		name: 'Blackout Curtains',
		tagline: 'Heavy drapes on your window. Bed rests give +3 Energy and -2 Stress.',
		price: 68,
		icon: 'moon',
		payLaterEligible: true,
		effectLabel: '3D Window Drapes · Deeper Bed Rest',
		reaction: '“Streetlight: defeated. Circadian rhythm: cautiously optimistic.”'
	},
	{
		id: 'upg-neon-sign',
		category: 'upgrade',
		name: '“TOUCH GRASS” Neon Sign',
		tagline: 'Glows above your workspace. Desk work earns +5 XP.',
		price: 58,
		icon: 'sparkles',
		effectLabel: '3D Wall Neon · +5 XP per Desk Session',
		reaction: '“Installed a sign telling you to go outside. Then sat under it for six hours.”'
	}
];

export const SHOP_MAP = new Map<string, ShopItem>(SHOP_CATALOG.map((item) => [item.id, item]));

export type EffectTone = 'good' | 'bad' | 'neutral';

/**
 * Split an effect label like "+9 VIT · -3 STR" into parts tagged by whether they help.
 * Stress is inverted: going down is good. Untagged parts (e.g. "3D Gear") stay neutral.
 */
export function effectParts(label: string): { text: string; tone: EffectTone }[] {
	return label.split(' · ').map((text) => {
		const m = /^([+-])\s*\$?[\d.]+.*?\b(VIT|ENG|STR)\b/.exec(text.trim());
		if (!m) return { text, tone: 'neutral' };
		const up = m[1] === '+';
		const good = m[2] === 'STR' ? !up : up;
		return { text, tone: good ? 'good' : 'bad' };
	});
}
