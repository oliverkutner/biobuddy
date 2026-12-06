import { nextRand } from './rng';
import { recordPath } from './path';
import { computePortfolioSummary, ensureMarketState } from './markets';
import type {
	AchievementId,
	GameState,
	LifeEventDilemma,
	MarketAssetId,
	MarketNewsEvent,
	PlayerMetaProfile
} from './types';

export interface CareerLevelInfo {
	level: number;
	title: string;
	xp: number;
	nextLevelXp: number | null;
	progressPct: number;
	payMultiplier: number;
}

const CAREER_TIERS = [
	{ level: 1, title: 'Rookie', minXp: 0, payMultiplier: 1.0 },
	{ level: 2, title: 'Hustler', minXp: 55, payMultiplier: 1.15 },
	{ level: 3, title: 'Senior', minXp: 140, payMultiplier: 1.32 },
	{ level: 4, title: 'Indie Pro', minXp: 260, payMultiplier: 1.5 },
	{ level: 5, title: 'Legend', minXp: 420, payMultiplier: 1.75 }
] as const;

export function getCareerInfo(skillXp = 0): CareerLevelInfo {
	const xp = Math.max(0, Math.round(skillXp));
	let tierIdx = 0;
	for (let i = CAREER_TIERS.length - 1; i >= 0; i--) {
		if (xp >= CAREER_TIERS[i].minXp) {
			tierIdx = i;
			break;
		}
	}
	const cur = CAREER_TIERS[tierIdx];
	const next = CAREER_TIERS[tierIdx + 1] ?? null;
	const progressPct = next
		? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100))
		: 100;

	return {
		level: cur.level,
		title: cur.title,
		xp,
		nextLevelXp: next ? next.minXp : null,
		progressPct,
		payMultiplier: cur.payMultiplier
	};
}

