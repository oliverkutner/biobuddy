import type {
	AvatarBuilderOutput,
	BodyType,
	BudgetPreset,
	StarterItemId
} from '#lib/schemas/onboarding.js';

export type CardCategory = 'fundamental' | 'plausible' | 'grift' | 'finance';

export type PlatformSource =
	| 'BrainTok'
	| 'InstaGlow'
	| 'PodBro FM'
	| 'PayLater365'
	| 'FruitHealth'
	| 'RealityCheck';

export type VisualGearTag =
	| 'amber_glasses'
	| 'smart_ring'
	| 'mouth_tape'
	| 'supplement_clutter'
	| 'jaw_trainer'
	| 'cgm_patch'
	| 'ice_tub'
	| 'red_light'
	| 'water_bottle'
	| 'walking_shoes'
	| 'sleep_notebook';

export type HabitDomain = 'sleep' | 'movement' | 'nutrition' | 'cosmetic' | 'gadgets' | 'finance';

export interface NotificationCard {
	id: string;
	platform: PlatformSource;
	handle: string;
	timestampLabel: string;
	title: string;
	body: string;
	satireHook: string;
	category: CardCategory;
	domain: HabitDomain;
	upfrontCost: number;
	dailyCost: number;
	dailyTimeMinutes: number;
	/** Daily baseline effect once adopted (can ramp up or decay by category) */
	vitalityPerDay: number;
	energyPerDay: number;
	stressPerDay: number;
	/** Immediate shock/placebo on adoption */
	acuteVitality?: number;
	acuteEnergy?: number;
	acuteStress?: number;
	/** Savings on daily living cost (e.g. cooking at home) */
	dailyLivingSavings?: number;
	/** Allows PayLater365 4-installment financing */
	payLaterEligible: boolean;
	/** Visual gear rendered onto the 2D SVG avatar */
	visualTag?: VisualGearTag;
	/** Relative feed weights per body composition */
	bodyWeights: Record<BodyType, number>;
	/** Advertiser targeting: matching players see this ad far more, with the reason disclosed */
	audience?: {
		sex?: 'female' | 'male';
		maxHeightCm?: number;
		minBodyFat?: number;
		/** Shown on the card as "Why you see this" */
		reason: string;
	};
	/** Set by the feed when the audience rule matched this player */
	targetedReason?: string;
	/** Optional trigger bias when cash is low or stress is high */
	lowCashBoost?: number;
	highStressBoost?: number;
	/** Label on the Adopt & Dismiss buttons */
	adoptLabel: string;
	dismissLabel: string;
	/** Escalation card: only offered while this habit id is active (grifts upsell their own victims) */
	requiresHabit?: string;
	/** Category the card pretends to be in its corner tag (BS X-Ray at 40%+ still exposes grifts) */
	looksLike?: CardCategory;
}

export interface ActiveHabit {
	id: string;
	title: string;
	platform: PlatformSource;
	category: CardCategory;
	domain: HabitDomain;
	dayAdopted: number;
	dailyCost: number;
	dailyLivingSavings: number;
	dailyTimeMinutes: number;
	vitalityPerDay: number;
	energyPerDay: number;
	stressPerDay: number;
	visualTag?: VisualGearTag;
	isStarter?: boolean;
	financedWithPayLater?: boolean;
}

export interface DismissedRecord {
	id: string;
	untilDay: number;
}

export type RunStatus = 'active' | 'bankrupt' | 'burnout' | 'deadline' | 'enlightened';

export type WeatherKind = 'sunny' | 'rainy' | 'cloudy' | 'golden';

export type NpcId = 'maya' | 'kyle' | 'mom';

export interface NpcRelationState {
	bond: number;
	lastContactDay: number;
	lastPerkDay: number;
}

export type NpcRelationships = Record<NpcId, NpcRelationState>;

export interface SaveSlotSummary {
	slot: 1 | 2 | 3;
	empty: boolean;
	displayName?: string;
	scenarioTitle?: string;
	day?: number;
	cash?: number;
	status?: RunStatus;
	updatedAt?: number;
}

export type RoomObjectId =
	| 'bed'
	| 'kitchen'
	| 'workout'
	| 'desk'
	| 'shelf'
	| 'poster'
	| 'pet'
	| 'mirror';

