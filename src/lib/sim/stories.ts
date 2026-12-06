import type { BudgetPreset } from '#lib/schemas/onboarding.js';
import { computePortfolioSummary, ensureMarketState } from './markets';
import type { GameState } from './types';

export interface ScenarioPosterMeta {
	title: string;
	buffLabel: string;
	reaction: string;
	palette: { bg: string; accent: string; ink: string };
}

export interface StoryActSpec {
	num: 1 | 2 | 3;
	title: string;
	targetDay: number;
	objective: string;
}

export interface ScenarioStory {
	id: BudgetPreset;
	chapterTitle: string;
	rivalHandle: string;
	projectName: string;
	projectPassivePay: number;
	acts: [StoryActSpec, StoryActSpec, StoryActSpec];
	introStory: string;
	goalSummary: string;
	deadlineDay: number;
	goals: {
		minDay: number;
		minNetWorth?: number;
		minHealth: number;
		minEnergy?: number;
		maxStress: number;
		maxDebt: number;
	};
	winTitle: string;
	winEpilogue: string;
	loseBankruptTitle: string;
	loseBankruptEpilogue: string;
	loseBurnoutTitle: string;
	loseBurnoutEpilogue: string;
	loseDeadlineTitle: string;
	loseDeadlineEpilogue: string;
	poster: ScenarioPosterMeta;
}

export interface StoryGoalItem {
	id: string;
	label: string;
	currentText: string;
	done: boolean;
}

