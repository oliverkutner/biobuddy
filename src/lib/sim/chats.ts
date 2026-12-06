import { computePortfolioSummary, ensureMarketState } from './markets';
import { ensureRelationships } from './social';
import { dominantPath, getPath, recordPath } from './path';
import { getScenarioStory } from './stories';
import type {
	ChatReplyOption,
	ChatSenderId,
	ChatThread,
	EndingArchetype,
	GameState,
	NpcId
} from './types';

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
	return Math.round(val * 10) / 10;
}

function round2(val: number): number {
	return Math.round(val * 100) / 100;
}

export function createInitialChats(state: GameState): ChatThread[] {
	const story = getScenarioStory(state.avatar.budgetPreset);
	return [
		{
			id: 'rival',
			name: story.rivalHandle.replace(/^@/, ''),
			handle: story.rivalHandle,
			role: 'Scenario Rival',
			platform: 'BrainTok',
			unread: true,
			messages: [
				{
					id: 'rival_d1',
					from: 'npc',
					day: 1,
					text: `Still trying "${story.projectName}" without a $400/mo biohack stack? Give it 5 days before you crawl back.`
				}
			],
			pendingReplies: [
				{
					id: 'r_d1_clapback',
					path: ['hustle'],
					label: 'Watch me ship by Day 15.',
					effectHint: '+8% Project · +3 Stress',
					followUp: 'Bold talk. See you at the Day 5 checkpoint.',
					projectDelta: 8,
					stressDelta: 3
				},
				{
					id: 'r_d1_mute',
					path: ['rest', 'skeptic'],
					label: 'Muted. Sleep & compound.',
					effectHint: '-5 Stress · +10% BS X-Ray',
					followUp: 'Read 08:14. (They immediately posted a 9-part thread about you.)',
					stressDelta: -5,
					immunityDelta: 10
				}
			]
		},
		{
			id: 'maya',
			name: 'Maya Chen',
			handle: '@MayaAndSam2026',
			role: 'Best Friend',
			platform: 'InstaGlow',
			unread: false,
			messages: [
				{
					id: 'maya_d1',
					from: 'npc',
					day: 1,
					text: `Rooting for you on ${story.projectName}! Don't forget to actually eat real food and sleep before 23:00.`
				}
			]
		},
		{
			id: 'kyle',
			name: 'Kyle Vance',
			handle: '@DeskZenFounder',
			role: 'Crypto & Hustle Pal',
			platform: 'BrainTok',
			unread: false,
			messages: [
				{
					id: 'kyle_d1',
					from: 'npc',
					day: 1,
					text: 'Yo! If you need quick cash before bills hit, check Stocks & Crypto or ping me for side flips.'
				}
			]
		},
		{
			id: 'mom',
			name: 'Mom',
			handle: 'Boring Doctor Newsletter',
			role: 'Family Support',
			platform: 'RealityCheck',
			unread: false,
			messages: [
				{
					id: 'mom_d1',
					from: 'npc',
					day: 1,
					text: 'Did you drink water today? Call me if rent ever gets tight, honey.'
				}
			]
		}
	];
}

export function ensureChatThreads(state: GameState): ChatThread[] {
	if (Array.isArray(state.chatThreads) && state.chatThreads.length >= 4) {
		return state.chatThreads;
	}
	return createInitialChats(state);
}

export function countUnreadChats(state: GameState): number {
	const threads = ensureChatThreads(state);
	return threads.filter((t) => t.unread || (t.pendingReplies && t.pendingReplies.length > 0)).length;
}

/**
 * Triggers contextual branching iMessages on Act checkpoints (Day 5/6, Day 10/12),
 * milestone launches, or stressful cash-crunch days so the story feels reactive & alive.
 */