export type PhoneAppTab =
	| 'home'
	| 'messages'
	| 'work'
	| 'shop'
	| 'invest'
	| 'health'
	| 'goals'
	| 'trophies'
	| 'friends'
	| 'log'
	| 'saves';

export type WorkGigId = 'micro-task' | 'client-sprint' | 'delivery-shift' | 'sell-clutter';

/** Satirical choice axes: Hustle vs Rest, Hype vs Skeptic, Leverage vs Cash */
export type PathTag = 'hustle' | 'rest' | 'hype' | 'skeptic' | 'leverage' | 'cash';
export type ChoicePath = Record<PathTag, number>;

export interface DilemmaOption {
	id: string;
	label: string;
	effectLabel: string;
	cashDelta?: number;
	debtDelta?: number;
	healthDelta?: number;
	energyDelta?: number;
	stressDelta?: number;
	xpDelta?: number;
	reaction: string;
	/** Which way this choice pushes your path */
	path?: PathTag[];
}

export interface LifeEventDilemma {
	id: string;
	platform: PlatformSource;
	handle: string;
	title: string;
	body: string;
	options: DilemmaOption[];
}

export interface MarketNewsEvent {
	headline: string;
	assetId: MarketAssetId;
	impactPct: number;
	day: number;
}

export type AchievementId =
	| 'first_win'
	| 'debt_free'
	| 'diamond_hands'
	| 'zero_grifts'
	| 'career_pro'
	| 'pet_lover'
	| 'glow_up'
	| 'all_stories';

export interface PlayerMetaProfile {
	completedScenarios: BudgetPreset[];
	unlockedAchievements: AchievementId[];
	totalWins: number;
}

export type MarketAssetId = 'BORING' | 'FRUIT' | 'BIOAI' | 'BITC' | 'SOLZ' | 'CORTI';

export type MarketAssetKind = 'stock' | 'crypto';

export interface MarketHolding {
	shares: number;
	costBasis: number;
}

export interface MarketState {
	prices: Record<MarketAssetId, number>;
	prevPrices: Record<MarketAssetId, number>;
	history: Record<MarketAssetId, number[]>;
	holdings: Partial<Record<MarketAssetId, MarketHolding>>;
	realizedPnl: number;
	dividendsEarned: number;
}

export interface RoomObjectMeta {
	id: RoomObjectId;
	name: string;
	actionLabel: string;
	effectSummary: string;
	maxUsesPerDay: number;
}

export interface GameState {
	runId: string;
	playerId: string;
	handle: string;
	mode: 'fruitid' | 'guest';
	displayName: string;
	avatar: AvatarBuilderOutput;
	day: number;
	vitality: number;
	energy: number;
	stress: number;
	cash: number;
	debt: number;
	debtApr: number;
	dailyIncome: number;
	dailyLivingCost: number;
	routineMinutes: number;
	frictionTolerance: number;
	maxSlots: number;
	activeHabits: ActiveHabit[];
	dismissedIds: DismissedRecord[];
	rngSeed: number;
	totalSpentOnGrifts: number;
	totalInterestPaid: number;
	totalFundamentalsAdopted: number;
	hourOfDay?: number;
	roomUsesToday?: Partial<Record<RoomObjectId, number>>;
	gigsDoneToday?: number;
	skillXp?: number;
	roomUpgrades?: string[];
	/** Free cosmetic decor picked in the Decorate dialog */
	roomStyle?: RoomStyle;
	market?: MarketState;
	activeDilemma?: LifeEventDilemma | null;
	seenDilemmaIds?: string[];
	lastMarketNews?: MarketNewsEvent | null;
	weather?: WeatherKind;
	relationships?: NpcRelationships;
	bioAge?: number;
	flowStreak?: number;
	bsImmunity?: number;
	projectProgress?: number;
	projectShipped?: boolean;
	lastDailyRecap?: DailyRecap | null;
	chatThreads?: ChatThread[];
	clearedActCheckpoints?: number[];
	hardcoreMode?: boolean;
	/** Player ticked 'BrainTok Diagnostics' at signup: the ad algorithm pushes grifts harder */
	nudgesConsent?: boolean;
	/** Sold your sleep data: small daily dividend, grifts hunt you harder when tired */
	bioBackupConsent?: boolean;
	/** Counts of each choice-path tag, quoted back in the finale */
	path?: ChoicePath;
	/** Set for Daily Protocol runs: ISO date whose shared seed every player gets */
	dailySeed?: string;
	storyIntroSeen?: boolean;
	status: RunStatus;
}