export const SCENARIO_STORIES: Record<BudgetPreset, ScenarioStory> = {
	'broke-intern': {
		id: 'broke-intern',
		chapterTitle: 'Floor Mattress Runway',
		rivalHandle: '@10xFounderChad',
		projectName: 'Ship AI Micro-SaaS',
		projectPassivePay: 22,
		acts: [
			{ num: 1, title: 'Act 1 · Survive First Rent', targetDay: 5, objective: 'Cover bills & push MVP past 35%.' },
			{ num: 2, title: 'Act 2 · HackerFeed Launch', targetDay: 10, objective: 'Ship your Micro-SaaS & dodge Pay-in-4 hype.' },
			{ num: 3, title: 'Act 3 · Demo Day Verdict', targetDay: 15, objective: 'Hit $850+ Net Worth, Health ≥ 72 & $0 Debt.' }
		],
		introStory:
			'You quit your junior job with $190, a floor mattress, and an AI coding rig. @10xFounderChad bet you will crawl back in a week. Ship your Micro-SaaS and build $850+ runway without frying your bio-age.',
		goalSummary: 'Day 15+ · $850+ Net Worth · Health ≥ 72 · Stress ≤ 42 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 15,
			minNetWorth: 850,
			minHealth: 72,
			maxStress: 42,
			maxDebt: 0
		},
		winTitle: 'Bootstrapped & Well-Rested',
		winEpilogue:
			'Your AI Micro-SaaS covers rent, your savings crossed $850, and @10xFounderChad quietly muted your profile. Resting heart rate dropped 14 BPM.',
		loseBankruptTitle: '404: Runway Not Found',
		loseBankruptEpilogue:
			'PayLater365 repossessed your milk-crate shelf and energy drink stash. Turns out 31.9% APR compounds faster than a landing page.',
		loseBurnoutTitle: '3 AM Stack Overflow',
		loseBurnoutEpilogue:
			'Your cortisol hit 95 while your eyes vibrated in 60 FPS. Even the laptop fan begged you to take a nap.',
		loseDeadlineTitle: 'Lease Expired',
		loseDeadlineEpilogue:
			'45 days passed and your runway never took off. Back to updating your resume on a folding plastic table.',
		poster: {
			title: '“SHIP IT” Terminal Poster',
			buffLabel: 'Passive: +15% Desk Gig Pay · Click: -5 Stress, +4 Energy',
			reaction: '“Stared at the SHIP IT poster. +15% side-gig hustle activated.”',
			palette: { bg: '#111827', accent: '#22c55e', ink: '#f8fafc' }
		}
	},
	'mid-burnout': {
		id: 'mid-burnout',
		chapterTitle: 'Breaking the Burnout Loop',
		rivalHandle: '@PinglyHustleVP',
		projectName: 'Sabbatical Exit Plan',
		projectPassivePay: 20,
		acts: [
			{ num: 1, title: 'Act 1 · Clear Initial Debt', targetDay: 6, objective: 'Wipe $45 PayLater balance & stop 3 AM scrolling.' },
			{ num: 2, title: 'Act 2 · Reclaim Evenings', targetDay: 12, objective: 'Finish your Sabbatical Plan & lock Flow State.' },
			{ num: 3, title: 'Act 3 · Quietly Thriving', targetDay: 18, objective: 'Reach Health ≥ 78, Energy ≥ 68 & Stress ≤ 35.' }
		],
		introStory:
			'Four years of @PinglyHustleVP pings, $24 delivery bowls, and late-night doomscrolling left your energy drained. Clear your debt, build your exit plan, and restore calm vitality.',
		goalSummary: 'Day 18+ · Health ≥ 78 · Energy ≥ 68 · Stress ≤ 35 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 18,
			minHealth: 78,
			minEnergy: 68,
			maxStress: 35,
			maxDebt: 0
		},
		winTitle: 'Quietly Thriving',
		winEpilogue:
			'You close your laptop at 5 PM, cook real dinners, and watch boring index funds compound while wellness ad algorithms starve for attention.',
		loseBankruptTitle: 'Subscription Avalanche',
		loseBankruptEpilogue:
			'Four easy installments stacked into forty impossible ones. Your studio now holds more empty supplement tubs than furniture.',
		loseBurnoutTitle: 'Out-of-Office Permanently',
		loseBurnoutEpilogue:
			'Cortisol maxed out and energy flatlined. Your smart ring proudly awarded you a Readiness Score of 3.',
		loseDeadlineTitle: 'Still Stuck on Pingly',
		loseDeadlineEpilogue:
			'Day 45 arrived and the burnout loop never broke. Same desk, same tabs, same lukewarm oat latte.',
		poster: {
			title: '“8 HOURS OR BUST” Sleep Poster',
			buffLabel: 'Passive: -15% Daily Stress · Click: -5 Stress, +4 Energy',
			reaction: '“Read the sleep poster. Quietly turned off Pingly notifications.”',
			palette: { bg: '#0f172a', accent: '#007aff', ink: '#e2e8f0' }
		}
	},
	'credit-curious': {
		id: 'credit-curious',
		chapterTitle: 'Leveraged Longevity',
		rivalHandle: '@VCBioAuditor',
		projectName: 'Q3 Longevity Proof',
		projectPassivePay: 28,
		acts: [
			{ num: 1, title: 'Act 1 · Stop the Bleed', targetDay: 6, objective: 'Tame 34.9% APR debt & cut scam stacks.' },
			{ num: 2, title: 'Act 2 · Publish Biomarkers', targetDay: 12, objective: 'Complete Q3 Longevity Proof & lower Bio-Age.' },
			{ num: 3, title: 'Act 3 · Audit Day', targetDay: 18, objective: 'Hit $1,300+ Net Worth, Health ≥ 80 & $0 Debt.' }
		],
		introStory:
			'You financed a designer loft at 34.9% APR and promised podcast listeners you would “reverse aging by Q3.” @VCBioAuditor is watching—hit $1,300+ net worth and real health before debt swallows your brand.',
		goalSummary: 'Day 18+ · $1,300+ Net Worth · Health ≥ 80 · Stress ≤ 38 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 18,
			minNetWorth: 1300,
			minHealth: 80,
			maxStress: 38,
			maxDebt: 0
		},
		winTitle: 'Actually Healthy (No Sponsors Needed)',
		winEpilogue:
			'Debt is zero, net worth is booming, and you admitted on-air that water, sleep, and walking beat every $290 gadget. Listeners actually respected it.',
		loseBankruptTitle: 'Series B(ankrupt)',
		loseBankruptEpilogue:
			'PayLater365 seized the podcast ring light and marble juicer. Your “longevity protocol” is now a cautionary thread.',
		loseBurnoutTitle: 'Over-Optimized to Dust',
		loseBurnoutEpilogue:
			'Fourteen daily protocols and 3 AM cortisol spikes broke the bio-founder before Q3 even closed.',
		loseDeadlineTitle: 'Q3 Came and Went',
		loseDeadlineEpilogue:
			'45 days passed with your loft still on shaky ground. The podcast pivoted to “mindful minimalism.”',
		poster: {
			title: '“COMPOUND > HYPE” Blueprint',
			buffLabel: 'Passive: +20% Investment Yield · Click: -5 Stress, +4 Energy',
			reaction: '“Checked the blueprint. Patience still outperforms hype.”',
			palette: { bg: '#18181b', accent: '#f59e0b', ink: '#fafafa' }
		}
	},
	'night-shift': {
		id: 'night-shift',
		chapterTitle: 'Surviving the Graveyard Shift',
		rivalHandle: '@3AMGrindCoach',
		projectName: 'Day-Shift Transfer Fund',
		projectPassivePay: 22,
		acts: [
			{ num: 1, title: 'Act 1 · Stabilize Sleep', targetDay: 6, objective: 'Protect Energy & stop espresso spirals.' },
			{ num: 2, title: 'Act 2 · Stack Transfer Cash', targetDay: 12, objective: 'Complete Transfer Fund milestone.' },
			{ num: 3, title: 'Act 3 · Back in Daylight', targetDay: 18, objective: 'Reach $1,050+ Net Worth, Health ≥ 75 & $0 Debt.' }
		],
		introStory:
			'Your clock is inverted, the sun feels personal, and @3AMGrindCoach wants you hooked on neon energy cans. Stabilize your circadian rhythm and stack $1,050+ to transfer to day shifts.',
		goalSummary: 'Day 18+ · $1,050+ Net Worth · Health ≥ 75 · Energy ≥ 64 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 18,
			minNetWorth: 1050,
			minHealth: 75,
			minEnergy: 64,
			maxStress: 45,
			maxDebt: 0
		},
		winTitle: 'Back in Daylight',
		winEpilogue:
			'You banked your transfer fund, fixed your sleep window, and stepped outside at 10 AM without hissing at the sun.',
		loseBankruptTitle: 'Overdraft at 4 AM',
		loseBankruptEpilogue:
			'Midnight delivery fees and PayLater interest ate every overtime shift you picked up.',
		loseBurnoutTitle: 'Circadian Collapse',
		loseBurnoutEpilogue:
			'Double espressos stopped working somewhere around Day 14. Your body issued an emergency shutdown.',
		loseDeadlineTitle: 'Trapped on Nights',
		loseDeadlineEpilogue:
			'45 days later, the blackout curtains are still stapled shut and your transfer request expired.',
		poster: {
			title: '“CIRCADIAN CHART” Star Poster',
			buffLabel: 'Passive: +3 Energy on Bed Naps · Click: -5 Stress, +4 Energy',
			reaction: '“Reviewed the circadian chart. Blackout sleep strategy locked in.”',
			palette: { bg: '#1e1b4b', accent: '#38bdf8', ink: '#e0f2fe' }
		}
	},
	'suburban-parent': {
		id: 'suburban-parent',
		chapterTitle: 'Zero Spare Minutes',
		rivalHandle: '@OrganicMomTok',
		projectName: 'Sane Household System',
		projectPassivePay: 20,
		acts: [
			{ num: 1, title: 'Act 1 · Survive the Week', targetDay: 5, objective: 'Dodge 3 AM miracle powders & clear debt.' },
			{ num: 2, title: 'Act 2 · Lock the Routine', targetDay: 10, objective: 'Finish Household System & stay under Time Load.' },
			{ num: 3, title: 'Act 3 · Calm Household', targetDay: 15, objective: 'Hit Health ≥ 72, Energy ≥ 60 & Stress ≤ 42.' }
		],
		introStory:
			'The baby monitor blinks green, you have 36 spare minutes a day, and @OrganicMomTok claims $180 powders replace sleep. Protect your sanity, clear the family tab, and survive intact.',
		goalSummary: 'Day 15+ · Health ≥ 72 · Energy ≥ 60 · Stress ≤ 42 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 15,
			minHealth: 72,
			minEnergy: 60,
			maxStress: 42,
			maxDebt: 0
		},
		winTitle: 'Sane, Fed & Unbothered',
		winEpilogue:
			'Zero snake-oil subscriptions, zero family debt, calm household—and somehow you even slept seven uninterrupted hours.',
		loseBankruptTitle: 'Panic-Buy Meltdown',
		loseBankruptEpilogue:
			'3 AM one-click “miracle energy” orders drained the household budget faster than diapers.',
		loseBurnoutTitle: 'Running on Fumes',
		loseBurnoutEpilogue:
			'Zero rest and maxed-out stress left you trying to pour coffee into the cereal bowl.',
		loseDeadlineTitle: 'Perpetually Exhausted',
		loseDeadlineEpilogue:
			'45 days flew by in a blur of lukewarm coffee and unanswered texts.',
		poster: {
			title: '“BREATHE” Botanical Print',
			buffLabel: 'Passive: -3 Extra Stress on Bed/Workout · Click: -5 Stress, +4 Energy',
			reaction: '“Took one deep breath looking at the botanical print. Surprisingly effective.”',
			palette: { bg: '#f5f5f4', accent: '#16a34a', ink: '#18181b' }
		}
	},
	'nomad-minimalist': {
		id: 'nomad-minimalist',
		chapterTitle: 'One Carry-On, Big Ambitions',
		rivalHandle: '@DubaiCryptoBro',
		projectName: 'Freedom Runway Stash',
		projectPassivePay: 24,
		acts: [
			{ num: 1, title: 'Act 1 · Beat Café Burn', targetDay: 6, objective: 'Stop $12 matcha bleed & build cash base.' },
			{ num: 2, title: 'Act 2 · Launch Async Retainer', targetDay: 12, objective: 'Complete Freedom Runway Stash milestone.' },
			{ num: 3, title: 'Act 3 · Passport Freedom', targetDay: 18, objective: 'Reach $1,200+ Net Worth, Health ≥ 76 & $0 Debt.' }
		],
		introStory:
			'Low rent and one backpack—until @DubaiCryptoBro pitches leverage and $12 iced matchas drain your freedom fund. Grow your net worth to $1,200+ while keeping your body strong.',
		goalSummary: 'Day 18+ · $1,200+ Net Worth · Health ≥ 76 · Stress ≤ 38 · $0 Debt',
		deadlineDay: 45,
		goals: {
			minDay: 18,
			minNetWorth: 1200,
			minHealth: 76,
			maxStress: 38,
			maxDebt: 0
		},
		winTitle: 'Passport & Peace of Mind',
		winEpilogue:
			'Real savings in the bank, zero debt, and a body that doesn’t need a chiropractor after every budget flight.',
		loseBankruptTitle: 'Stranded at Gate B12',
		loseBankruptEpilogue:
			'Leverage, fees, and overpriced co-working cafés zeroed out your travel card.',
		loseBurnoutTitle: 'Jet-Lag Burnout',
		loseBurnoutEpilogue:
			'Five time zones, hostel bunks, and 95 cortisol ended the nomad dream early.',
		loseDeadlineTitle: 'Visa Run Expired',
		loseDeadlineEpilogue:
			'45 days passed without hitting your freedom stash. Time to book a one-way flight home.',
		poster: {
			title: '“WORLD MAP” Pixel Print',
			buffLabel: 'Passive: -$3/day Living Cost · Click: -5 Stress, +4 Energy',
			reaction: '“Checked the map. Found a cheaper neighborhood with better street fruit.”',
			palette: { bg: '#0c4a6e', accent: '#fb923c', ink: '#f8fafc' }
		}
	}
};

