import * as v from 'valibot';
import {
	CompleteOnboardingSchema,
	type AccountPayloadSchema,
	type AvatarBuilderOutput,
	type Expression,
	type HairColor,
	type HairStyle,
	type Outfit,
	type Pants,
	type Shoes
} from '#lib/schemas/onboarding.js';
import { applyHoursSpent, performWorkGig } from '#lib/sim/bills.js';
import { BUDGET_PRESETS, NOTIFICATION_MAP } from '#lib/sim/deck.js';
import { getRoomStyle, type RoomStyle } from '#lib/room/decor.js';
import { decisionPathTags, recordPath, type PathTag } from '#lib/sim/path.js';
import {
	applyDecision,
	createInitialGameState,
	dropHabit,
	fastForward,
	getFeedNotifications,
	payDownDebt,
	purchaseShopItem,
	useRoomObject
} from '#lib/sim/engine.js';
import { computeUpdatedMeta, resolveLifeDilemma, type AchievementMeta } from '#lib/sim/events.js';
import {
	buyMarketAsset,
	ensureMarketState,
	MARKET_ASSET_MAP,
	sellAllMarketAssets,
	sellMarketAsset
} from '#lib/sim/markets.js';
import { ensureChatThreads, markChatThreadRead, replyToChat } from '#lib/sim/chats.js';
import { ensureRelationships, interactWithNpc } from '#lib/sim/social.js';
import type {
	AuditLogEntry,
	ChatSenderId,
	ExecutiveAudit,
	GameState,
	MarketAssetId,
	NotificationCard,
	NpcId,
	PlayerMetaProfile,
	RoomObjectId,
	SaveSlotSummary,
	TelemetryPoint,
	WorkGigId
} from '#lib/sim/types.js';

export interface StoredRunData {
	state: GameState;
	snapshots: TelemetryPoint[];
	audits: AuditLogEntry[];
	feed: NotificationCard[];
	updatedAt?: number;
}

const LEGACY_RUN_KEY = 'biobuddy-local-run-v1';
const ACTIVE_SLOT_KEY = 'biobuddy-active-slot-v1';

function slotKey(slot: 1 | 2 | 3): string {
	return `biobuddy-local-slot-${slot}`;
}

export function getActiveSlot(): 1 | 2 | 3 {
	if (typeof window === 'undefined') return 1;
	try {
		const raw = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
		if (raw === 2 || raw === 3) return raw;
	} catch {
		// Ignore
	}
	return 1;
}

export function setActiveSlot(slot: 1 | 2 | 3): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
	} catch {
		// Ignore
	}
}

export function loadLocalSlot(slot: 1 | 2 | 3): StoredRunData | null {
	if (typeof window === 'undefined') return null;
	try {
		let raw = localStorage.getItem(slotKey(slot));
		// Seamless one-time migration from single-slot key to Slot 1
		if (!raw && slot === 1) {
			const legacy = localStorage.getItem(LEGACY_RUN_KEY);
			if (legacy) {
				raw = legacy;
				localStorage.setItem(slotKey(1), legacy);
				localStorage.removeItem(LEGACY_RUN_KEY);
			}
		}
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<StoredRunData>;
		if (!parsed || !parsed.state || !Array.isArray(parsed.snapshots)) return null;
		const hydratedState: GameState = {
			...parsed.state,
			market: ensureMarketState(parsed.state),
			relationships: ensureRelationships(parsed.state),
			weather: parsed.state.weather ?? 'sunny',
			bioAge: parsed.state.bioAge ?? 30.0,
			flowStreak: parsed.state.flowStreak ?? 0,
			bsImmunity: parsed.state.bsImmunity ?? 0,
			projectProgress: parsed.state.projectProgress ?? 0,
			projectShipped: parsed.state.projectShipped ?? false,
			chatThreads: ensureChatThreads(parsed.state),
			clearedActCheckpoints: parsed.state.clearedActCheckpoints ?? [],
			hardcoreMode: Boolean(parsed.state.hardcoreMode)
		};
		return {
			state: hydratedState,
			snapshots: parsed.snapshots,
			audits: Array.isArray(parsed.audits) ? parsed.audits : [],
			feed:
				Array.isArray(parsed.feed) && parsed.feed.length > 0
					? parsed.feed
					: getFeedNotifications(hydratedState, 4),
			updatedAt: parsed.updatedAt ?? Date.now()
		};
	} catch {
		return null;
	}
}