export const LIFE_DILEMMAS: LifeEventDilemma[] = [
	{
		id: 'evt-laptop-screen',
		platform: 'RealityCheck',
		handle: '@TechRepairGreg',
		title: 'Your laptop screen flickered and died',
		body: 'Mid-sprint, your display went full cyberpunk static. You need it working before tomorrow’s gigs.',
		options: [
			{
				id: 'pay-cash',
				path: ['cash'],
				label: 'Fix It Cash (-$80)',
				effectLabel: '-$80 · -3 Stress · +10 XP',
				cashDelta: -80,
				stressDelta: -3,
				xpDelta: 10,
				reaction: '“Paid cash for a clean screen swap. Zero interest drama.”'
			},
			{
				id: 'pay-in-4',
				path: ['leverage'],
				label: 'Pay in 4 (+$90 Debt)',
				effectLabel: '+$90 PayLater Debt · +6 Stress',
				debtDelta: 90,
				stressDelta: 6,
				reaction: '“Put the repair on Pay in 4. Future me sends regards.”'
			},
			{
				id: 'diy-fix',
				path: ['hustle'],
				label: 'DIY Ribbon Cable Hack',
				effectLabel: 'Free · -18 Energy · +10 Stress · +20 XP',
				energyDelta: -18,
				stressDelta: 10,
				xpDelta: 20,
				reaction: '“Two hours of TubeTube tutorials and electrical tape. Somehow it boots!”'
			}
		]
	},
	{
		id: 'evt-friend-wedding',
		platform: 'InstaGlow',
		handle: '@MayaAndSam2026',
		title: 'Friend’s weekend cabin getaway',
		body: 'Your closest friend is hosting a low-key cabin weekend. Good laughs and real rest—or stay home and save.',
		options: [
			{
				id: 'go-trip',
				path: ['rest'],
				label: 'Go & Unplug (-$95)',
				effectLabel: '-$95 · -16 Stress · +8 Health · +8 Energy',
				cashDelta: -95,
				stressDelta: -16,
				healthDelta: 8,
				energyDelta: 8,
				reaction: '“Actual human laughter beat every $90 supplement on earth.”'
			},
			{
				id: 'send-gift',
				path: ['cash'],
				label: 'Send Card & Stay Home (-$20)',
				effectLabel: '-$20 · +5 Stress',
				cashDelta: -20,
				stressDelta: 5,
				reaction: '“Sent a nice card and guarded the budget. Mild FOMO.”'
			}
		]
	},
	{
		id: 'evt-tax-refund',
		platform: 'RealityCheck',
		handle: 'Treasury Auto-Notice',
		title: 'Surprise tax refund landed!',
		body: 'You overpaid quarterly estimates last year. $130 is ready to claim.',
		options: [
			{
				id: 'bank-it',
				path: ['cash'],
				label: 'Deposit Straight to Cash (+$130)',
				effectLabel: '+$130 Cash · -6 Stress',
				cashDelta: 130,
				stressDelta: -6,
				reaction: '“+$130 tax refund! Utility bills suddenly look less scary.”'
			},
			{
				id: 'spa-day',
				path: ['rest'],
				label: 'Half Cash, Half Real Massage (+$65)',
				effectLabel: '+$65 Cash · -14 Stress · +6 Health',
				cashDelta: 65,
				stressDelta: -14,
				healthDelta: 6,
				reaction: '“Pocketed $65 and untied a shoulder knot from 2023.”'
			}
		]
	},
	{
		id: 'evt-viral-post',
		platform: 'BrainTok',
		handle: '@IndieFeedDaily',
		title: 'Your side project went mini-viral!',
		body: 'A random screenshot of your build hit 40k views overnight. Paid inquiries are sitting in your inbox.',
		options: [
			{
				id: 'ship-pro',
				path: ['hustle'],
				label: 'Ship Quick Pro Tier (+$145)',
				effectLabel: '+$145 · -16 Energy · +8 Stress · +28 XP',
				cashDelta: 145,
				energyDelta: -16,
				stressDelta: 8,
				xpDelta: 28,
				reaction: '“Swipely notifications singing! +$145 and serious XP.”'
			},
			{
				id: 'stay-chill',
				path: ['rest'],
				label: 'Log Off & Enjoy the Win (+$45)',
				effectLabel: '+$45 · -8 Stress · +12 XP',
				cashDelta: 45,
				stressDelta: -8,
				xpDelta: 12,
				reaction: '“Took the tip jar money and didn’t let dopamine hijack my week.”'
			}
		]
	},
	{
		id: 'evt-landlord-inspect',
		platform: 'RealityCheck',
		handle: '@LandlordGary',
		title: 'Surprise apartment inspection tomorrow',
		body: 'Gary is doing a 10-minute walkthrough. Room needs a fast reset before noon.',
		options: [
			{
				id: 'clean-self',
				path: ['hustle'],
				label: 'Speed-Clean Yourself',
				effectLabel: '-14 Energy · +4 Health · -4 Stress',
				energyDelta: -14,
				healthDelta: 4,
				stressDelta: -4,
				reaction: '“Room sparkles and Gary nodded silently. Big victory.”'
			},
			{
				id: 'hire-help',
				path: ['rest'],
				label: 'Book Same-Day Cleaner (-$45)',
				effectLabel: '-$45 · +4 Energy · -8 Stress',
				cashDelta: -45,
				energyDelta: 4,
				stressDelta: -8,
				reaction: '“Paid $45 to keep my afternoon intact.”'
			}
		]
	},
	{
		id: 'evt-overtime-offer',
		platform: 'PodBro FM',
		handle: '@UrgentClientDM',
		title: 'Emergency weekend client rush job',
		body: 'A panicked founder needs a landing page + pitch deck by Monday morning. Double rush rate.',
		options: [
			{
				id: 'accept-rush',
				path: ['hustle'],
				label: 'Take Rush Contract (+$165)',
				effectLabel: '+$165 · -26 Energy · +16 Stress · +32 XP',
				cashDelta: 165,
				energyDelta: -26,
				stressDelta: 16,
				xpDelta: 32,
				reaction: '“Cashed +$165 rush fee. Immediately booking a date with my Bed.”'
			},
			{
				id: 'decline-politely',
				path: ['rest'],
				label: 'Protect Your Weekend',
				effectLabel: '+10 Energy · -10 Stress · +4 Health',
				energyDelta: 10,
				stressDelta: -10,
				healthDelta: 4,
				reaction: '“Said ‘no’ to a rush gig. Nervous system threw confetti.”'
			}
		]
	},
	{
		id: 'evt-farmers-box',
		platform: 'RealityCheck',
		handle: '@NeighborElena',
		title: 'Neighbor shared a huge farm produce box',
		body: 'Elena’s CSA box overflowed with fresh greens, berries, and sourdough.',
		options: [
			{
				id: 'cook-feast',
				path: ['rest'],
				label: 'Cook a Real Feast (Free)',
				effectLabel: '+11 Health · +10 Energy · -8 Stress',
				healthDelta: 11,
				energyDelta: 10,
				stressDelta: -8,
				reaction: '“Real sourdough and greens for $0. Wellness ads are crying.”'
			},
			{
				id: 'trade-coffee',
				path: ['rest'],
				label: 'Thank Her with Coffee (-$12)',
				effectLabel: '-$12 · +12 Health · -14 Stress',
				cashDelta: -12,
				healthDelta: 12,
				stressDelta: -14,
				reaction: '“Actual community beats bio-hacking every single time.”'
			}
		]
	},
	{
		id: 'evt-dentist-check',
		platform: 'FruitHealth',
		handle: 'Annual Checkup Reminder',
		title: 'Routine dental & bloodwork checkup',
		body: 'Boring preventive care. Costs a little upfront, saves massive trouble later.',
		options: [
			{
				id: 'go-checkup',
				path: ['skeptic'],
				label: 'Do the Checkup (-$55)',
				effectLabel: '-$55 · +12 Health · -6 Stress',
				cashDelta: -55,
				healthDelta: 12,
				stressDelta: -6,
				reaction: '“Doctor said ‘keep sleeping and walking.’ Wildly unsexy advice.”'
			},
			{
				id: 'postpone',
				path: ['hustle'],
				label: 'Reschedule to Next Month',
				effectLabel: '-4 Health · +6 Stress',
				healthDelta: -4,
				stressDelta: 6,
				reaction: '“Kicked the checkup down the calendar. Mild looming guilt.”'
			}
		]
	}
];