export function triggerDailyChats(state: GameState): GameState {
	const story = getScenarioStory(state.avatar.budgetPreset);
	const threads = ensureChatThreads(state).map((t) => ({
		...t,
		messages: [...t.messages],
		pendingReplies: t.pendingReplies ? [...t.pendingReplies] : undefined
	}));
	const cleared = new Set(state.clearedActCheckpoints ?? []);
	let cash = state.cash;
	let stress = state.stress;
	let immunity = state.bsImmunity ?? 0;

	const pushMsg = (
		id: ChatSenderId,
		msgId: string,
		text: string,
		replies?: ChatReplyOption[]
	) => {
		const thread = threads.find((t) => t.id === id);
		if (!thread || thread.messages.some((m) => m.id === msgId)) return;
		thread.messages.push({ id: msgId, from: 'npc', text, day: state.day });
		thread.unread = true;
		if (replies) thread.pendingReplies = replies;
	};

	// Day 3: Maya wellness & focus check-in
	if (state.day === 3) {
		pushMsg(
			'maya',
			'maya_d3',
			'Day 3 check-in! How is the nervous system holding up? Want a quick pep talk or focus sprint accountability?',
			[
				{
					id: 'm_d3_walk',
					path: ['rest'],
					label: 'Need a calm reset tbh.',
					effectHint: '-8 Stress · +4 Health · +10 Bond',
					followUp: 'Step away from screens for 10 mins. You are already outpacing 90% of hustle Chirper.',
					stressDelta: -8,
					healthDelta: 4,
					bondDelta: 10
				},
				{
					id: 'm_d3_sprint',
					path: ['hustle'],
					label: 'Hold me accountable to ship!',
					effectHint: '+10% Project · +8 Bond',
					followUp: 'Deal. Send me a screenshot by tonight — no excuses!',
					projectDelta: 10,
					bondDelta: 8
				}
			]
		);
	}

	// Act 1 Boss Checkpoint (Day 5 or 6 depending on scenario)
	const act1Day = story.acts[0].targetDay;
	if (state.day >= act1Day && !cleared.has(1)) {
		cleared.add(1);
		const passed = state.debt <= 0 || (state.projectProgress ?? 0) >= 35;
		if (passed) {
			cash = round2(cash + 80);
			stress = round1(clamp(stress - 8, 0, 100));
			pushMsg(
				'rival',
				'rival_act1_pass',
				`Wait… you survived Act 1 with $${state.debt.toFixed(0)} debt and ${state.projectProgress ?? 0}% on ${story.projectName}? Annoyingly impressive. (+$80 Milestone Bonus!)`,
				[
					{
						id: 'r_a1_humble',
						path: ['skeptic'],
						label: 'Consistency > hype.',
						effectHint: '+12% BS X-Ray · -4 Stress',
						followUp: 'Whatever. Act 2 launch crunch will humble you.',
						immunityDelta: 12,
						stressDelta: -4
					},
					{
						id: 'r_a1_push',
						path: ['hustle'],
						label: 'Just getting warmed up.',
						effectHint: '+10% Project · +2 Stress',
						followUp: 'Alright, see you at Act 2.',
						projectDelta: 10,
						stressDelta: 2
					}
				]
			);
		} else {
			pushMsg(
				'rival',
				'rival_act1_fail',
				`Act 1 check: $${state.debt.toFixed(0)} debt and only ${state.projectProgress ?? 0}% done? Told you so.`,
				[
					{
						id: 'r_a1_recover',
						path: ['hustle'],
						label: 'Locking in today. Watch.',
						effectHint: '+12% Project · +4 Energy',
						followUp: 'Prove it by Act 2.',
						projectDelta: 12,
						energyDelta: 4
					},
					{
						id: 'r_a1_ignore',
						path: ['rest'],
						label: 'Block notifications & breathe.',
						effectHint: '-7 Stress · +10% BS X-Ray',
						followUp: 'Silence is loud.',
						stressDelta: -7,
						immunityDelta: 10
					}
				]
			);
		}
	}

	// Day 7: Kyle Crypto/Hustle Temptation DM
	if (state.day === 7) {
		pushMsg(
			'kyle',
			'kyle_d7',
			'Bro my cousin’s VibeServer found an AI longevity token before listings. Want in for $40 or nah?',
			[
				{
					id: 'k_d7_pass',
					path: ['cash', 'skeptic'],
					label: 'Hard pass. Keeping my cash.',
					effectHint: '+15% BS X-Ray · -4 Stress · +6 Bond',
					followUp: 'Respect. Honestly it already dropped 40% while I was typing this.',
					immunityDelta: 15,
					stressDelta: -4,
					bondDelta: 6
				},
				{
					id: 'k_d7_flip',
					path: ['hustle'],
					label: 'Skip crypto — let’s flip gear instead.',
					effectHint: '+$45 Cash · -6 Energy · +10 Bond',
					followUp: 'Smart pivot! Sold two vintage keyboards and split +$45 profit.',
					cashDelta: 45,
					energyDelta: -6,
					bondDelta: 10
				}
			]
		);
	}

	// Act 2 Boss Checkpoint (Day 10 or 12)
	const act2Day = story.acts[1].targetDay;
	if (state.day >= act2Day && !cleared.has(2)) {
		cleared.add(2);
		const passed = (state.projectProgress ?? 0) >= 75 || (state.bioAge ?? 30) <= 29.5;
		if (passed) {
			cash = round2(cash + 120);
			immunity = clamp(immunity + 15, 0, 100);
			pushMsg(
				'rival',
				'rival_act2_pass',
				`Okay fine — ${story.projectName} at ${state.projectProgress ?? 0}% AND Bio-Age ${(state.bioAge ?? 30).toFixed(1)}y? People are actually sharing your progress. (+$120 Act 2 Bonus!)`,
				[
					{
						id: 'r_a2_finish',
						path: ['hustle'],
						label: 'Final stretch to Act 3.',
						effectHint: '+12% Project · -5 Stress',
						followUp: 'See you on Demo Day.',
						projectDelta: 12,
						stressDelta: -5
					}
				]
			);
		} else {
			pushMsg(
				'mom',
				'mom_act2_care',
				'You seem stretched thin this week! Take a real meal and breathe — I sent over a little care package.',
				[
					{
						id: 'mom_a2_thanks',
						label: 'Thanks Mom, needed this!',
						effectHint: '+$50 · +8 Health · -10 Stress · +12 Bond',
						followUp: 'Always! Now drink a glass of water.',
						cashDelta: 50,
						healthDelta: 8,
						stressDelta: -10,
						bondDelta: 12
					}
				]
			);
		}
	}

	// Project Shipped Celebration Message!
	if (state.projectShipped) {
		pushMsg(
			'maya',
			'maya_shipped',
			`OMG YOU ACTUALLY SHIPPED ${story.projectName.toUpperCase()}!! +$${story.projectPassivePay}/day passive cash is huge!`,
			[
				{
					id: 'm_ship_toast',
					path: ['rest'],
					label: 'Couldn’t have done it without sleep!',
					effectHint: '-10 Stress · +6 Health · +12 Bond',
					followUp: 'Sleep remains undefeated. Proud of you!',
					stressDelta: -10,
					healthDelta: 6,
					bondDelta: 12
				}
			]
		);
	}

	return {
		...state,
		cash,
		stress,
		bsImmunity: immunity,
		chatThreads: threads,
		clearedActCheckpoints: [...cleared]
	};
}