export type ChatSenderId = 'rival' | 'maya' | 'kyle' | 'mom';

export interface ChatReplyOption {
	id: string;
	label: string;
	effectHint: string;
	followUp: string;
	cashDelta?: number;
	healthDelta?: number;
	energyDelta?: number;
	stressDelta?: number;
	projectDelta?: number;
	immunityDelta?: number;
	bondDelta?: number;
	path?: PathTag[];
}

export interface ChatBubble {
	id: string;
	from: 'npc' | 'player';
	text: string;
	day: number;
}

export interface ChatThread {
	id: ChatSenderId;
	name: string;
	handle: string;
	role: string;
	platform: PlatformSource;
	unread: boolean;
	messages: ChatBubble[];
	pendingReplies?: ChatReplyOption[];
}

export interface EndingArchetype {
	id:
		| 'immortal-monk'
		| 'bootstrapped-legend'
		| 'degen-survivor'
		| 'installment-royalty'
		| 'algorithm-favorite'
		| 'grindset-casualty'
		| 'quietly-thriving';
	title: string;
	tagline: string;
}

export interface DailyRecap {
	dayEnded: number;
	nextDay: number;
	cashDelta: number;
	bioAgeBefore: number;
	bioAgeAfter: number;
	flowStreak: number;
	flowActive: boolean;
	weatherTomorrow: WeatherKind;
	tomorrowTeaser: string;
	actNumber: 1 | 2 | 3;
	actTitle: string;
	projectProgress: number;
	projectShipped: boolean;
	/** Delayed consequences surfacing today (grift hype wearing off, fundamentals compounding) */
	reveals?: string[];
}

export interface TelemetryPoint {
	day: number;
	vitality: number;
	energy: number;
	stress: number;
	cash: number;
	debt: number;
	netWorth: number;
	routineMinutes: number;
	eventNote: string;
}

export type AuditVerdict =
	| 'SUSTAINABLE'
	| 'ZEN MONK'
	| 'OVER-OPTIMIZED'
	| 'GRIFTED'
	| 'DEBT SPIRAL';

export interface ExecutiveAudit {
	id?: string;
	dayStart: number;
	dayEnd: number;
	daysElapsed: number;
	headline: string;
	verdict: AuditVerdict;
	deltas: {
		vitality: number;
		energy: number;
		stress: number;
		cash: number;
		debt: number;
		netWorth: number;
	};
	interestAccrued: number;
	feesCharged: number;
	griftSpendDelta: number;
	findings: string[];
	lawyerFootnote: string;
}

export interface AuditLogEntry {
	id: string;
	dayStart: number;
	dayEnd: number;
	kind: 'decision' | 'fast_forward' | 'debt_payment' | 'habit_drop';
	title: string;
	summary: ExecutiveAudit | { message: string; category?: string; cost?: number };
	createdAt: number;
}

export interface StarterItemMeta {
	id: StarterItemId;
	name: string;
	tagline: string;
	dailyMinutes: number;
	effectNote: string;
	visualTag: VisualGearTag;
}

export interface BudgetPresetMeta {
	id: BudgetPreset;
	title: string;
	subtitle: string;
	startingCash: number;
	startingDebt: number;
	dailyIncome: number;
	dailyLivingCost: number;
	maxSlots: number;
	frictionTolerance: number;
	debtApr: number;
}

export interface SkillChallengeSpec {
	mode: 'work' | 'flow';
	title: string;
	bonusLabel: string;
}

/** Options chosen on the final character step */
export interface RunOptions {
	hardcoreMode: boolean;
	consentAlgorithmicNudges: boolean;
	consentBiologicalBackup: boolean;
}

export type WallPaint = 'scenario' | 'cream' | 'sage' | 'terracotta' | 'blush' | 'navy' | 'charcoal';
export type FloorStyle = 'scenario' | 'oak' | 'concrete' | 'carpet' | 'tile' | 'terrazzo';
export type LightMood = 'natural' | 'warm' | 'cool' | 'neon';
export interface RoomStyle {
	wall: WallPaint;
	floor: FloorStyle;
	light: LightMood;
}