export function loadLocalRun(): StoredRunData | null {
	return loadLocalSlot(getActiveSlot());
}

export function saveLocalRun(data: StoredRunData, slot = getActiveSlot()): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(slotKey(slot), JSON.stringify({ ...data, updatedAt: Date.now() }));
	} catch {
		// Ignore quota errors in private browsing
	}
}

export function clearLocalRun(slot = getActiveSlot()): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.removeItem(slotKey(slot));
	} catch {
		// Ignore
	}
}

export function listSaveSlots(): SaveSlotSummary[] {
	return ([1, 2, 3] as const).map((slot) => {
		const data = loadLocalSlot(slot);
		if (!data) return { slot, empty: true };
		return {
			slot,
			empty: false,
			displayName: data.state.displayName,
			scenarioTitle: BUDGET_PRESETS[data.state.avatar.budgetPreset]?.title ?? 'Biobuddy',
			day: data.state.day,
			cash: data.state.cash,
			status: data.state.status,
			updatedAt: data.updatedAt
		};
	});
}

export function createLocalRun(
	account: v.InferOutput<typeof AccountPayloadSchema>,
	avatar: AvatarBuilderOutput,
	hardcoreMode = false,
	dailySeed?: string
): { ok: true; data: StoredRunData } | { ok: false; error: string } {
	const parsed = v.safeParse(CompleteOnboardingSchema, { account, avatar });
	if (!parsed.success) {
		return {
			ok: false,
			error: parsed.issues[0]?.message ?? 'Invalid avatar setup.'
		};
	}

	const runId =
		typeof crypto !== 'undefined' && 'randomUUID' in crypto
			? `local_${crypto.randomUUID()}`
			: `local_${Date.now()}`;
	const playerId =
		typeof crypto !== 'undefined' && 'randomUUID' in crypto
			? `player_${crypto.randomUUID()}`
			: `player_${Date.now()}`;

	const { state, initialSnapshot } = createInitialGameState({ runId, playerId }, parsed.output, {
		dailySeed
	});
	state.hardcoreMode = hardcoreMode;
	const feed = getFeedNotifications(state, 4);

	const data: StoredRunData = {
		state,
		snapshots: [initialSnapshot],
		audits: [],
		feed
	};
	saveLocalRun(data);
	return { ok: true, data };
}

/** Tag a successful action's resulting state with choice-path tags (blocked actions stay untagged) */
function withPath<T extends { state: GameState; blocked?: boolean }>(
	result: T,
	tags: readonly PathTag[]
): T {
	if (result.blocked || tags.length === 0) return result;
	return { ...result, state: recordPath(result.state, tags) };
}

export function applyLocalDecision(
	current: StoredRunData,
	cardId: string,
	action: 'adopt' | 'adopt_paylater' | 'dismiss'
): StoredRunData & { note: string } {
	const card = NOTIFICATION_MAP.get(cardId);
	const result = withPath(
		applyDecision(current.state, cardId, action),
		card ? decisionPathTags(card, action) : []
	);
	const snapshots = result.snapshot
		? [...current.snapshots, result.snapshot].slice(-80)
		: current.snapshots;
	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_dec`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const feed = getFeedNotifications(result.state, 4);
	const next: StoredRunData = {
		state: result.state,
		snapshots,
		audits,
		feed
	};
	saveLocalRun(next);
	return { ...next, note: result.note };
}

export function applyLocalFastForward(
	current: StoredRunData,
	days: 1 | 7 | 30 | 180
): { data: StoredRunData; audit: ExecutiveAudit } {
	const result = fastForward(current.state, days);
	const snapshots = [...current.snapshots, ...result.milestones].slice(-80);
	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_${result.state.day}`,
		dayStart: result.audit.dayStart,
		dayEnd: result.audit.dayEnd,
		kind: 'fast_forward',
		title: result.audit.headline,
		summary: result.audit,
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const feed = getFeedNotifications(result.state, 4);
	const next: StoredRunData = {
		state: result.state,
		snapshots,
		audits,
		feed
	};
	saveLocalRun(next);
	return { data: next, audit: result.audit };
}