export function replyToChat(
	prev: GameState,
	threadId: ChatSenderId,
	replyId: string
): { state: GameState; note: string; reaction: string; blocked?: boolean } {
	const threads = ensureChatThreads(prev).map((t) => ({
		...t,
		messages: [...t.messages],
		pendingReplies: t.pendingReplies ? [...t.pendingReplies] : undefined
	}));
	const thread = threads.find((t) => t.id === threadId);
	if (!thread || !thread.pendingReplies) {
		return { state: prev, note: 'No pending reply.', reaction: '“Already replied.”', blocked: true };
	}
	const opt = thread.pendingReplies.find((r) => r.id === replyId);
	if (!opt) {
		return { state: prev, note: 'Reply option missing.', reaction: '“Message expired.”', blocked: true };
	}

	thread.messages.push({
		id: `p_${replyId}_${prev.day}`,
		from: 'player',
		text: opt.label,
		day: prev.day
	});
	thread.messages.push({
		id: `n_${replyId}_${prev.day}`,
		from: 'npc',
		text: opt.followUp,
		day: prev.day
	});
	thread.pendingReplies = undefined;
	thread.unread = false;

	const nextProj = Math.min(100, (prev.projectProgress ?? 0) + (opt.projectDelta ?? 0));
	const rels = ensureRelationships(prev);
	const updatedRels = { ...rels };
	if (opt.bondDelta && (threadId === 'maya' || threadId === 'kyle' || threadId === 'mom')) {
		const npcKey: NpcId = threadId;
		updatedRels[npcKey] = {
			...rels[npcKey],
			bond: clamp(rels[npcKey].bond + opt.bondDelta, 0, 100)
		};
	}

	const next: GameState = {
		...prev,
		cash: round2(Math.max(0, prev.cash + (opt.cashDelta ?? 0))),
		vitality: round1(clamp(prev.vitality + (opt.healthDelta ?? 0), 0, 100)),
		energy: round1(clamp(prev.energy + (opt.energyDelta ?? 0), 0, 100)),
		stress: round1(clamp(prev.stress + (opt.stressDelta ?? 0), 0, 100)),
		projectProgress: nextProj,
		projectShipped: Boolean(prev.projectShipped || nextProj >= 100),
		bsImmunity: clamp((prev.bsImmunity ?? 0) + (opt.immunityDelta ?? 0), 0, 100),
		relationships: updatedRels,
		chatThreads: threads
	};

	return {
		state: recordPath(next, opt.path ?? []),
		note: `Replied to ${thread.name}: ${opt.effectHint}`,
		reaction: `“${thread.name}: ${opt.followUp}”`
	};
}