export function getScenarioStory(preset: BudgetPreset): ScenarioStory {
	return SCENARIO_STORIES[preset] ?? SCENARIO_STORIES['mid-burnout'];
}

export function getCurrentStoryAct(state: GameState): StoryActSpec {
	const story = getScenarioStory(state.avatar.budgetPreset);
	if (state.day <= story.acts[0].targetDay) return story.acts[0];
	if (state.day <= story.acts[1].targetDay) return story.acts[1];
	return story.acts[2];
}

export function getTimeWindowBuff(hourOfDay: number): {
	id: 'morning' | 'focus' | 'evening' | 'latenight';
	short: string;
	hint: string;
	note: string;
} {
	if (hourOfDay >= 6 && hourOfDay < 11) {
		return {
			id: 'morning',
			short: 'Morning',
			hint: '1.5x workout',
			note: 'Morning Window: Workout gives 1.5x Health'
		};
	}
	if (hourOfDay >= 11 && hourOfDay < 18) {
		return {
			id: 'focus',
			short: 'Peak Work',
			hint: '+25% pay',
			note: 'Focus Window: Desk & Gigs pay +25% bonus'
		};
	}
	if (hourOfDay >= 18 && hourOfDay < 23) {
		return {
			id: 'evening',
			short: 'Evening',
			hint: 'sleep bonus',
			note: 'Evening Window: Sleep before 23:00 for Bio-Age bonus'
		};
	}
	return {
		id: 'latenight',
		short: 'Late Night',
		hint: 'fast drain',
		note: 'Danger Window: Predatory ads spike & energy drains faster'
	};
}