export function applyLocalDropHabit(current: StoredRunData, habitId: string): StoredRunData {
	const result = dropHabit(current.state, habitId);
	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_drop`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'habit_drop',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const feed = getFeedNotifications(result.state, 4);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed
	};
	saveLocalRun(next);
	return next;
}

export function applyLocalPayDebt(current: StoredRunData, amount: number): StoredRunData {
	const result = withPath(payDownDebt(current.state, amount), ['cash']);
	const snapshots = [...current.snapshots, result.snapshot].slice(-80);
	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_pay`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'debt_payment',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const feed = getFeedNotifications(result.state, 4);
	const next: StoredRunData = {
		state: result.state,
		snapshots,
		audits,
		feed
	};
	saveLocalRun(next);
	return next;
}

export function applyLocalRoomObject(
	current: StoredRunData,
	objectId: RoomObjectId,
	perfectBonus = false
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const raw = useRoomObject(current.state, objectId, perfectBonus);
	const result = raw.blocked ? raw : { ...raw, state: applyHoursSpent(current.state, raw.state) };
	if (result.blocked) {
		return {
			data: current,
			reaction: result.reaction,
			note: result.note,
			blocked: true
		};
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_room_${objectId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function applyLocalShopPurchase(
	current: StoredRunData,
	itemId: string,
	usePayLater = false
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const result = withPath(
		purchaseShopItem(current.state, itemId, usePayLater),
		usePayLater ? ['leverage'] : []
	);
	if (result.blocked) {
		return {
			data: current,
			reaction: result.reaction,
			note: result.note,
			blocked: true
		};
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_shop_${itemId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function applyLocalMarketBuy(
	current: StoredRunData,
	assetId: MarketAssetId,
	usdAmount: number
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const result = withPath(
		buyMarketAsset(current.state, assetId, usdAmount),
		MARKET_ASSET_MAP.get(assetId)?.kind === 'crypto' ? ['hype'] : []
	);
	if (result.blocked) {
		return { data: current, reaction: result.reaction, note: result.note, blocked: true };
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_buy_${assetId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function applyLocalMarketSell(
	current: StoredRunData,
	assetId: MarketAssetId,
	fraction: number
): { data: StoredRunData; reaction: string; note: string; realizedPnl: number; blocked?: boolean } {
	const result = sellMarketAsset(current.state, assetId, fraction);
	if (result.blocked) {
		return {
			data: current,
			reaction: result.reaction,
			note: result.note,
			realizedPnl: 0,
			blocked: true
		};
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_sell_${assetId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return {
		data: next,
		reaction: result.reaction,
		note: result.note,
		realizedPnl: result.realizedPnl
	};
}

export function applyLocalMarketSellAll(current: StoredRunData): {
	data: StoredRunData;
	reaction: string;
	note: string;
	realizedPnl: number;
	blocked?: boolean;
} {
	const result = sellAllMarketAssets(current.state);
	if (result.blocked) {
		return {
			data: current,
			reaction: result.reaction,
			note: result.note,
			realizedPnl: 0,
			blocked: true
		};
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_sell_all`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return {
		data: next,
		reaction: result.reaction,
		note: result.note,
		realizedPnl: result.realizedPnl
	};
}

export function markLocalStoryIntroSeen(current: StoredRunData): StoredRunData {
	const next: StoredRunData = {
		...current,
		state: {
			...current.state,
			storyIntroSeen: true
		}
	};
	saveLocalRun(next);
	return next;
}

export function applyLocalWorkGig(
	current: StoredRunData,
	gigId: WorkGigId,
	perfectBonus = false
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const raw = withPath(performWorkGig(current.state, gigId, perfectBonus), ['hustle']);
	const result = raw.blocked ? raw : { ...raw, state: applyHoursSpent(current.state, raw.state) };
	if (result.blocked) {
		return { data: current, reaction: result.reaction, note: result.note, blocked: true };
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_gig_${gigId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function applyLocalDilemmaChoice(
	current: StoredRunData,
	optionId: string
): { data: StoredRunData; reaction: string; note: string } {
	const result = resolveLifeDilemma(current.state, optionId);
	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_evt`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function updateLocalAvatarStyle(
	current: StoredRunData,
	patch: Partial<{
		hairStyle: HairStyle;
		hairColor: HairColor;
		outfit: Outfit;
		pants: Pants;
		shoes: Shoes;
		expression: Expression;
	}>
): StoredRunData {
	const next: StoredRunData = {
		...current,
		state: {
			...current.state,
			avatar: {
				...current.state.avatar,
				...patch
			}
		}
	};
	saveLocalRun(next);
	return next;
}

/** Free cosmetic room decor (paint, floor, lighting) */
export function updateLocalRoomStyle(current: StoredRunData, patch: Partial<RoomStyle>): StoredRunData {
	const next: StoredRunData = {
		...current,
		state: { ...current.state, roomStyle: { ...getRoomStyle(current.state.roomStyle), ...patch } }
	};
	saveLocalRun(next);
	return next;
}

export function applyLocalNpcAction(
	current: StoredRunData,
	npcId: NpcId,
	actionId: 'chat' | 'hangout' | 'perk'
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const raw = interactWithNpc(current.state, npcId, actionId);
	const result = raw.blocked ? raw : { ...raw, state: applyHoursSpent(current.state, raw.state) };
	if (result.blocked) {
		return { data: current, reaction: result.reaction, note: result.note, blocked: true };
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_npc_${npcId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function applyLocalChatReply(
	current: StoredRunData,
	threadId: ChatSenderId,
	replyId: string
): { data: StoredRunData; reaction: string; note: string; blocked?: boolean } {
	const result = replyToChat(current.state, threadId, replyId);
	if (result.blocked) {
		return { data: current, reaction: result.reaction, note: result.note, blocked: true };
	}

	const auditEntry: AuditLogEntry = {
		id: `audit_${Date.now()}_chat_${threadId}`,
		dayStart: result.state.day,
		dayEnd: result.state.day,
		kind: 'decision',
		title: result.note,
		summary: { message: result.note },
		createdAt: Date.now()
	};
	const audits = [auditEntry, ...current.audits].slice(0, 20);
	const next: StoredRunData = {
		state: result.state,
		snapshots: current.snapshots,
		audits,
		feed: current.feed
	};
	saveLocalRun(next);
	return { data: next, reaction: result.reaction, note: result.note };
}

export function markLocalChatRead(current: StoredRunData, threadId: ChatSenderId): StoredRunData {
	const nextState = markChatThreadRead(current.state, threadId);
	const next: StoredRunData = { ...current, state: nextState };
	saveLocalRun(next);
	return next;
}

const META_KEY = 'biobuddy-meta-v1';

const DEFAULT_META: PlayerMetaProfile = {
	completedScenarios: [],
	unlockedAchievements: [],
	totalWins: 0
};

export function loadMetaProfile(): PlayerMetaProfile {
	if (typeof window === 'undefined') return DEFAULT_META;
	try {
		const raw = localStorage.getItem(META_KEY);
		if (!raw) return DEFAULT_META;
		const parsed = JSON.parse(raw) as Partial<PlayerMetaProfile>;
		return {
			completedScenarios: Array.isArray(parsed.completedScenarios) ? parsed.completedScenarios : [],
			unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
				? parsed.unlockedAchievements
				: [],
			totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0
		};
	} catch {
		return DEFAULT_META;
	}
}

export function syncMetaProfile(state: GameState): {
	meta: PlayerMetaProfile;
	newlyUnlocked: AchievementMeta[];
} {
	const current = loadMetaProfile();
	const updated = computeUpdatedMeta(state, current);
	if (typeof window !== 'undefined') {
		try {
			localStorage.setItem(META_KEY, JSON.stringify(updated.meta));
		} catch {
			// Ignore storage quota errors
		}
	}
	return updated;
}