export function markChatThreadRead(prev: GameState, threadId: ChatSenderId): GameState {
	const threads = ensureChatThreads(prev).map((t) =>
		t.id === threadId ? { ...t, unread: false } : t
	);
	return { ...prev, chatThreads: threads };
}

export function computeEndingArchetype(state: GameState): EndingArchetype {
	const market = ensureMarketState(state);
	const port = computePortfolioSummary(market);
	const totalMarketPnl = market.realizedPnl + port.unrealizedPnl + market.dividendsEarned;
	const netWorth = state.cash + port.totalValue - state.debt;
	const bioAge = state.bioAge ?? 30.0;

	if (bioAge <= 28.5 && state.totalSpentOnGrifts <= 0) {
		return {
			id: 'immortal-monk',
			title: 'IMMORTAL MONK',
			tagline: 'Reversed Bio-Age with $0 spent on bio-grifts. Longevity influencers are speechless.'
		};
	}
	if (state.projectShipped && netWorth >= 1200) {
		return {
			id: 'bootstrapped-legend',
			title: 'BOOTSTRAPPED LEGEND',
			tagline: 'Shipped your Main Project, stacked real runway, and humbled your rival.'
		};
	}
	if (totalMarketPnl >= 150) {
		return {
			id: 'degen-survivor',
			title: 'MARKET ALCHEMIST',
			tagline: 'Cleared +$150+ in Stocks & Crypto gains without blowing up your cortisol.'
		};
	}
	const lean = dominantPath(getPath(state));
	if (lean.money === 'leverage' && state.debt > 0) {
		return {
			id: 'installment-royalty',
			title: 'INSTALLMENT ROYALTY',
			tagline: 'Won the game in four easy payments. The pastel loan app sends a fruit basket (financed).'
		};
	}
	if (lean.belief === 'hype') {
		return {
			id: 'algorithm-favorite',
			title: "THE ALGORITHM'S FAVORITE",
			tagline: 'Every ad found you, and you found every ad. Somehow it worked out.'
		};
	}
	if (lean.work === 'hustle' && state.stress > 60) {
		return {
			id: 'grindset-casualty',
			title: 'GRINDSET CASUALTY',
			tagline: 'You won. Your nervous system is filing for a separate ending.'
		};
	}
	return {
		id: 'quietly-thriving',
		title: 'QUIETLY THRIVING',
		tagline: 'Debt-free, rested, and immune to algorithmic hype.'
	};
}