export function evaluateStoryProgress(state: GameState): {
	story: ScenarioStory;
	act: StoryActSpec;
	items: StoryGoalItem[];
	completedCount: number;
	totalCount: number;
	allGoalsMet: boolean;
	netWorth: number;
} {
	const story = getScenarioStory(state.avatar.budgetPreset);
	const act = getCurrentStoryAct(state);
	const portfolio = computePortfolioSummary(ensureMarketState(state)).totalValue;
	const netWorth = Math.round((state.cash + portfolio - state.debt) * 100) / 100;
	const g = story.goals;

	const items: StoryGoalItem[] = [
		{
			id: 'day',
			label: `Reach Day ${g.minDay}`,
			currentText: `Day ${state.day}/${g.minDay}`,
			done: state.day >= g.minDay
		},
		{
			id: 'health',
			label: `Health ≥ ${g.minHealth}`,
			currentText: `${state.vitality.toFixed(0)}/${g.minHealth}`,
			done: state.vitality >= g.minHealth
		},
		{
			id: 'stress',
			label: `Stress ≤ ${g.maxStress}`,
			currentText: `${state.stress.toFixed(0)}`,
			done: state.stress <= g.maxStress
		},
		{
			id: 'debt',
			label: `PayLater Debt = $0`,
			currentText: `$${state.debt.toFixed(0)}`,
			done: state.debt <= g.maxDebt
		}
	];

	if (g.minEnergy !== undefined) {
		items.push({
			id: 'energy',
			label: `Energy ≥ ${g.minEnergy}`,
			currentText: `${state.energy.toFixed(0)}/${g.minEnergy}`,
			done: state.energy >= g.minEnergy
		});
	}

	if (g.minNetWorth !== undefined) {
		items.push({
			id: 'networth',
			label: `Net Worth ≥ $${g.minNetWorth}`,
			currentText: `$${netWorth.toFixed(0)}/$${g.minNetWorth}`,
			done: netWorth >= g.minNetWorth
		});
	}

	const completedCount = items.filter((item) => item.done).length;
	return {
		story,
		act,
		items,
		completedCount,
		totalCount: items.length,
		allGoalsMet: completedCount === items.length,
		netWorth
	};
}