export function pickDilemmaForDay(
	state: GameState,
	rngSeed: number
): { dilemma: LifeEventDilemma | null; nextSeed: number } {
	if (state.activeDilemma || state.day < 4) {
		return { dilemma: null, nextSeed: rngSeed };
	}
	const r = nextRand(rngSeed);
	// Trigger roughly every 5-6 days on natural play
	if (state.day % 5 !== 0 && r.value > 0.22) {
		return { dilemma: null, nextSeed: r.nextSeed };
	}
	const seen = new Set(state.seenDilemmaIds ?? []);
	let pool = LIFE_DILEMMAS.filter((d) => !seen.has(d.id));
	if (pool.length === 0) pool = LIFE_DILEMMAS;
	const pick = nextRand(r.nextSeed);
	const chosen = pool[Math.floor(pick.value * pool.length) % pool.length];
	return { dilemma: chosen, nextSeed: pick.nextSeed };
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

export function resolveLifeDilemma(
	prev: GameState,
	optionId: string
): { state: GameState; note: string; reaction: string } {
	const dilemma = prev.activeDilemma;
	if (!dilemma) {
		return { state: prev, note: 'No active event.', reaction: '' };
	}
	const opt = dilemma.options.find((o) => o.id === optionId) ?? dilemma.options[0];
	const nextCash = round2(prev.cash + (opt.cashDelta ?? 0));
	let cash = nextCash;
	let debt = round2(prev.debt + (opt.debtDelta ?? 0));
	if (cash < 0) {
		debt = round2(debt + Math.abs(cash));
		cash = 0;
	}

	const next: GameState = {
		...prev,
		cash,
		debt,
		vitality: round1(clamp(prev.vitality + (opt.healthDelta ?? 0), 0, 100)),
		energy: round1(clamp(prev.energy + (opt.energyDelta ?? 0), 0, 100)),
		stress: round1(clamp(prev.stress + (opt.stressDelta ?? 0), 0, 100)),
		skillXp: (prev.skillXp ?? 0) + (opt.xpDelta ?? 0),
		activeDilemma: null,
		seenDilemmaIds: [...(prev.seenDilemmaIds ?? []), dilemma.id]
	};

	return {
		state: recordPath(next, opt.path ?? []),
		note: `${dilemma.title}: ${opt.label}`,
		reaction: opt.reaction
	};
}

interface MarketNewsTemplate {
	headline: string;
	assetId: MarketAssetId;
	impactPct: number;
}

const MARKET_NEWS_POOL: MarketNewsTemplate[] = [
	{ headline: 'Fruit Corp unveils $3,499 Smart Mug — beats estimates', assetId: 'FRUIT', impactPct: 0.14 },
	{ headline: 'Fruit Corp keynote delayed by 2 weeks', assetId: 'FRUIT', impactPct: -0.09 },
	{ headline: 'LongevAI peptide trial leaks positive data', assetId: 'BIOAI', impactPct: 0.28 },
	{ headline: 'LongevAI CFO tweets cryptic emoji — shares slide', assetId: 'BIOAI', impactPct: -0.22 },
	{ headline: 'Global ETF inflows hit record high', assetId: 'BORING', impactPct: 0.05 },
	{ headline: 'BitCorn spot ETF inflows surge overnight', assetId: 'BITC', impactPct: 0.16 },
	{ headline: 'Macro rate jitters dip BitCorn', assetId: 'BITC', impactPct: -0.14 },
	{ headline: 'Solstice Chain DEX volume explodes', assetId: 'SOLZ', impactPct: 0.24 },
	{ headline: 'Solstice Chain validators pause for coffee break', assetId: 'SOLZ', impactPct: -0.19 },
	{ headline: 'PodBro pumps $CORTI live on stream!', assetId: 'CORTI', impactPct: 0.52 },
	{ headline: '$CORTI dev deletes VibeServer — panic dump!', assetId: 'CORTI', impactPct: -0.44 }
];

export function rollMarketNews(
	day: number,
	rngSeed: number
): { news: MarketNewsEvent | null; nextSeed: number } {
	const r1 = nextRand(rngSeed);
	if (r1.value > 0.34) {
		return { news: null, nextSeed: r1.nextSeed };
	}
	const r2 = nextRand(r1.nextSeed);
	const tpl = MARKET_NEWS_POOL[Math.floor(r2.value * MARKET_NEWS_POOL.length) % MARKET_NEWS_POOL.length];
	return {
		news: {
			headline: tpl.headline,
			assetId: tpl.assetId,
			impactPct: tpl.impactPct,
			day
		},
		nextSeed: r2.nextSeed
	};
}

export interface AchievementMeta {
	id: AchievementId;
	title: string;
	description: string;
}

export const ACHIEVEMENTS: AchievementMeta[] = [
	{ id: 'first_win', title: 'Story Cleared', description: 'Complete any scenario story.' },
	{ id: 'debt_free', title: 'Debt Slayer', description: 'Reach Day 10+ with $0 PayLater debt.' },
	{ id: 'diamond_hands', title: 'Market Maker', description: 'Earn +$100 total stock/crypto profit.' },
	{ id: 'zero_grifts', title: 'Grift-Proof', description: 'Reach Day 15+ spending $0 on bio-grifts.' },
	{ id: 'career_pro', title: 'Senior Hustler', description: 'Reach Career Level 3 (Senior).' },
	{ id: 'pet_lover', title: 'Good Human', description: 'Adopt Mochi the 3D pixel room cat.' },
	{ id: 'glow_up', title: 'Room Glow-Up', description: 'Own 2+ physical 3D room upgrades.' },
	{ id: 'all_stories', title: 'Bio-Master', description: 'Win 3+ different life scenarios.' }
];

export function computeUpdatedMeta(
	state: GameState,
	current: PlayerMetaProfile
): { meta: PlayerMetaProfile; newlyUnlocked: AchievementMeta[] } {
	const unlocked = new Set<AchievementId>(current.unlockedAchievements);
	const completed = new Set(current.completedScenarios);
	let totalWins = current.totalWins;

	if (state.status === 'enlightened') {
		if (!completed.has(state.avatar.budgetPreset)) {
			completed.add(state.avatar.budgetPreset);
			totalWins += 1;
		}
		unlocked.add('first_win');
	}
	if (state.day >= 10 && state.debt <= 0) {
		unlocked.add('debt_free');
	}
	const market = ensureMarketState(state);
	const portfolio = computePortfolioSummary(market);
	if (market.realizedPnl + portfolio.unrealizedPnl + market.dividendsEarned >= 100) {
		unlocked.add('diamond_hands');
	}
	if (state.day >= 15 && state.totalSpentOnGrifts <= 0) {
		unlocked.add('zero_grifts');
	}
	if (getCareerInfo(state.skillXp).level >= 3) {
		unlocked.add('career_pro');
	}
	const upgrades = state.roomUpgrades ?? [];
	if (upgrades.includes('upg-room-cat')) {
		unlocked.add('pet_lover');
	}
	if (upgrades.length >= 2) {
		unlocked.add('glow_up');
	}
	if (completed.size >= 3) {
		unlocked.add('all_stories');
	}

	const newlyUnlocked = ACHIEVEMENTS.filter(
		(a) => unlocked.has(a.id) && !current.unlockedAchievements.includes(a.id)
	);

	return {
		meta: {
			completedScenarios: Array.from(completed),
			unlockedAchievements: Array.from(unlocked),
			totalWins
		},
		newlyUnlocked
	};
}
