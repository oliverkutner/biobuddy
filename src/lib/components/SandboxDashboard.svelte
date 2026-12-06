<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { ambientAudio } from '#lib/ambient-audio.js';
	import BodyEffects from '#lib/components/BodyEffects.svelte';
	import DailyRecapModal from '#lib/components/DailyRecapModal.svelte';
	import FluidNotificationCard from '#lib/components/FluidNotificationCard.svelte';
	import LifeReceiptModal from '#lib/components/LifeReceiptModal.svelte';
	import NotificationMedia from '#lib/components/NotificationMedia.svelte';
	import PhoneModal from '#lib/components/PhoneModal.svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import PixelItemArt from '#lib/components/PixelItemArt.svelte';
	import {
		HAIR_COLOR_OPTIONS,
		HAIR_STYLE_OPTIONS,
		PANTS_OPTIONS,
		SHOE_OPTIONS,
		TOP_OPTIONS
	} from '#lib/avatar/wardrobe.js';
	import PixelOptionThumb from '#lib/components/PixelOptionThumb.svelte';
	import SenderAvatar from '#lib/components/SenderAvatar.svelte';
	import SimsStage3D from '#lib/components/SimsStage3D.svelte';
	import SkillMiniGameModal from '#lib/components/SkillMiniGameModal.svelte';
	import StatRing from '#lib/components/StatRing.svelte';
	import TelemetryChart from '#lib/components/TelemetryChart.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import {
		applyLocalChatReply,
		applyLocalDecision,
		applyLocalDilemmaChoice,
		applyLocalDropHabit,
		applyLocalFastForward,
		applyLocalMarketBuy,
		applyLocalMarketSell,
		applyLocalMarketSellAll,
		applyLocalNpcAction,
		applyLocalPayDebt,
		applyLocalRoomObject,
		applyLocalShopPurchase,
		applyLocalWorkGig,
		listSaveSlots,
		loadMetaProfile,
		markLocalChatRead,
		markLocalStoryIntroSeen,
		syncMetaProfile,
		updateLocalAvatarStyle,
		updateLocalRoomStyle
	} from '#lib/local-store.js';
	import {
		FLOOR_STYLE_OPTIONS,
		getRoomStyle,
		LIGHT_MOOD_OPTIONS,
		WALL_PAINT_OPTIONS
	} from '#lib/room/decor.js';
	import { SHOP_CATALOG } from '#lib/sim/shop.js';
	import { retroSfx } from '#lib/retro-sfx.js';
	import type {
		Expression,
		HairColor,
		HairStyle,
		Outfit,
		Pants,
		Shoes
	} from '#lib/schemas/onboarding.js';
	import { getUpcomingBills, MAX_GIGS_PER_DAY, needWarning, WORK_GIGS } from '#lib/sim/bills.js';
	import { BUDGET_PRESETS } from '#lib/sim/deck.js';
	import {
		computeDailyLivingSavings,
		computeDailyRecurringCost,
		getRoomObjectsForPreset
	} from '#lib/sim/engine.js';
	import { computePortfolioSummary, ensureMarketState } from '#lib/sim/markets.js';
	import { computeEndingArchetype, countUnreadChats } from '#lib/sim/chats.js';
	import { goalVerdict, pathEpilogue, recordPath } from '#lib/sim/path.js';
	import { WEATHER_META } from '#lib/sim/social.js';
	import { evaluateStoryProgress, getTimeWindowBuff } from '#lib/sim/stories.js';
	import type {
		AuditLogEntry,
		ChatSenderId,
		DailyRecap,
		ExecutiveAudit,
		GameState,
		MarketAssetId,
		NotificationCard,
		NpcId,
		PhoneAppTab,
		PlayerMetaProfile,
		RoomObjectId,
		SaveSlotSummary,
		SkillChallengeSpec,
		TelemetryPoint,
		VisualGearTag,
		WorkGigId
	} from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		initialState: GameState;
		initialSnapshots: TelemetryPoint[];
		initialAudits: AuditLogEntry[];
		initialFeed: NotificationCard[];
		activeSlot?: 1 | 2 | 3;
		onSwitchSlot?: (slot: 1 | 2 | 3) => void;
		onResetRun: () => void;
	}

	let {
		initialState,
		initialSnapshots,
		initialAudits,
		initialFeed,
		activeSlot = 1,
		onSwitchSlot,
		onResetRun
	}: Props = $props();

	let game = $state<GameState>(untrack(() => initialState));
	let snapshots = $state<TelemetryPoint[]>(untrack(() => initialSnapshots));
	let audits = $state<AuditLogEntry[]>(untrack(() => initialAudits));
	let feed = $state<NotificationCard[]>(untrack(() => initialFeed));

	let busyAction = $state<string | null>(null);
	let errorText = $state<string | null>(null);
	let activeAuditModal = $state<ExecutiveAudit | null>(null);
	let auditDialogOpen = $state(false);
	let phoneOpen = $state(false);
	let phoneTab = $state<PhoneAppTab>('home');
	let routineSheetOpen = $state(false);
	let storyIntroOpen = $state(
		untrack(() => !initialState.storyIntroSeen && initialState.day === 1)
	);
	let endingDialogOpen = $state(false);
	let dailyRecapOpen = $state(false);
	let activeDailyRecap = $state<DailyRecap | null>(null);
	let inspectedToastIdx = $state(0);
	let inspectDialogOpen = $state(false);
	let lastInspectWheelAt = 0;
	let inspectTouchStartX = 0;
	let mirrorDialogOpen = $state(false);
	let decorDialogOpen = $state(false);
	let shortcutsOpen = $state(false);
	let roomBarOpen = $state(false);
	let mobileMenuOpen = $state(false);
	let mobileHudExpanded = $state(false);
	let day1GuideDismissed = $state(false);
	let toastExpanded = $state(false);
	let toastCursor = $state(0);
	let actionTrigger = $state<{ id: RoomObjectId; seq: number } | null>(null);
	let actionTriggerSeq = 0;
	let metaProfile = $state<PlayerMetaProfile>({
		completedScenarios: [],
		unlockedAchievements: [],
		totalWins: 0
	});
	let isDark = $state(false);
	let isMuted = $state(false);
	let isMusicOn = $state(false);
	let skipMiniGames = $state(false);
	let skillModalOpen = $state(false);
	let activeSkillChallenge = $state<SkillChallengeSpec | null>(null);
	let pendingSkillCallback: ((perfect: boolean) => void) | null = null;
	let receiptOpen = $state(false);
	let saveSlots = $state<SaveSlotSummary[]>([]);
	let dismissedVerdictStatus = $state<string | null>(null);
	let lastAnnouncedEndStatus = $state<string>('active');
	let hoveredRoomObj = $state<RoomObjectId | null>(null);
	let reactionThought = $state<string | null>(null);
	let reactionTimerId: ReturnType<typeof setTimeout> | null = null;

	function showThought(text: string, durationMs = 3800) {
		reactionThought = text;
		if (reactionTimerId) clearTimeout(reactionTimerId);
		reactionTimerId = setTimeout(() => {
			reactionThought = null;
		}, durationMs);
	}

	const currentHour = $derived(game.hourOfDay ?? 8);
	// Turn-based day: the clock only moves when you act; the day ends at midnight
	const hoursLeft = $derived(Math.max(0, Math.floor(24 - currentHour)));
	const currentClock = $derived.by(() => {
		const wholeHours = Math.floor(currentHour) % 24;
		const mins = Math.round((currentHour - Math.floor(currentHour)) * 60);
		return `${String(wholeHours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
	});

	// Floating Sims/GTA-style delta popups next to the avatar
	interface FloatingPopup {
		id: number;
		text: string;
		tone: 'good' | 'bad' | 'neutral';
	}
	let popups = $state<FloatingPopup[]>([]);
	let popupSeq = 0;

	function spawnPopups(prev: GameState, next: GameState) {
		const items: Omit<FloatingPopup, 'id'>[] = [];
		const dv = next.vitality - prev.vitality;
		const de = next.energy - prev.energy;
		const ds = next.stress - prev.stress;
		const dc = next.cash - prev.cash;
		const dd = next.debt - prev.debt;

		// Hours spent drain needs; warn once when a need crosses into the danger zone
		const warning = needWarning(prev, next);
		if (warning) setTimeout(() => showThought(warning), 1800);

		if (Math.abs(dv) >= 0.5) {
			items.push({
				text: `${dv > 0 ? '+' : ''}${dv.toFixed(1)} Health`,
				tone: dv > 0 ? 'good' : 'bad'
			});
		}
		if (Math.abs(de) >= 0.5) {
			items.push({
				text: `${de > 0 ? '+' : ''}${de.toFixed(1)} Energy`,
				tone: de > 0 ? 'good' : 'bad'
			});
		}
		if (Math.abs(ds) >= 0.5) {
			items.push({
				text: `${ds > 0 ? '+' : ''}${ds.toFixed(1)} Stress`,
				tone: ds < 0 ? 'good' : 'bad'
			});
		}
		if (Math.abs(dc) >= 1) {
			items.push({
				text: `${dc > 0 ? '+' : '-'}$${Math.abs(dc).toFixed(0)}`,
				tone: dc > 0 ? 'good' : 'neutral'
			});
		}
		if (Math.abs(dd) >= 1) {
			items.push({
				text: `${dd > 0 ? '+' : '-'}$${Math.abs(dd).toFixed(0)} Debt`,
				tone: dd < 0 ? 'good' : 'bad'
			});
		}

		const created = items.slice(0, 4).map((item) => ({ ...item, id: ++popupSeq }));
		if (created.length === 0) return;
		popups = [...popups, ...created];
		setTimeout(() => {
			const ids = new Set(created.map((c) => c.id));
			popups = popups.filter((p) => !ids.has(p.id));
		}, 2200);
	}

	onMount(() => {
		const saved = localStorage.getItem('biobuddy-theme');
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		isDark = saved ? saved === 'dark' : prefersDark;
		document.documentElement.classList.toggle('dark', isDark);
		isMuted = retroSfx.isMuted();
		isMusicOn = ambientAudio.isEnabled();
		ambientAudio.setWeather(game.weather ?? 'sunny');
		skipMiniGames = localStorage.getItem('biobuddy-skip-minigames') === 'true';
		metaProfile = loadMetaProfile();
		saveSlots = listSaveSlots();

		const handleKeyDown = (e: KeyboardEvent) => {
			if (
				busyAction !== null ||
				auditDialogOpen ||
				dailyRecapOpen ||
				skillModalOpen ||
				receiptOpen ||
				Boolean(game.activeDilemma)
			) {
				return;
			}
			const target = e.target as HTMLElement | null;
			if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

			if (inspectDialogOpen && orderedToasts.length > 1) {
				if (e.key === 'ArrowRight') {
					e.preventDefault();
					stepInspectedToast(1);
					return;
				}
				if (e.key === 'ArrowLeft') {
					e.preventDefault();
					stepInspectedToast(-1);
					return;
				}
			}

			if (e.key === '?') {
				shortcutsOpen = !shortcutsOpen;
				return;
			}

			const key = e.key.toLowerCase();
			if (key === 'p') {
				if (!phoneOpen) saveSlots = listSaveSlots();
				phoneOpen = !phoneOpen;
				retroSfx.playPhoneToggle();
				return;
			}
			if (
				phoneOpen ||
				routineSheetOpen ||
				mirrorDialogOpen ||
				decorDialogOpen ||
				shortcutsOpen ||
				storyIntroOpen
			)
				return;

			if (key === '1') handleFastForward(1);
			else if (key === 'm') toggleMute();
			else if (key === 'l') toggleMusic();
			else if (key === 's') {
				retroSfx.playRoomObject('shelf');
				routineSheetOpen = true;
			} else if (key === 'a' && activeToast) handleDecision(activeToast.id, 'adopt');
			else if (key === 'd' && activeToast) handleDecision(activeToast.id, 'dismiss');
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			if (reactionTimerId) clearTimeout(reactionTimerId);
			ambientAudio.stop();
		};
	});

	function toggleTheme() {
		isDark = !isDark;
		document.documentElement.classList.toggle('dark', isDark);
		localStorage.setItem('biobuddy-theme', isDark ? 'dark' : 'light');
	}

	function toggleMute() {
		isMuted = !isMuted;
		retroSfx.setMuted(isMuted);
	}

	function toggleMusic() {
		ambientAudio.setWeather(game.weather ?? 'sunny');
		isMusicOn = ambientAudio.toggle();
	}

	function setSkipMiniGames(next: boolean) {
		skipMiniGames = next;
		localStorage.setItem('biobuddy-skip-minigames', String(next));
	}

	const vitalitySpring = new Spring(
		untrack(() => initialState.vitality),
		{
			stiffness: 0.16,
			damping: 0.88
		}
	);
	const energySpring = new Spring(
		untrack(() => initialState.energy),
		{
			stiffness: 0.16,
			damping: 0.88
		}
	);
	const stressSpring = new Spring(
		untrack(() => initialState.stress),
		{
			stiffness: 0.16,
			damping: 0.88
		}
	);
	const cashSpring = new Spring(
		untrack(() => initialState.cash),
		{
			stiffness: 0.16,
			damping: 0.9
		}
	);
	const debtSpring = new Spring(
		untrack(() => initialState.debt),
		{
			stiffness: 0.16,
			damping: 0.9
		}
	);

	$effect(() => {
		void vitalitySpring.set(game.vitality);
		void energySpring.set(game.energy);
		void stressSpring.set(game.stress);
		void cashSpring.set(game.cash);
		void debtSpring.set(game.debt);
	});

	// Trigger Win / Lose Ending Screen when run status transitions out of active
	$effect(() => {
		if (game.status !== 'active' && game.status !== lastAnnouncedEndStatus) {
			lastAnnouncedEndStatus = game.status;
			if (dismissedVerdictStatus !== game.status) {
				endingDialogOpen = true;
				if (game.status === 'enlightened') retroSfx.playWin();
				else retroSfx.playLose();
			}
		}
	});

	function handleBeginStory() {
		storyIntroOpen = false;
		if (!game.storyIntroSeen) {
			const next = markLocalStoryIntroSeen({ state: game, snapshots, audits, feed });
			game = next.state;
			showThought('“New chapter started. Better watch my energy and upcoming bills.”', 4200);
		}
	}

	// Sync persistent achievements & completed stories across runs
	$effect(() => {
		const synced = syncMetaProfile(game);
		metaProfile = synced.meta;
		if (synced.newlyUnlocked.length > 0) {
			retroSfx.playWin();
			showThought(`“Trophy unlocked: ${synced.newlyUnlocked[0].title}!”`, 4400);
		}
	});

	// Keep procedural rain/lo-fi audio synced with daily room weather
	$effect(() => {
		ambientAudio.setWeather(game.weather ?? 'sunny');
	});

	const gearTags = $derived<VisualGearTag[]>(
		game.activeHabits.map((h) => h.visualTag).filter((t): t is VisualGearTag => Boolean(t))
	);

	const nonStarterCount = $derived(game.activeHabits.filter((h) => !h.isStarter).length);
	const dailyRecurringCost = $derived(computeDailyRecurringCost(game.activeHabits));
	const dailyLivingSavings = $derived(computeDailyLivingSavings(game.activeHabits));
	const isOverloaded = $derived(game.routineMinutes > game.frictionTolerance);

	const activeToast = $derived(feed.length > 0 ? feed[toastCursor % feed.length] : null);
	const orderedToasts = $derived.by(() => {
		if (feed.length === 0) return [] as NotificationCard[];
		const start = toastCursor % feed.length;
		return [...feed.slice(start), ...feed.slice(0, start)];
	});
	const safeInspectIdx = $derived(
		orderedToasts.length > 0
			? ((inspectedToastIdx % orderedToasts.length) + orderedToasts.length) % orderedToasts.length
			: 0
	);
	const inspectedToast = $derived(orderedToasts.length > 0 ? orderedToasts[safeInspectIdx] : null);

	const SHORT_WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
	const iosWeekdayShort = $derived(SHORT_WEEKDAYS[(Math.max(1, game.day) - 1) % 7]);
	const isNightClock = $derived(currentHour >= 20);
	const currentWeather = $derived(game.weather ?? 'sunny');
	const weatherMeta = $derived(WEATHER_META[currentWeather]);
	const timeWindow = $derived(getTimeWindowBuff(currentHour));
	const hudOnDarkBackdrop = $derived(isDark || isNightClock);
	const portfolioSummary = $derived(computePortfolioSummary(ensureMarketState(game)));
	const storyProgress = $derived(evaluateStoryProgress(game));
	const unreadChats = $derived(countUnreadChats(game));
	const endingArchetype = $derived(computeEndingArchetype(game));
	const upcomingBills = $derived(getUpcomingBills(game));
	const nextBillPreview = $derived.by(() => {
		const { schedule, utilityInDays, rentInDays } = upcomingBills;
		if (rentInDays <= utilityInDays) {
			return { label: schedule.rentName, amount: schedule.rentAmount, days: rentInDays };
		}
		return { label: schedule.utilityName, amount: schedule.utilityAmount, days: utilityInDays };
	});
	/** Only alarm when tomorrow's bill would actually go unpaid (it falls to debt) */
	const billDueSoon = $derived(nextBillPreview.days === 1);
	const billShortfall = $derived(Math.max(0, nextBillPreview.amount - game.cash));
	const billAtRisk = $derived(billDueSoon && billShortfall > 0);
	const scenarioTitle = $derived(BUDGET_PRESETS[game.avatar.budgetPreset]?.title ?? 'Biobuddy');

	const roomObjectsMap = $derived(getRoomObjectsForPreset(game.avatar.budgetPreset));
	const hoveredRoomMeta = $derived(hoveredRoomObj ? roomObjectsMap[hoveredRoomObj] : null);
	const hoveredRoomRemaining = $derived(
		hoveredRoomMeta
			? Math.max(0, hoveredRoomMeta.maxUsesPerDay - (game.roomUsesToday?.[hoveredRoomMeta.id] ?? 0))
			: 0
	);

	const projectPct = $derived(Math.min(100, Math.round(game.projectProgress ?? 0)));
	const day1Worked = $derived((game.roomUsesToday?.desk ?? 0) > 0 || (game.gigsDoneToday ?? 0) > 0);
	const day1CheckedChat = $derived(unreadChats === 0);

	function getRoomBuffBadge(id: RoomObjectId): string | null {
		if (id === 'workout' && timeWindow.id === 'morning') return 'AM SUN 1.5x';
		if (id === 'desk' && timeWindow.id === 'focus') return 'PEAK +25%';
		if (id === 'desk' && (game.flowStreak ?? 0) >= 2) return 'FLOW 1.35x';
		if (id === 'bed' && currentWeather === 'rainy') return 'RAIN -3 STR';
		if (id === 'bed' && timeWindow.id === 'evening') return 'EARLY -0.25y';
		return null;
	}

	function getRoomUsesLeft(id: RoomObjectId): { remaining: number; max: number } | null {
		if (id === 'shelf' || id === 'mirror') return null;
		const meta = roomObjectsMap[id];
		if (!meta) return null;
		return {
			remaining: Math.max(0, meta.maxUsesPerDay - (game.roomUsesToday?.[id] ?? 0)),
			max: meta.maxUsesPerDay
		};
	}

	const hoveredRoomBuff = $derived(hoveredRoomMeta ? getRoomBuffBadge(hoveredRoomMeta.id) : null);

	function formatSigned(val: number, prefix = '', decimals = 1): string {
		const sign = val > 0 ? '+' : val < 0 ? '-' : '';
		return `${sign}${prefix}${Math.abs(val).toFixed(decimals)}`;
	}

	function formatCurrency(val: number): string {
		const sign = val < 0 ? '-' : '';
		return `${sign}$${Math.abs(val).toFixed(2)}`;
	}

	function handleDecision(cardId: string, action: 'adopt' | 'adopt_paylater' | 'dismiss') {
		busyAction = `${cardId}:${action}`;
		errorText = null;
		const prev = game;
		try {
			const next = applyLocalDecision({ state: game, snapshots, audits, feed }, cardId, action);
			if (action === 'dismiss') {
				retroSfx.playDismiss();
				showThought('“Skipped. Keeping my sanity and my wallet.”', 3000);
			} else if (action === 'adopt_paylater') {
				retroSfx.playAdopt();
				const momText = next.note.match(/Mom texted: (".*")/)?.[1];
				showThought(
					momText
						? `“Split into 4 payments!” · Mom: ${momText}`
						: '“Split into 4 payments! Future me will handle it.”',
					momText ? 4600 : 3400
				);
			} else {
				retroSfx.playAdopt();
				showThought('“Added to my daily routine.”', 3000);
			}
			spawnPopups(prev, next.state);
			game = next.state;
			snapshots = next.snapshots;
			audits = next.audits;
			feed = next.feed;
			toastCursor = 0;
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'Connection error.';
		} finally {
			busyAction = null;
		}
	}

	function handleFastForward(days: 1 | 7 | 30 | 180, silentMidnight = false) {
		busyAction = `ff:${days}`;
		errorText = null;
		const prev = game;
		try {
			const { data: next, audit } = applyLocalFastForward(
				{ state: game, snapshots, audits, feed },
				days
			);
			if (!silentMidnight) retroSfx.playFastForward();
			spawnPopups(prev, next.state);
			game = next.state;
			snapshots = next.snapshots;
			audits = next.audits;
			feed = next.feed;
			toastCursor = 0;
			activeAuditModal = audit;
			if (days >= 7) {
				auditDialogOpen = true;
			} else if (
				next.state.lastDailyRecap &&
				next.state.status === 'active' &&
				!next.state.activeDilemma
			) {
				activeDailyRecap = next.state.lastDailyRecap;
				dailyRecapOpen = true;
			} else {
				const billFinding = audit.findings.find((f) => f.includes('Auto-paid'));
				showThought(
					billFinding
						? `“Day ${next.state.day} — ${billFinding}”`
						: `“Good morning! Day ${next.state.day} has started.”`,
					3600
				);
			}
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'Connection error.';
		} finally {
			busyAction = null;
		}
	}

	function handleDropHabit(habitId: string) {
		busyAction = `drop:${habitId}`;
		errorText = null;
		const prev = game;
		try {
			const next = applyLocalDropHabit({ state: game, snapshots, audits, feed }, habitId);
			spawnPopups(prev, next.state);
			game = next.state;
			snapshots = next.snapshots;
			audits = next.audits;
			feed = next.feed;
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'Could not drop habit.';
		} finally {
			busyAction = null;
		}
	}

	function handlePayDebt(amount: number) {
		busyAction = `pay:${amount}`;
		errorText = null;
		const prev = game;
		try {
			const next = applyLocalPayDebt({ state: game, snapshots, audits, feed }, amount);
			spawnPopups(prev, next.state);
			game = next.state;
			snapshots = next.snapshots;
			audits = next.audits;
			feed = next.feed;
		} catch (err) {
			errorText = err instanceof Error ? err.message : 'Payment failed.';
		} finally {
			busyAction = null;
		}
	}

	function openPhone(tab: PhoneAppTab = 'home') {
		saveSlots = listSaveSlots();
		phoneTab = tab;
		phoneOpen = true;
		retroSfx.playPhoneToggle();
	}

	function launchSkillChallenge(spec: SkillChallengeSpec, onDone: (perfect: boolean) => void) {
		activeSkillChallenge = spec;
		pendingSkillCallback = onDone;
		skillModalOpen = true;
	}

	function handleSkillChallengeComplete(perfect: boolean) {
		const cb = pendingSkillCallback;
		pendingSkillCallback = null;
		activeSkillChallenge = null;
		if (cb) cb(perfect);
	}

	function executeRoomObject(objectId: RoomObjectId, perfectBonus = false) {
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalRoomObject(
			{ state: game, snapshots, audits, feed },
			objectId,
			perfectBonus
		);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else if (perfectBonus) retroSfx.playWin();
		else retroSfx.playRoomObject(objectId);

		showThought(reaction, 3800);
	}

	function handleInspectToast(card: NotificationCard) {
		const idx = orderedToasts.findIndex((c) => c.id === card.id);
		inspectedToastIdx = idx >= 0 ? idx : 0;
		inspectDialogOpen = true;
	}

	function stepInspectedToast(delta: -1 | 1) {
		if (orderedToasts.length <= 1) return;
		inspectedToastIdx = (safeInspectIdx + delta + orderedToasts.length) % orderedToasts.length;
	}

	function handleInspectWheel(e: WheelEvent) {
		if (orderedToasts.length <= 1) return;
		const primaryDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
		if (Math.abs(primaryDelta) < 18) return;
		const now = performance.now();
		if (now - lastInspectWheelAt < 240) return;
		lastInspectWheelAt = now;
		stepInspectedToast(primaryDelta > 0 ? 1 : -1);
	}

	function handleInspectTouchStart(e: TouchEvent) {
		if (e.touches.length === 1) {
			inspectTouchStartX = e.touches[0].clientX;
		}
	}

	function handleInspectTouchEnd(e: TouchEvent) {
		if (orderedToasts.length <= 1 || e.changedTouches.length === 0) return;
		const dx = e.changedTouches[0].clientX - inspectTouchStartX;
		if (Math.abs(dx) >= 48) {
			stepInspectedToast(dx < 0 ? 1 : -1);
		}
	}

	function handleInspectDecide(cardId: string, action: 'adopt' | 'adopt_paylater' | 'dismiss') {
		handleDecision(cardId, action);
		if (feed.length === 0) {
			inspectDialogOpen = false;
		} else {
			inspectedToastIdx = 0;
		}
	}

	function handleRoomObjectClick(objectId: RoomObjectId) {
		if (busyAction !== null) return;
		errorText = null;

		// Clicking the 3D cupboard / shelf opens the Protocol Stack directly
		if (objectId === 'shelf') {
			retroSfx.playRoomObject('shelf');
			routineSheetOpen = true;
			showThought('“Checking the stack cupboard.”', 2600);
			return;
		}

		// Clicking the 3D mirror opens the Mid-Run Wardrobe / Style Editor
		if (objectId === 'mirror') {
			retroSfx.playRoomObject('mirror');
			mirrorDialogOpen = true;
			showThought('“Quick wardrobe check in the mirror.”', 2600);
			return;
		}

		// Optional 5-second Skill Mini-Games for Work Desk, Workout Mat & Wall Poster
		const meta = roomObjectsMap[objectId];
		const usedToday = game.roomUsesToday?.[objectId] ?? 0;
		const canUseToday = meta && usedToday < meta.maxUsesPerDay;

		if (!skipMiniGames && canUseToday) {
			if (objectId === 'desk' && game.energy >= 12) {
				launchSkillChallenge(
					{
						mode: 'work',
						title: meta.name,
						bonusLabel: '+35% Pay, +8 XP & -3 Stress'
					},
					(perfect) => executeRoomObject(objectId, perfect)
				);
				return;
			}
			if (objectId === 'workout' && game.energy >= 10) {
				launchSkillChallenge(
					{
						mode: 'flow',
						title: meta.name,
						bonusLabel: '+3 Extra Health & -4 Stress'
					},
					(perfect) => executeRoomObject(objectId, perfect)
				);
				return;
			}
			if (objectId === 'poster') {
				launchSkillChallenge(
					{
						mode: 'flow',
						title: meta.name,
						bonusLabel: '-5 Extra Stress & +2 Health'
					},
					(perfect) => executeRoomObject(objectId, perfect)
				);
				return;
			}
		}

		executeRoomObject(objectId, false);
	}

	function handleShopBuy(itemId: string, usePayLater = false) {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalShopPurchase(
			{ state: game, snapshots, audits, feed },
			itemId,
			usePayLater
		);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else retroSfx.playAdopt();

		reactionThought = reaction;
		if (reactionTimerId) clearTimeout(reactionTimerId);
		reactionTimerId = setTimeout(() => {
			reactionThought = null;
		}, 3800);
	}

	function handleMarketBuy(assetId: MarketAssetId, usdAmount: number) {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalMarketBuy({ state: game, snapshots, audits, feed }, assetId, usdAmount);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else retroSfx.playAdopt();

		reactionThought = reaction;
		if (reactionTimerId) clearTimeout(reactionTimerId);
		reactionTimerId = setTimeout(() => {
			reactionThought = null;
		}, 3800);
	}

	function handleMarketSell(assetId: MarketAssetId, fraction: number) {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		let realizedPnl: number;
		const res = applyLocalMarketSell({ state: game, snapshots, audits, feed }, assetId, fraction);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		realizedPnl = res.realizedPnl;
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else if (realizedPnl >= 0) retroSfx.playRoomObject('desk');
		else retroSfx.playDismiss();

		reactionThought = reaction;
		if (reactionTimerId) clearTimeout(reactionTimerId);
		reactionTimerId = setTimeout(() => {
			reactionThought = null;
		}, 3800);
	}

	function handleMarketSellAll() {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		let realizedPnl: number;
		const res = applyLocalMarketSellAll({ state: game, snapshots, audits, feed });
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		realizedPnl = res.realizedPnl;
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else if (realizedPnl >= 0) retroSfx.playRoomObject('desk');
		else retroSfx.playDismiss();

		showThought(reaction, 3800);
	}

	function executeWorkGig(gigId: WorkGigId, perfectBonus = false) {
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalWorkGig({ state: game, snapshots, audits, feed }, gigId, perfectBonus);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else if (perfectBonus) retroSfx.playWin();
		else retroSfx.playRoomObject('desk');

		showThought(reaction, 3800);
	}

	function handleWorkGig(gigId: WorkGigId) {
		if (busyAction !== null) return;
		errorText = null;

		const gig = WORK_GIGS.find((g) => g.id === gigId);
		const gigsDone = game.gigsDoneToday ?? 0;
		if (!skipMiniGames && gig && gigsDone < MAX_GIGS_PER_DAY && game.energy >= gig.energyCost) {
			launchSkillChallenge(
				{
					mode: 'work',
					title: gig.name,
					bonusLabel: '+35% Pay, +8 XP & -3 Stress'
				},
				(perfect) => executeWorkGig(gigId, perfect)
			);
			return;
		}

		executeWorkGig(gigId, false);
	}

	function handleNpcAction(npcId: NpcId, actionId: 'chat' | 'hangout' | 'perk') {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalNpcAction({ state: game, snapshots, audits, feed }, npcId, actionId);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else if (actionId === 'perk') retroSfx.playWin();
		else retroSfx.playAdopt();

		showThought(reaction, 3800);
	}

	function handleChatReply(threadId: ChatSenderId, replyId: string) {
		if (busyAction !== null) return;
		errorText = null;
		const prev = game;

		let reaction: string;
		let wasBlocked: boolean;
		const res = applyLocalChatReply({ state: game, snapshots, audits, feed }, threadId, replyId);
		reaction = res.reaction;
		wasBlocked = Boolean(res.blocked);
		if (!res.blocked) {
			spawnPopups(prev, res.data.state);
			game = res.data.state;
			audits = res.data.audits;
		}

		if (wasBlocked) retroSfx.playBlocked();
		else retroSfx.playAdopt();

		showThought(reaction, 3800);
	}

	function handleChatRead(threadId: ChatSenderId) {
		const next = markLocalChatRead({ state: game, snapshots, audits, feed }, threadId);
		game = next.state;
	}

	function handleSleepNight() {
		if (busyAction !== null) return;
		if (currentHour < 23) {
			// Early bedtime Deep Sleep Bio-Age bonus!
			game = recordPath(
				{ ...game, bioAge: Math.max(18, Math.round(((game.bioAge ?? 30) - 0.25) * 10) / 10) },
				['rest']
			);
		}
		handleFastForward(1);
	}

	function handleQuickRoomAction(objectId: RoomObjectId) {
		actionTrigger = { id: objectId, seq: ++actionTriggerSeq };
		handleRoomObjectClick(objectId);
	}

	function handleDilemmaChoice(optionId: string) {
		if (!game.activeDilemma || busyAction !== null) return;
		const prev = game;
		let reaction: string;
		const res = applyLocalDilemmaChoice({ state: game, snapshots, audits, feed }, optionId);
		game = res.data.state;
		audits = res.data.audits;
		reaction = res.reaction;
		retroSfx.playAdopt();
		spawnPopups(prev, game);
		showThought(reaction, 4000);
	}

	function handleAvatarStylePatch(
		patch: Partial<{
			hairStyle: HairStyle;
			hairColor: HairColor;
			outfit: Outfit;
			pants: Pants;
			shoes: Shoes;
			expression: Expression;
		}>
	) {
		const next = updateLocalAvatarStyle({ state: game, snapshots, audits, feed }, patch);
		game = next.state;
		retroSfx.playAdopt();
	}

	const hasCat = $derived((game.roomUpgrades ?? []).includes('upg-room-cat'));
	const roomStyle = $derived(getRoomStyle(game.roomStyle));
	const ROOM_UPGRADES = SHOP_CATALOG.filter((item) => item.category === 'upgrade');
	const ownedUpgrades = $derived(new Set(game.roomUpgrades ?? []));

	function handleRoomStylePatch(patch: Parameters<typeof updateLocalRoomStyle>[1]) {
		const next = updateLocalRoomStyle({ state: game, snapshots, audits, feed }, patch);
		game = next.state;
		retroSfx.playAdopt();
	}

	const MOOD_OPTIONS: { id: Expression; label: string }[] = [
		{ id: 'optimistic', label: 'Ready' },
		{ id: 'chill', label: 'Chill' },
		{ id: 'wired', label: 'Wired' },
		{ id: 'skeptical', label: 'Skeptical' }
	];
</script>

<!-- FULL-VIEWPORT 3D GAME WORLD (Zero Scroll Dashboard) -->
<div class="relative h-[100dvh] w-full overflow-hidden bg-background select-none">
	<!-- FULL-VIEWPORT 3D SIMS ROOM & LIVING AVATAR (Drag to orbit) -->
	<div class="absolute inset-0 z-0">
		<SimsStage3D
			bodyType={game.avatar.bodyType}
			heightCm={game.avatar.heightCm}
			muscle={game.avatar.muscle}
			bodyFat={game.avatar.bodyFat}
			skinTone={game.avatar.skinTone}
			hairStyle={game.avatar.hairStyle}
			hairColor={game.avatar.hairColor}
			expression={game.avatar.expression}
			outfit={game.avatar.outfit}
			pants={game.avatar.pants}
			shoes={game.avatar.shoes}
			vitality={game.vitality}
			energy={game.energy}
			stress={game.stress}
			debt={game.debt}
			routineMinutes={game.routineMinutes}
			frictionTolerance={game.frictionTolerance}
			{gearTags}
			activeHabitCount={game.activeHabits.length}
			roomUpgrades={game.roomUpgrades ?? []}
			roomStyle={game.roomStyle}
			{actionTrigger}
			status={game.status}
			cameraMode="full"
			showRoom={true}
			showFurniture={true}
			interactiveRoom={true}
			roomScenario={game.avatar.budgetPreset}
			hourOfDay={currentHour}
			weather={currentWeather}
			flowActive={(game.flowStreak ?? 0) >= 2}
			projectShipped={Boolean(game.projectShipped)}
			completedTrophiesCount={metaProfile.completedScenarios.length}
			onObjectClick={handleRoomObjectClick}
			onObjectHover={(id: RoomObjectId | null) => {
				hoveredRoomObj = id;
			}}
			{isDark}
		/>
	</div>

	<!-- ULTRA-SLIM MOBILE TOP BAR (<640px): ~66px TOTAL HEIGHT, HIGH-CONTRAST, EXPANDABLE ON DEMAND -->
	<header
		class="absolute inset-x-0 top-0 z-20 flex flex-col gap-1.5 border-b border-border/80 bg-card/85 px-3 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5 backdrop-blur-md sm:hidden"
	>
		<!-- Row 1 (Single Compact 32px Line): Time/Speed (Left) · Cash & Goal Drawer Toggle (Right) -->
		<div class="flex min-h-8 items-center justify-between gap-2">
			<div
				aria-label={`Time ${currentClock}, Day ${game.day}, ${hoursLeft} hours left today`}
				class="flex min-h-8 items-center gap-1.5 text-left"
			>
				<PixelIcon
					name={isNightClock ? 'moon' : 'sun'}
					class={cn('size-3.5 shrink-0', isNightClock ? 'text-primary' : 'text-foreground')}
				/>
				<span class="metric-num text-sm leading-none text-foreground">{currentClock}</span>
				<span class="metric-num text-[11px] text-muted-foreground uppercase">D{game.day}</span>
				<span
					class={cn(
						'metric-num flex items-center gap-0.5 border border-border/80 px-1 py-0.5 text-[9px] leading-none uppercase',
						hoursLeft <= 3 ? 'bg-system-red text-white' : 'bg-secondary text-foreground'
					)}
				>
					{hoursLeft}h left
				</span>
			</div>

			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => openPhone('work')}
					aria-label={`Cash ${formatCurrency(cashSpring.current)}. Tap to open Work and Bills.`}
					class="flex min-h-8 items-center gap-1 text-right"
				>
					<PixelIcon name="coins" class="size-3.5 shrink-0 text-primary" />
					<span class="metric-num text-sm leading-none text-foreground">
						{formatCurrency(cashSpring.current)}
					</span>
					{#if billAtRisk}
						<span
							class="metric-num bg-system-red px-1 py-0.5 text-[9px] leading-none text-white uppercase"
						>
							-${nextBillPreview.amount}
						</span>
					{/if}
				</button>

				<button
					type="button"
					aria-expanded={mobileHudExpanded}
					aria-label="Toggle story goals, bill countdown, and weather details"
					onclick={() => (mobileHudExpanded = !mobileHudExpanded)}
					class={cn(
						'metric-num flex min-h-7 items-center gap-1 border border-border/80 px-1.5 py-0.5 text-[10px] leading-none',
						mobileHudExpanded ? 'bg-primary text-white' : 'bg-secondary/80 text-foreground'
					)}
				>
					<PixelIcon
						name="trophy"
						class={cn('size-3 shrink-0', mobileHudExpanded ? 'text-white' : 'text-primary')}
					/>
					{storyProgress.completedCount}/{storyProgress.totalCount}
				</button>
			</div>
		</div>

		<!-- Row 2 (Ultra-Compact 22px Strip): 4 Clean High-Contrast Horizontal Stat Meters -->
		<button
			type="button"
			onclick={() => openPhone('health')}
			aria-label={`Health ${vitalitySpring.current.toFixed(0)}, Energy ${energySpring.current.toFixed(0)}, Stress ${stressSpring.current.toFixed(0)}, Routine ${game.routineMinutes} of ${game.frictionTolerance} minutes. Tap for full stats.`}
			class="grid grid-cols-4 gap-2 text-left"
		>
			<!-- Health -->
			<div class="flex flex-col gap-0.5">
				<div class="flex items-center justify-between gap-1">
					<PixelIcon
						name="heart-solid"
						class={cn(
							'size-3 shrink-0',
							game.vitality < 30
								? 'text-system-red'
								: game.vitality < 50
									? 'text-system-orange'
									: 'text-system-green'
						)}
					/>
					<span class="metric-num text-[11px] leading-none text-foreground">
						{vitalitySpring.current.toFixed(0)}
					</span>
				</div>
				<div class="h-1 w-full bg-secondary">
					<div
						class={cn(
							'h-full transition-all duration-200',
							game.vitality < 30
								? 'bg-system-red'
								: game.vitality < 50
									? 'bg-system-orange'
									: 'bg-system-green'
						)}
						style={`width: ${Math.max(0, Math.min(100, vitalitySpring.current))}%`}
					></div>
				</div>
			</div>

			<!-- Energy -->
			<div class="flex flex-col gap-0.5">
				<div class="flex items-center justify-between gap-1">
					<PixelIcon
						name="zap-solid"
						class={cn(
							'size-3 shrink-0',
							game.energy < 25
								? 'text-system-red'
								: game.energy < 45
									? 'text-system-orange'
									: 'text-primary'
						)}
					/>
					<span class="metric-num text-[11px] leading-none text-foreground">
						{energySpring.current.toFixed(0)}
					</span>
				</div>
				<div class="h-1 w-full bg-secondary">
					<div
						class={cn(
							'h-full transition-all duration-200',
							game.energy < 25
								? 'bg-system-red'
								: game.energy < 45
									? 'bg-system-orange'
									: 'bg-primary'
						)}
						style={`width: ${Math.max(0, Math.min(100, energySpring.current))}%`}
					></div>
				</div>
			</div>

			<!-- Stress -->
			<div class="flex flex-col gap-0.5">
				<div class="flex items-center justify-between gap-1">
					<PixelIcon
						name="fire-solid"
						class={cn(
							'size-3 shrink-0',
							game.stress >= 65
								? 'text-system-red'
								: game.stress >= 35
									? 'text-system-orange'
									: 'text-system-green'
						)}
					/>
					<span class="metric-num text-[11px] leading-none text-foreground">
						{stressSpring.current.toFixed(0)}
					</span>
				</div>
				<div class="h-1 w-full bg-secondary">
					<div
						class={cn(
							'h-full transition-all duration-200',
							game.stress >= 65
								? 'bg-system-red'
								: game.stress >= 35
									? 'bg-system-orange'
									: 'bg-system-green'
						)}
						style={`width: ${Math.max(0, Math.min(100, stressSpring.current))}%`}
					></div>
				</div>
			</div>

			<!-- Routine -->
			<div class="flex flex-col gap-0.5">
				<div class="flex items-center justify-between gap-1">
					<PixelIcon
						name="clock-solid"
						class={cn(
							'size-3 shrink-0',
							isOverloaded
								? 'text-system-red'
								: game.routineMinutes > game.frictionTolerance * 0.75
									? 'text-system-orange'
									: 'text-primary'
						)}
					/>
					<span class="metric-num truncate text-[10px] leading-none text-foreground">
						{game.routineMinutes}/{game.frictionTolerance}m
					</span>
				</div>
				<div class="h-1 w-full bg-secondary">
					<div
						class={cn(
							'h-full transition-all duration-200',
							isOverloaded
								? 'bg-system-red'
								: game.routineMinutes > game.frictionTolerance * 0.75
									? 'bg-system-orange'
									: 'bg-primary'
						)}
						style={`width: ${Math.max(0, Math.min(100, (game.routineMinutes / Math.max(1, game.frictionTolerance)) * 100))}%`}
					></div>
				</div>
			</div>
		</button>

		<!-- Optional On-Demand Details Strip (Collapsed by Default = Maximum 3D Room Space!) -->
		{#if mobileHudExpanded}
			<div class="flex flex-col gap-1.5 border-t border-border/50 pt-1.5 text-[11px]">
				<div class="flex items-center justify-between gap-2">
					<button
						type="button"
						onclick={() => {
							mobileHudExpanded = false;
							storyIntroOpen = true;
						}}
						class="metric-num flex items-center gap-1.5 text-foreground"
					>
						<PixelIcon name="trophy" class="size-3.5 text-primary" />
						<span>
							Act {storyProgress.act.num} · {storyProgress.completedCount}/{storyProgress.totalCount}
							Goals
						</span>
						<span class="text-muted-foreground">· Bio {(game.bioAge ?? 30).toFixed(1)}y</span>
					</button>
					<span class="text-primary">
						{game.projectShipped ? 'Shipped ★' : `${projectPct}%`}
					</span>
				</div>
				<div class="flex items-center justify-between gap-2 text-muted-foreground">
					<span>
						{nextBillPreview.label}: <span class="text-system-red">-${nextBillPreview.amount}</span>
						in {nextBillPreview.days}d
					</span>
					<span class="truncate">
						{timeWindow.short} ({timeWindow.hint})
					</span>
				</div>
				{#if game.debt > 0}
					<div class="flex items-center justify-between gap-2">
						<span class="metric-num text-system-red">
							Debt: -{formatCurrency(debtSpring.current)}
						</span>
						<button
							type="button"
							disabled={busyAction !== null || game.cash < 10}
							onclick={() => handlePayDebt(Math.min(game.cash, game.debt))}
							class="pixel-btn-paylater px-2 py-0.5 text-[10px] font-bold uppercase disabled:opacity-45"
						>
							Clear Debt
						</button>
					</div>
				{/if}
			</div>
		{/if}

		{#if errorText}
			<div role="alert" class="pixel-btn-red px-2 py-1 text-[11px]">
				{errorText}
			</div>
		{/if}
	</header>

	<!-- TOP-LEFT HUD (Desktop & Tablet): TWO PIXEL-ALIGNED 268px MODULAR HUD CARDS -->
	<div class="absolute top-4 left-4 z-20 hidden w-[268px] flex-col gap-2 sm:flex">
		<!-- CARD 1: CLOCK, HOURS LEFT, WEATHER BONUS & END DAY -->
		<div class="pixel-panel flex flex-col">
			<!-- Top Row: Time + Date (Left) · Hours left today (Right) -->
			<div class="flex items-center justify-between gap-2 px-3 py-2">
				<div class="flex items-center gap-2">
					<PixelIcon
						name={isNightClock ? 'moon' : 'sun'}
						class={cn('size-4 shrink-0', isNightClock ? 'text-primary' : 'text-foreground')}
					/>
					<div class="flex flex-col gap-0.5">
						<span class="metric-num text-xl leading-none text-foreground">
							{currentClock}
						</span>
						<span class="metric-num text-[10px] leading-none text-muted-foreground uppercase">
							{iosWeekdayShort} · Day {game.day}
						</span>
					</div>
				</div>

				<!-- Turn-based day: hours remain until midnight; every action spends some -->
				<span
					title="The clock only moves when you act. Each action spends hours."
					class={cn(
						'metric-num border border-border px-1.5 py-1 text-[10px] uppercase',
						hoursLeft <= 3 ? 'bg-system-red text-white' : 'bg-secondary/70 text-foreground'
					)}
				>
					{hoursLeft}h left
				</span>
			</div>

			<!-- Condition Strip: Weather + High-Contrast Active Window Bonus -->
			<div
				title={`${weatherMeta.label}: ${weatherMeta.buffNote} · ${timeWindow.note}`}
				class="flex items-center justify-between gap-2 border-t border-border/45 px-3 py-1.5 text-[10px]"
			>
				<span class="flex items-center gap-1.5 text-muted-foreground">
					<PixelIcon
						name={currentWeather === 'rainy' || currentWeather === 'cloudy' ? 'cloud' : 'sun'}
						class="size-3.5 shrink-0 text-primary"
					/>
					<span class="uppercase">{weatherMeta.label}</span>
				</span>
				<span
					class={cn(
						'metric-num px-1.5 py-0.5 text-[9px] uppercase',
						timeWindow.id === 'latenight'
							? 'bg-system-red/20 text-system-red'
							: 'bg-primary/15 text-primary dark:bg-primary/25 dark:text-[#60a5fa]'
					)}
				>
					{timeWindow.hint}
				</span>
			</div>

			<!-- Focused Action Footer: one primary End Day / Sleep action -->
			<div class="grid grid-cols-1 gap-1.5 px-2.5 pt-1 pb-2">
				{#if currentHour >= 19}
					<button
						type="button"
						disabled={busyAction !== null}
						title={currentHour < 23
							? 'Sleep early for -0.25y Deep Sleep Bio-Age bonus!'
							: 'Sleep to start tomorrow'}
						onclick={() => handleSleepNight()}
						class="pixel-btn-blue metric-num flex min-h-8 items-center justify-center gap-1.5 px-2 text-[10px] uppercase disabled:opacity-45"
					>
						<PixelIcon name="moon" class="size-3.5" />
						{currentHour < 23 ? 'Sleep -0.25y' : 'Sleep'}
					</button>
				{:else}
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => handleFastForward(1)}
						class="pixel-btn-blue metric-num flex min-h-8 items-center justify-center gap-1 px-2 text-[11px] uppercase disabled:opacity-45"
					>
						{#if busyAction === 'ff:1'}
							<Spinner class="size-3" />
						{/if}
						Next Day
					</button>
				{/if}
			</div>
		</div>

		<!-- CARD 2: UNIFIED STORY ACT, VISUAL GOAL PIPS, BIO-AGE & MILESTONE STATUS -->
		<div class="pixel-panel flex flex-col">
			<button
				type="button"
				onclick={() => (storyIntroOpen = true)}
				class="flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-secondary/45"
			>
				<div class="flex flex-col gap-1">
					<div class="flex items-center gap-1.5 text-[11px] text-foreground uppercase">
						<PixelIcon name="trophy" class="size-3.5 shrink-0 text-primary" />
						<span>Act {storyProgress.act.num}</span>
						{#if (game.flowStreak ?? 0) >= 2}
							<span
								class="metric-num bg-primary/15 px-1 text-[9px] text-primary dark:bg-primary/25 dark:text-[#60a5fa]"
							>
								Flow {game.flowStreak}d★
							</span>
						{/if}
					</div>
					<!-- Crisp Visual Goal Pips -->
					<div class="flex items-center gap-1.5">
						<div class="flex items-center gap-1" aria-hidden="true">
							{#each storyProgress.items as item (item.id)}
								<span
									class={cn(
										'block size-2 border',
										item.done ? 'border-system-green bg-system-green' : 'border-border bg-secondary'
									)}
								></span>
							{/each}
						</div>
						<span class="metric-num text-[10px] text-muted-foreground uppercase">
							{storyProgress.completedCount}/{storyProgress.totalCount} Goals
						</span>
					</div>
				</div>

				<!-- Color-Coded Bio-Age Pill -->
				<div class="flex flex-col items-end gap-0.5">
					<span class="text-[9px] text-muted-foreground uppercase">Bio Age</span>
					<span
						class={cn(
							'metric-num text-xs leading-none',
							(game.bioAge ?? 30) < 30
								? 'text-system-green'
								: (game.bioAge ?? 30) >= 32
									? 'text-system-red'
									: 'text-foreground'
						)}
					>
						{(game.bioAge ?? 30).toFixed(1)}y
					</span>
				</div>
			</button>

			<!-- Project Milestone Footer (Compact Passive Badge Once Shipped!) -->
			<button
				type="button"
				onclick={() => openPhone('work')}
				title={`Work Desk & Gigs build ${storyProgress.story.projectName} (+$${storyProgress.story.projectPassivePay}/day passive income when shipped)`}
				class="flex flex-col gap-1 border-t border-border/45 px-3 py-1.5 text-left transition-colors hover:bg-secondary/45"
			>
				{#if game.projectShipped}
					<div class="flex items-center justify-between gap-2 text-[10px]">
						<span class="flex min-w-0 items-center gap-1.5 text-foreground">
							<PixelIcon name="check" class="size-3 shrink-0 text-system-green" />
							<span class="truncate uppercase">{storyProgress.story.projectName}</span>
						</span>
						<span class="metric-num shrink-0 text-system-green uppercase">
							+${storyProgress.story.projectPassivePay}/d
						</span>
					</div>
				{:else}
					<div class="metric-num flex items-center justify-between gap-2 text-[10px] uppercase">
						<span class="truncate text-muted-foreground">{storyProgress.story.projectName}</span>
						<span class="shrink-0 text-primary">{projectPct}%</span>
					</div>
					<div class="h-1.5 w-full bg-secondary">
						<div
							class="h-full bg-primary transition-all duration-300"
							style={`width: ${projectPct}%`}
						></div>
					</div>
				{/if}
			</button>
		</div>

		<!-- Dismissible Day 1 Quick-Start Mini-Checklist -->
		{#if game.day === 1 && !day1GuideDismissed && !storyIntroOpen && game.status === 'active'}
			<div class="pixel-panel flex flex-col gap-2 p-3">
				<div class="flex items-center justify-between gap-2">
					<span class="flex items-center gap-1.5 text-[10px] text-primary uppercase">
						<PixelIcon name="sparkles" class="size-3.5" />
						Day 1 Checklist
					</span>
					<button
						type="button"
						aria-label="Dismiss Day 1 checklist"
						onclick={() => (day1GuideDismissed = true)}
						class="pixel-btn flex size-6 items-center justify-center text-muted-foreground hover:text-foreground"
					>
						<PixelIcon name="close" class="size-3" />
					</button>
				</div>
				<div class="flex flex-col gap-1 text-[11px]">
					<button
						type="button"
						onclick={() => handleQuickRoomAction('desk')}
						class="flex items-center justify-between gap-2 px-1.5 py-1 text-left transition-colors hover:bg-secondary/60"
					>
						<span
							class={cn(
								'flex items-center gap-2',
								day1Worked && 'text-muted-foreground line-through'
							)}
						>
							<PixelIcon
								name={day1Worked ? 'check' : 'laptop'}
								class={cn('size-3 shrink-0', day1Worked ? 'text-system-green' : 'text-primary')}
							/>
							Work Desk or Gig
						</span>
						{#if !day1Worked}
							<span class="text-[9px] text-primary uppercase">Go</span>
						{/if}
					</button>
					<button
						type="button"
						onclick={() => openPhone('messages')}
						class="flex items-center justify-between gap-2 px-1.5 py-1 text-left transition-colors hover:bg-secondary/60"
					>
						<span
							class={cn(
								'flex items-center gap-2',
								day1CheckedChat && 'text-muted-foreground line-through'
							)}
						>
							<PixelIcon
								name={day1CheckedChat ? 'check' : 'smartphone'}
								class={cn(
									'size-3 shrink-0',
									day1CheckedChat ? 'text-system-green' : 'text-primary'
								)}
							/>
							Check Phone Chats
						</span>
						{#if !day1CheckedChat}
							<span class="metric-num bg-system-red px-1.5 text-[9px] text-white">
								{unreadChats}
							</span>
						{/if}
					</button>
					<button
						type="button"
						onclick={() => handleSleepNight()}
						class="flex items-center justify-between gap-2 px-1.5 py-1 text-left transition-colors hover:bg-secondary/60"
					>
						<span class="flex items-center gap-2">
							<PixelIcon name="moon" class="size-3 shrink-0 text-primary" />
							Sleep before 23:00
						</span>
						<span class="text-[9px] text-system-green uppercase">-0.25y</span>
					</button>
				</div>
			</div>
		{/if}

		<!-- Breaking Market News Alert Chip (Clickable to Trade) -->
		{#if game.lastMarketNews}
			<button
				type="button"
				onclick={() => openPhone('invest')}
				class="pixel-panel flex max-w-[235px] items-center gap-1.5 px-2 py-1 text-left text-[10px] sm:max-w-[280px]"
			>
				<PixelIcon name="trending-up" class="size-3.5 shrink-0 text-primary" />
				<span class="min-w-0 truncate text-foreground">
					{game.lastMarketNews.assetId}
					<span
						class={cn(
							'metric-num font-bold',
							game.lastMarketNews.impactPct >= 0 ? 'text-system-green' : 'text-system-red'
						)}
					>
						{game.lastMarketNews.impactPct >= 0 ? '+' : ''}{Math.round(
							game.lastMarketNews.impactPct * 100
						)}%
					</span>
					· {game.lastMarketNews.headline}
				</span>
			</button>
		{/if}

		{#if errorText}
			<div role="alert" class="pixel-btn-red px-2 py-1 text-[11px]">
				{errorText}
			</div>
		{/if}
	</div>

	<!-- TOP-RIGHT CORNER HUD (Desktop & Tablet): SPACIOUS STAT RINGS + CLEAR WALLET & BILL ACTION -->
	<aside
		aria-label="Character levels"
		class="absolute top-5 right-5 z-20 hidden flex-col items-end gap-3 sm:flex"
	>
		<button
			type="button"
			onclick={() => openPhone('health')}
			aria-label="Open detailed biometrics and story goals"
			class="flex items-start gap-4 text-left transition-transform hover:scale-[1.02]"
		>
			<StatRing
				value={vitalitySpring.current}
				label="Health"
				shortLabel="Health"
				displayValue={vitalitySpring.current.toFixed(0)}
				icon="heart-solid"
				tone={game.vitality < 30 ? 'destructive' : game.vitality < 50 ? 'warning' : 'success'}
				onDarkBackdrop={hudOnDarkBackdrop}
			/>

			<StatRing
				value={energySpring.current}
				label="Energy"
				shortLabel="Energy"
				displayValue={energySpring.current.toFixed(0)}
				icon="zap-solid"
				tone={game.energy < 25 ? 'destructive' : game.energy < 45 ? 'warning' : 'info'}
				onDarkBackdrop={hudOnDarkBackdrop}
			/>

			<StatRing
				value={stressSpring.current}
				label="Stress"
				shortLabel="Stress"
				displayValue={stressSpring.current.toFixed(0)}
				icon="fire-solid"
				tone={game.stress >= 65 ? 'destructive' : game.stress >= 35 ? 'warning' : 'success'}
				onDarkBackdrop={hudOnDarkBackdrop}
			/>

			<StatRing
				value={Math.min(game.frictionTolerance, game.routineMinutes)}
				max={game.frictionTolerance}
				label="Daily Routine Time"
				shortLabel="Routine"
				displayValue={`${game.routineMinutes}/${game.frictionTolerance}m`}
				icon="clock-solid"
				tone={isOverloaded
					? 'destructive'
					: game.routineMinutes > game.frictionTolerance * 0.75
						? 'warning'
						: 'info'}
				onDarkBackdrop={hudOnDarkBackdrop}
			/>
		</button>

		<!-- Wallet & Upcoming Bill Block -->
		<div class="flex flex-col items-end gap-1.5">
			<div
				class={cn(
					'flex items-center gap-2',
					hudOnDarkBackdrop ? 'hud-float-dark' : 'hud-float-light'
				)}
			>
				<PixelIcon name="coins" class="size-5 shrink-0 text-primary" />
				<span class="metric-num text-2xl leading-none tracking-tight">
					{formatCurrency(cashSpring.current)}
				</span>
			</div>

			<!-- Clear Separation Between Bill Info & Interactive Earn CTA -->
			<div class="flex items-center gap-2">
				<span
					class={cn(
						'metric-num text-[11px]',
						billAtRisk
							? 'text-system-red'
							: hudOnDarkBackdrop
								? 'hud-float-dark'
								: 'hud-float-light'
					)}
				>
					{#if billAtRisk}
						{nextBillPreview.label} due tomorrow (-${nextBillPreview.amount}) · short ${billShortfall.toFixed(
							0
						)}
					{:else}
						<span class="opacity-60">
							Next bill -${nextBillPreview.amount}
							{billDueSoon ? 'tomorrow' : `in ${nextBillPreview.days}d`}
						</span>
						<span class="text-system-green opacity-80">✓</span>
					{/if}
				</span>
				{#if billAtRisk}
					<button
						type="button"
						onclick={() => openPhone('work')}
						class="pixel-btn-red flex min-h-7 items-center gap-1 px-2 py-0.5 text-[10px] uppercase"
					>
						Earn
					</button>
				{/if}
			</div>

			{#if portfolioSummary.holdingCount > 0}
				<button
					type="button"
					onclick={() => openPhone('invest')}
					class={cn(
						'metric-num flex items-center gap-1.5 text-[11px] transition-opacity hover:opacity-80',
						hudOnDarkBackdrop ? 'hud-float-dark' : 'hud-float-light'
					)}
				>
					<PixelIcon name="trending-up" class="size-3.5 text-primary" />
					<span>Portfolio {formatCurrency(portfolioSummary.totalValue)}</span>
					<span
						class={cn(
							portfolioSummary.unrealizedPnl >= 0 ? 'text-system-green' : 'text-system-red'
						)}
					>
						({portfolioSummary.unrealizedPnl >= 0 ? '+' : '-'}${Math.abs(
							portfolioSummary.unrealizedPnl
						).toFixed(0)})
					</span>
				</button>
			{/if}

			{#if game.debt > 0}
				<div class="flex items-center gap-1.5 pt-0.5">
					<span
						class={cn(
							'metric-num text-[11px] text-system-red',
							hudOnDarkBackdrop ? 'hud-float-dark' : 'hud-float-light'
						)}
					>
						Debt -{formatCurrency(debtSpring.current)}
					</span>
					<button
						type="button"
						disabled={busyAction !== null || game.cash < 10}
						onclick={() => handlePayDebt(Math.min(50, game.cash, game.debt))}
						class="pixel-btn min-h-7 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
					>
						Pay $50
					</button>
					<button
						type="button"
						disabled={busyAction !== null || game.cash < 10}
						onclick={() => handlePayDebt(Math.min(game.cash, game.debt))}
						class="pixel-btn-paylater min-h-7 px-2 py-0.5 text-[10px] font-bold uppercase disabled:opacity-40"
					>
						Clear
					</button>
				</div>
			{/if}
		</div>
	</aside>

	<!-- CENTER OVERLAY: EPHEMERAL PIXEL THOUGHT CLOUD (DISAPPEARS WITH TIME) & DELTA POPUPS -->
	<main
		class="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between pt-20 pb-28 sm:pt-14 sm:pb-6"
	>
		<!-- Flat Organic Pixel Thought Cloud (Distinct from Interactive Buttons!) -->
		<div class="flex min-h-14 flex-col items-center gap-1.5 px-3">
			<!-- Screen-reader announcement of the avatar's thoughts (visual cloud below is decorative) -->
			<p class="sr-only" role="status" aria-live="polite">{reactionThought ?? ''}</p>
			{#if reactionThought}
				<div
					class="flex animate-in flex-col items-center duration-150 fade-in-0 zoom-in-95"
					aria-hidden="true"
				>
					<div
						class="pixel-thought pointer-events-none relative max-w-[285px] px-3.5 py-2 text-center text-[11px] leading-relaxed italic sm:max-w-[340px] sm:text-xs"
					>
						{reactionThought}
					</div>
					<!-- Soft Monochrome Descending Thought Puffs Pointing Down to Avatar -->
					<div class="mt-1 flex flex-col items-center gap-1" aria-hidden="true">
						<span
							class="block size-2 border border-zinc-500/80 bg-white/95 dark:border-zinc-500 dark:bg-[#1c1c24]/95"
						></span>
						<span
							class="ml-2.5 block size-1.5 border border-zinc-500/80 bg-white/95 dark:border-zinc-500 dark:bg-[#1c1c24]/95"
						></span>
					</div>
				</div>
			{/if}

			{#if game.status !== 'active' && !endingDialogOpen}
				<button
					type="button"
					onclick={() => (endingDialogOpen = true)}
					class={cn(
						'pointer-events-auto flex items-center gap-2 px-3 py-1 text-xs uppercase',
						game.status === 'enlightened' ? 'pixel-btn-green' : 'pixel-btn-red'
					)}
				>
					<PixelIcon name="trophy" class="size-3.5" />
					{game.status === 'enlightened'
						? 'Story Complete · View Ending'
						: 'Run Ended · View Epilogue'}
				</button>
			{/if}
		</div>

		<!-- Floating Stat Delta Popups (anchored right of center avatar) -->
		<div
			class="pointer-events-none absolute top-[30%] left-[calc(50%+4.5rem)] flex flex-col gap-1.5 sm:left-[calc(50%+8.5rem)]"
		>
			{#each popups as p (p.id)}
				<div
					class={cn(
						'animate-float-delta pixel-panel metric-num px-2 py-0.5 text-xs whitespace-nowrap',
						p.tone === 'good'
							? 'text-system-green'
							: p.tone === 'bad'
								? 'text-system-red'
								: 'text-foreground'
					)}
				>
					{p.text}
				</div>
			{/each}
		</div>

		<!-- Hover Interaction Prompt for Clickable 3D Room Objects -->
		{#if hoveredRoomMeta}
			<div class="pixel-panel mb-2 hidden items-center gap-2 px-3 py-1 text-xs sm:flex">
				<span class="text-foreground uppercase">
					{hoveredRoomMeta.name}
				</span>
				<span class="text-muted-foreground">·</span>
				<span class="text-foreground">{hoveredRoomMeta.actionLabel}</span>
				<span class="metric-num text-muted-foreground">
					{hoveredRoomMeta.effectSummary}
				</span>
				<span class="metric-num text-[11px] text-primary">
					{#if hoveredRoomMeta.id === 'shelf'}
						({nonStarterCount}/{game.maxSlots} slots)
					{:else if hoveredRoomMeta.id === 'mirror'}
						(Wardrobe)
					{:else}
						({hoveredRoomRemaining}/{hoveredRoomMeta.maxUsesPerDay})
					{/if}
				</span>
				{#if hoveredRoomBuff}
					<span class="metric-num bg-primary px-1.5 py-0.5 text-[10px] text-white uppercase">
						{hoveredRoomBuff}
					</span>
				{/if}
			</div>
		{:else}
			<span class="sr-only">
				Tap or click furniture or the stack cupboard in your 3D room to interact.
			</span>
		{/if}
	</main>

	<!-- BOTTOM-LEFT (Desktop & Tablet): STACKED NOTIFICATION TOAST DECK -->
	{#if orderedToasts.length > 0}
		<div
			class="absolute bottom-3.5 left-3.5 z-20 hidden w-[min(360px,calc(100vw-2rem))] flex-col gap-1.5 sm:flex lg:w-[380px]"
		>
			<div class="flex items-center justify-between px-0.5 text-[10px] uppercase">
				<div class="flex items-center gap-1">
					<button
						type="button"
						onclick={() => (toastExpanded = !toastExpanded)}
						class="pixel-btn metric-num flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase"
					>
						{orderedToasts.length}
						{orderedToasts.length === 1 ? 'Alert' : 'Alerts'}
						{#if orderedToasts.length > 1}
							<span class="text-primary">· {toastExpanded ? 'Stack' : 'Expand'}</span>
						{/if}
					</button>
				</div>
				{#if orderedToasts.length > 1 && !toastExpanded}
					<button
						type="button"
						onclick={() => (toastCursor = (toastCursor + 1) % feed.length)}
						class="pixel-btn flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase"
					>
						Next
						<PixelIcon name="chevron-right" class="size-3" />
					</button>
				{/if}
			</div>

			<div>
				{#if toastExpanded}
					<!-- Expanded Toast Stack (Up to 3 Live Notifications) -->
					<div class="flex max-h-[54dvh] flex-col gap-2 overflow-y-auto pr-0.5">
						{#each orderedToasts.slice(0, 3) as toastCard (toastCard.id)}
							<FluidNotificationCard
								card={toastCard}
								canAffordCash={toastCard.upfrontCost <= 0 || game.cash >= toastCard.upfrontCost}
								{busyAction}
								bsImmunity={game.bsImmunity ?? 0}
								hardcoreMode={Boolean(game.hardcoreMode)}
								onDecide={handleDecision}
								onInspect={handleInspectToast}
							/>
						{/each}
					</div>
				{:else if activeToast}
					<!-- Stacked Toast Deck with Peeking Cards Behind -->
					<div class="relative pt-4">
						{#if orderedToasts[2]}
							<button
								type="button"
								aria-label="Expand notification stack"
								onclick={() => (toastExpanded = true)}
								class="pixel-panel absolute inset-x-4 top-0 flex h-12 items-center gap-2 px-2.5 opacity-60 transition-transform hover:-translate-y-0.5"
							>
								<SenderAvatar
									platform={orderedToasts[2].platform}
									handle={orderedToasts[2].handle}
									class="size-6 sm:size-6"
								/>
								<span class="truncate text-[10px] text-muted-foreground">
									{orderedToasts[2].handle}: {orderedToasts[2].title}
								</span>
							</button>
						{/if}
						{#if orderedToasts[1]}
							<button
								type="button"
								aria-label="Expand notification stack"
								onclick={() => (toastExpanded = true)}
								class="pixel-panel absolute inset-x-2 top-2 flex h-12 items-center gap-2 px-2.5 opacity-85 transition-transform hover:-translate-y-0.5"
							>
								<SenderAvatar
									platform={orderedToasts[1].platform}
									handle={orderedToasts[1].handle}
									class="size-6 sm:size-6"
								/>
								<span class="truncate text-[10px] text-foreground">
									{orderedToasts[1].handle}: {orderedToasts[1].title}
								</span>
							</button>
						{/if}
						<div class="relative z-10">
							{#key activeToast.id}
								<FluidNotificationCard
									card={activeToast}
									canAffordCash={activeToast.upfrontCost <= 0 ||
										game.cash >= activeToast.upfrontCost}
									{busyAction}
									bsImmunity={game.bsImmunity ?? 0}
									hardcoreMode={Boolean(game.hardcoreMode)}
									onDecide={handleDecision}
									onInspect={handleInspectToast}
								/>
							{/key}
						</div>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	<!-- BOTTOM-RIGHT (Desktop & Tablet): ROOM QUICK-BAR POPOVER + PHONE BUTTON + COMPACT CONTROLS -->
	<div class="absolute right-3.5 bottom-3.5 z-20 hidden flex-col items-end gap-1.5 sm:flex">
		{#if roomBarOpen}
			<div class="pixel-panel flex flex-wrap items-center justify-end gap-1 p-1.5">
				{#each [{ id: 'bed' as const, label: 'Bed', icon: 'bed' as const }, { id: 'kitchen' as const, label: 'Eat', icon: 'coffee' as const }, { id: 'workout' as const, label: 'Mat', icon: 'zap' as const }, { id: 'desk' as const, label: 'Work', icon: 'laptop' as const }, { id: 'shelf' as const, label: 'Stack', icon: 'archive' as const }, { id: 'poster' as const, label: 'Poster', icon: 'sparkles' as const }, { id: 'mirror' as const, label: 'Look', icon: 'user' as const }] as act (act.id)}
					{@const uses = getRoomUsesLeft(act.id)}
					{@const buff = getRoomBuffBadge(act.id)}
					<button
						type="button"
						disabled={busyAction !== null}
						title={buff ? `${act.label} — Active Bonus: ${buff}` : act.label}
						onclick={() => handleQuickRoomAction(act.id)}
						class={cn(
							'relative flex min-h-8 items-center gap-1 px-2 py-0.5 text-[10px] uppercase disabled:opacity-45',
							buff ? 'pixel-btn-blue' : 'pixel-btn',
							uses && uses.remaining === 0 && 'opacity-55'
						)}
					>
						<PixelIcon
							name={act.icon}
							class={cn('size-3.5', buff ? 'text-white' : 'text-primary')}
						/>
						<span>{act.label}</span>
						{#if uses}
							<span
								class={cn(
									'metric-num text-[9px]',
									buff ? 'text-white/85' : 'text-muted-foreground'
								)}
							>
								{uses.remaining}/{uses.max}
							</span>
						{/if}
						{#if buff}
							<span class="text-[10px] leading-none text-white" aria-hidden="true">★</span>
							<span class="sr-only">bonus active</span>
						{/if}
					</button>
				{/each}
				{#if hasCat}
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => handleQuickRoomAction('pet')}
						class="pixel-btn-paylater flex min-h-8 items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase disabled:opacity-45"
					>
						<PixelIcon name="heart-solid" class="size-3.5" />
						Mochi
					</button>
				{/if}
				<button
					type="button"
					onclick={() => (decorDialogOpen = true)}
					class="pixel-btn flex min-h-8 items-center gap-1 px-2 py-0.5 text-[10px] uppercase"
				>
					<PixelIcon name="sliders" class="size-3.5 text-primary" />
					Decor
				</button>
			</div>
		{/if}

		<div class="flex items-center gap-1.5">
			<button
				type="button"
				aria-expanded={roomBarOpen}
				onclick={() => (roomBarOpen = !roomBarOpen)}
				class={cn(
					'flex min-h-10 items-center gap-1.5 px-2.5 py-1.5 text-xs uppercase',
					roomBarOpen ? 'pixel-btn-ink' : 'pixel-btn'
				)}
			>
				<PixelIcon name="home" class="size-4" />
				Room
			</button>
			<button
				type="button"
				onclick={() => openPhone(unreadChats > 0 ? 'messages' : 'home')}
				class="pixel-btn-blue relative flex min-h-10 items-center gap-2 px-3.5 py-1.5 text-xs uppercase"
			>
				<PixelIcon name="smartphone" class="size-4" />
				Phone
				{#if unreadChats > 0}
					<span class="metric-num bg-system-red px-1.5 py-0.5 text-[9px] text-white">
						{unreadChats}
					</span>
				{/if}
			</button>
			<button
				type="button"
				aria-label="Keyboard shortcuts"
				title="Keyboard shortcuts (?)"
				onclick={() => (shortcutsOpen = true)}
				class="pixel-btn metric-num flex size-10 items-center justify-center text-xs"
			>
				?
			</button>
			<button
				type="button"
				aria-label={isMusicOn ? 'Pause cozy lo-fi music' : 'Play cozy lo-fi music & rain ambience'}
				title={isMusicOn ? 'Lo-Fi & Rain Ambience: ON (L)' : 'Lo-Fi & Rain Ambience: OFF (L)'}
				onclick={toggleMusic}
				class={cn(
					'flex size-10 items-center justify-center',
					isMusicOn ? 'pixel-btn-blue' : 'pixel-btn'
				)}
			>
				<PixelIcon name="music" class="size-4" />
			</button>
			<button
				type="button"
				aria-label={isMuted ? 'Unmute retro sound effects' : 'Mute retro sound effects'}
				title={isMuted ? 'SFX: Muted (M)' : 'SFX: ON (M)'}
				onclick={toggleMute}
				class="pixel-btn flex size-10 items-center justify-center"
			>
				<PixelIcon name={isMuted ? 'volume-x' : 'volume-2'} class="size-4" />
			</button>
			<button
				type="button"
				aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
				onclick={toggleTheme}
				class="pixel-btn flex size-10 items-center justify-center"
			>
				<PixelIcon name={isDark ? 'sun' : 'moon'} class="size-4" />
			</button>
			<button
				type="button"
				aria-label="Start new run"
				disabled={busyAction !== null}
				onclick={() => onResetRun()}
				class="pixel-btn-red flex min-h-10 items-center gap-1 px-2.5 py-1 text-xs uppercase disabled:opacity-45"
			>
				<PixelIcon name="reload" class="size-3.5" />
				<span class="hidden lg:inline">Reset</span>
			</button>
		</div>
	</div>

	<!-- BOTTOM MOBILE DOCK (<640px): FULL-WIDTH ALERT PILL + CLEAN 4-BUTTON THUMB BAR + SAFE-AREA -->
	<div
		class="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:hidden"
	>
		<!-- Full-Width Mobile Alert Pill (Never Cramped, Easy 48px Tap Target) -->
		{#if !roomBarOpen && !mobileMenuOpen && activeToast}
			<button
				type="button"
				onclick={() => handleInspectToast(activeToast)}
				class="pixel-panel flex min-h-12 w-full items-center gap-2.5 px-3 py-2 text-left"
			>
				<SenderAvatar
					platform={activeToast.platform}
					handle={activeToast.handle}
					class="size-8 shrink-0"
				/>
				<div class="min-w-0 flex-1">
					<div class="flex items-center justify-between gap-2 text-[10px] text-primary uppercase">
						<span class="truncate">{activeToast.handle}</span>
						<span class="metric-num shrink-0">{orderedToasts.length} Alerts · Open</span>
					</div>
					<div class="truncate text-xs text-foreground">{activeToast.title}</div>
				</div>
				<PixelIcon name="chevron-right" class="size-4 shrink-0 text-primary" />
			</button>
		{/if}

		<!-- Room Quick-Actions Popover -->
		{#if roomBarOpen}
			<div class="pixel-panel grid grid-cols-4 gap-1.5 p-2">
				{#each [{ id: 'bed' as const, label: 'Bed', icon: 'bed' as const }, { id: 'kitchen' as const, label: 'Eat', icon: 'coffee' as const }, { id: 'workout' as const, label: 'Mat', icon: 'zap' as const }, { id: 'desk' as const, label: 'Work', icon: 'laptop' as const }, { id: 'shelf' as const, label: 'Stack', icon: 'archive' as const }, { id: 'poster' as const, label: 'Poster', icon: 'sparkles' as const }, { id: 'mirror' as const, label: 'Look', icon: 'user' as const }] as act (act.id)}
					{@const uses = getRoomUsesLeft(act.id)}
					{@const buff = getRoomBuffBadge(act.id)}
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => {
							roomBarOpen = false;
							handleQuickRoomAction(act.id);
						}}
						class={cn(
							'relative flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase',
							buff ? 'pixel-btn-blue' : 'pixel-btn',
							uses && uses.remaining === 0 && 'opacity-55'
						)}
					>
						<PixelIcon name={act.icon} class={cn('size-4', buff ? 'text-white' : 'text-primary')} />
						<span>{act.label}</span>
						{#if uses}
							<span
								class={cn(
									'metric-num text-[9px] leading-none',
									buff ? 'text-white/85' : 'text-muted-foreground'
								)}
							>
								{uses.remaining}/{uses.max}
							</span>
						{/if}
					</button>
				{/each}
				{#if hasCat}
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => {
							roomBarOpen = false;
							handleQuickRoomAction('pet');
						}}
						class="pixel-btn-paylater flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] font-bold uppercase"
					>
						<PixelIcon name="heart-solid" class="size-4" />
						Mochi
					</button>
				{/if}
				<button
					type="button"
					onclick={() => {
						roomBarOpen = false;
						decorDialogOpen = true;
					}}
					class="pixel-btn flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase"
				>
					<PixelIcon name="sliders" class="size-4 text-primary" />
					Decor
				</button>
			</div>
		{/if}

		<!-- Secondary Settings & Skip Popover (Keeps Destructive Reset Out of Primary Thumb Bar!) -->
		{#if mobileMenuOpen}
			<div class="pixel-panel flex flex-col gap-2 p-2.5">
				<div class="grid grid-cols-3 gap-1.5">
					<button
						type="button"
						onclick={toggleMusic}
						class={cn(
							'flex min-h-11 items-center justify-center gap-1.5 text-[10px] uppercase',
							isMusicOn ? 'pixel-btn-blue' : 'pixel-btn'
						)}
					>
						<PixelIcon name="music" class="size-3.5" />
						Lo-Fi
					</button>
					<button
						type="button"
						onclick={toggleMute}
						class="pixel-btn flex min-h-11 items-center justify-center gap-1.5 text-[10px] uppercase"
					>
						<PixelIcon name={isMuted ? 'volume-x' : 'volume-2'} class="size-3.5" />
						{isMuted ? 'Muted' : 'SFX'}
					</button>
					<button
						type="button"
						onclick={toggleTheme}
						class="pixel-btn flex min-h-11 items-center justify-center gap-1.5 text-[10px] uppercase"
					>
						<PixelIcon name={isDark ? 'sun' : 'moon'} class="size-3.5" />
						{isDark ? 'Light' : 'Dark'}
					</button>
				</div>
				<div class="grid grid-cols-1 gap-1.5">
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => {
							mobileMenuOpen = false;
							onResetRun();
						}}
						class="pixel-btn-red flex min-h-11 items-center justify-center gap-1.5 text-[11px] uppercase disabled:opacity-45"
					>
						<PixelIcon name="reload" class="size-3.5" />
						New Run
					</button>
				</div>
			</div>
		{/if}

		<!-- Primary 4-Button Accessible Thumb Dock (All Targets >= 48px) -->
		<nav aria-label="Mobile game actions" class="grid grid-cols-4 gap-2">
			<button
				type="button"
				onclick={() => {
					mobileMenuOpen = false;
					roomBarOpen = !roomBarOpen;
				}}
				class={cn(
					'flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase',
					roomBarOpen ? 'pixel-btn-ink' : 'pixel-btn'
				)}
			>
				<PixelIcon name="home" class="size-4" />
				Room
			</button>

			<button
				type="button"
				onclick={() => {
					roomBarOpen = false;
					mobileMenuOpen = false;
					openPhone(unreadChats > 0 ? 'messages' : 'home');
				}}
				class="pixel-btn-blue relative flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase"
			>
				<PixelIcon name="smartphone" class="size-4" />
				Phone
				{#if unreadChats > 0}
					<span
						class="metric-num absolute top-1 right-1 bg-system-red px-1 text-[9px] leading-tight text-white"
					>
						{unreadChats}
					</span>
				{/if}
			</button>

			{#if currentHour >= 19}
				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => {
						roomBarOpen = false;
						mobileMenuOpen = false;
						handleSleepNight();
					}}
					class="pixel-btn-blue metric-num flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase disabled:opacity-45"
				>
					<PixelIcon name="moon" class="size-4" />
					Sleep
				</button>
			{:else}
				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => {
						roomBarOpen = false;
						mobileMenuOpen = false;
						handleFastForward(1);
					}}
					class="pixel-btn metric-num flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase disabled:opacity-45"
				>
					{#if busyAction === 'ff:1'}
						<Spinner class="size-4" />
					{:else}
						<PixelIcon name="play" class="size-4 text-primary" />
					{/if}
					Next Day
				</button>
			{/if}

			<button
				type="button"
				aria-label="More options"
				onclick={() => {
					roomBarOpen = false;
					mobileMenuOpen = !mobileMenuOpen;
				}}
				class={cn(
					'flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] uppercase',
					mobileMenuOpen ? 'pixel-btn-ink' : 'pixel-btn'
				)}
			>
				<PixelIcon name="menu" class="size-4" />
				Menu
			</button>
		</nav>
	</div>
</div>

<!-- RETRO PIXEL SMARTPHONE INTERFACE (Work, Shop, Invest, Stats & Log) -->
<PhoneModal
	bind:open={phoneOpen}
	bind:activeTab={phoneTab}
	{game}
	{metaProfile}
	{snapshots}
	{audits}
	{currentClock}
	{dailyRecurringCost}
	{dailyLivingSavings}
	{busyAction}
	{activeSlot}
	{saveSlots}
	onWorkGig={handleWorkGig}
	onShopBuy={handleShopBuy}
	onMarketBuy={handleMarketBuy}
	onMarketSell={handleMarketSell}
	onMarketSellAll={handleMarketSellAll}
	onPayDebt={(amount: number) => handlePayDebt(amount)}
	onNpcAction={handleNpcAction}
	onChatReply={handleChatReply}
	onChatRead={handleChatRead}
	onSwitchSlot={(slot: 1 | 2 | 3) => onSwitchSlot?.(slot)}
	onOpenReceipt={() => (receiptOpen = true)}
/>

<!-- PROTOCOL STACK CUPBOARD DRAWER (Opened by clicking the 3D Cupboard/Shelf in the Room) -->
<Sheet.Root bind:open={routineSheetOpen}>
	<Sheet.Content side="right" class="pixel-panel gap-4 p-5">
		<Sheet.Header class="gap-1.5 p-0 pr-11 text-left">
			<Sheet.Title class="apple-title flex items-center gap-2 leading-tight uppercase">
				<PixelIcon name="archive" class="size-4 shrink-0 text-primary" />
				{roomObjectsMap.shelf.name}
			</Sheet.Title>
			<Sheet.Description class="metric-num text-xs text-muted-foreground">
				{nonStarterCount}/{game.maxSlots} slots · {game.routineMinutes}/{game.frictionTolerance}m/day
				{#if dailyRecurringCost > 0}
					· -${dailyRecurringCost.toFixed(2)}/d
				{/if}
				{#if dailyLivingSavings > 0}
					· +${dailyLivingSavings.toFixed(2)}/d saved
				{/if}
			</Sheet.Description>
		</Sheet.Header>

		<ScrollArea class="min-h-0 flex-1">
			<div class="pixel-inset flex flex-col">
				{#each game.activeHabits as habit, idx (habit.id)}
					{#if idx > 0}
						<Separator />
					{/if}
					<div class="flex items-center justify-between gap-3 p-3">
						<div class="flex min-w-0 items-center gap-3">
							<PixelItemArt
								id={habit.id}
								visualTag={habit.visualTag}
								title={habit.title}
								class="size-11"
							/>
							<div class="min-w-0">
								<div class="truncate text-xs text-foreground">{habit.title}</div>
								<div class="metric-num apple-caption mt-0.5 text-muted-foreground">
									Day {habit.dayAdopted} · {habit.dailyTimeMinutes}m/d
									{#if habit.dailyCost > 0}
										· -${habit.dailyCost.toFixed(2)}/d
									{/if}
									{#if habit.dailyLivingSavings > 0}
										· +${habit.dailyLivingSavings.toFixed(2)}/d saved
									{/if}
								</div>
							</div>
						</div>
						{#if habit.isStarter}
							<span
								class="shrink-0 border border-border/40 px-1.5 py-0.5 text-[9px] text-muted-foreground uppercase"
							>
								Starter
							</span>
						{:else}
							<button
								type="button"
								aria-label={`Remove ${habit.title}`}
								disabled={busyAction !== null}
								onclick={() => handleDropHabit(habit.id)}
								class="pixel-btn-red flex size-8 shrink-0 items-center justify-center disabled:opacity-40"
							>
								<PixelIcon name="close" class="size-3.5" />
							</button>
						{/if}
					</div>
				{/each}
			</div>
		</ScrollArea>
	</Sheet.Content>
</Sheet.Root>

<!-- EXECUTIVE AUDIT SUMMARY MODAL (WITH LIVE TRAJECTORY CHART) -->
<Dialog.Root bind:open={auditDialogOpen}>
	<Dialog.Content class="pixel-panel max-w-xl gap-3 p-4 sm:p-5">
		{#if activeAuditModal}
			<Dialog.Header class="pr-10 text-left">
				<span class="metric-num apple-caption text-muted-foreground uppercase">
					Day {activeAuditModal.dayStart} → Day {activeAuditModal.dayEnd} · {activeAuditModal.verdict}
				</span>
				<Dialog.Title class="apple-title pt-0.5 uppercase">
					{activeAuditModal.headline}
				</Dialog.Title>
			</Dialog.Header>

			<div class="grid grid-cols-3 gap-2">
				<div class="pixel-inset p-2.5">
					<div class="apple-caption text-muted-foreground">Health</div>
					<div class="metric-num mt-0.5 text-sm">
						{formatSigned(activeAuditModal.deltas.vitality)}
					</div>
				</div>
				<div class="pixel-inset p-2.5">
					<div class="apple-caption text-muted-foreground">Stress</div>
					<div
						class={cn(
							'metric-num mt-0.5 text-sm',
							activeAuditModal.deltas.stress > 5 && 'text-system-red'
						)}
					>
						{formatSigned(activeAuditModal.deltas.stress)}
					</div>
				</div>
				<div class="pixel-inset p-2.5">
					<div class="apple-caption text-muted-foreground">Net Worth</div>
					<div
						class={cn(
							'metric-num mt-0.5 text-sm',
							activeAuditModal.deltas.netWorth < 0 && 'text-system-red'
						)}
					>
						{formatSigned(activeAuditModal.deltas.netWorth, '$', 0)}
					</div>
				</div>
			</div>

			<TelemetryChart {snapshots} />

			<ul class="flex flex-col gap-1.5 text-xs leading-relaxed text-foreground">
				{#each activeAuditModal.findings as finding (finding)}
					<li>• {finding}</li>
				{/each}
			</ul>

			<p class="apple-caption text-muted-foreground">{activeAuditModal.lawyerFootnote}</p>

			<Dialog.Footer>
				<button
					type="button"
					onclick={() => (auditDialogOpen = false)}
					class="pixel-btn-green w-full py-2 text-xs uppercase"
				>
					Continue
				</button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- CHAPTER 1: SCENARIO BEGINNING & GOALS MODAL -->
<Dialog.Root
	bind:open={storyIntroOpen}
	onOpenChange={(open) => {
		if (!open && !game.storyIntroSeen) handleBeginStory();
	}}
>
	<Dialog.Content class="pixel-panel max-w-md">
		<Dialog.Header class="pr-10 text-left">
			<span class="text-[10px] text-primary uppercase">{scenarioTitle}</span>
			<Dialog.Title class="apple-title pt-0.5 uppercase">
				{storyProgress.story.chapterTitle}
			</Dialog.Title>
			<Dialog.Description class="pt-1 text-xs leading-relaxed text-foreground">
				{storyProgress.story.introStory}
			</Dialog.Description>
		</Dialog.Header>

		<!-- 3-Act Story Rush Roadmap -->
		<div class="pixel-inset flex flex-col gap-1.5 p-2.5">
			<div class="flex items-center justify-between text-[10px] text-primary uppercase">
				<span>3-Act Sprint · vs {storyProgress.story.rivalHandle}</span>
				<span class="metric-num text-muted-foreground">
					{storyProgress.story.projectName} ({game.projectProgress ?? 0}%)
				</span>
			</div>
			{#each storyProgress.story.acts as actItem (actItem.num)}
				{@const isCurrentAct = actItem.num === storyProgress.act.num}
				{@const isClearedAct = game.day > actItem.targetDay}
				<div
					class={cn(
						'flex items-start justify-between gap-2 text-[11px]',
						isCurrentAct ? 'text-foreground' : 'text-muted-foreground'
					)}
				>
					<span class="min-w-0">
						<strong class={cn(isCurrentAct && 'text-primary', isClearedAct && 'text-system-green')}>
							{actItem.title}:
						</strong>
						{actItem.objective}
					</span>
					<span class="metric-num shrink-0 text-[10px]">D{actItem.targetDay}</span>
				</div>
			{/each}
		</div>

		<!-- Win Conditions Checklist -->
		<div class="pixel-inset flex flex-col gap-1.5 p-3">
			<div class="flex items-center justify-between text-[10px] text-primary uppercase">
				<span>How to Win</span>
				<span class="metric-num text-muted-foreground">
					Before Day {storyProgress.story.deadlineDay}
				</span>
			</div>
			{#each storyProgress.items as goal (goal.id)}
				<div class="flex items-center justify-between gap-2 text-xs">
					<span
						class={cn(
							'flex items-center gap-1.5',
							goal.done ? 'text-system-green' : 'text-foreground'
						)}
					>
						<PixelIcon name={goal.done ? 'check' : 'chevron-right'} class="size-3.5 shrink-0" />
						{goal.label}
					</span>
					<span class="metric-num text-[11px] text-muted-foreground">{goal.currentText}</span>
				</div>
			{/each}
		</div>

		<!-- Room Poster Passive Boost + Lose Conditions -->
		<div class="flex flex-col gap-1.5 text-[11px] text-muted-foreground">
			<div class="flex items-start gap-2">
				<PixelIcon name="sparkles" class="mt-0.5 size-3.5 shrink-0 text-primary" />
				<span>
					<strong class="text-foreground">Wall Poster Boost:</strong>
					{storyProgress.story.poster.title} — {storyProgress.story.poster.buffLabel}
				</span>
			</div>
			<div class="flex items-start gap-2">
				<PixelIcon name="fire-solid" class="mt-0.5 size-3.5 shrink-0 text-system-red" />
				<span>
					<strong class="text-foreground">How You Lose:</strong>
					PayLater debt hits $2,000, Stress hits 95 with Energy ≤ 10, or Day {storyProgress.story
						.deadlineDay} ends without completing your goals.
				</span>
			</div>
		</div>

		<Dialog.Footer>
			<button
				type="button"
				onclick={handleBeginStory}
				class="pixel-btn-blue w-full py-2.5 text-xs uppercase"
			>
				{game.storyIntroSeen ? 'Back to Room' : 'Begin Story'}
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<!-- FINAL WIN / LOSE EPILOGUE MODAL -->
<Dialog.Root bind:open={endingDialogOpen}>
	<Dialog.Content class="pixel-panel max-w-md">
		{@const isWin = game.status === 'enlightened'}
		{@const endTitle =
			game.status === 'enlightened'
				? storyProgress.story.winTitle
				: game.status === 'bankrupt'
					? storyProgress.story.loseBankruptTitle
					: game.status === 'burnout'
						? storyProgress.story.loseBurnoutTitle
						: storyProgress.story.loseDeadlineTitle}
		{@const endEpilogue =
			game.status === 'enlightened'
				? storyProgress.story.winEpilogue
				: game.status === 'bankrupt'
					? storyProgress.story.loseBankruptEpilogue
					: game.status === 'burnout'
						? storyProgress.story.loseBurnoutEpilogue
						: storyProgress.story.loseDeadlineEpilogue}

		<Dialog.Header class="pr-10 text-left">
			<div class="flex items-center gap-2">
				<span
					class={cn(
						'px-2 py-0.5 text-[10px] uppercase',
						isWin ? 'pixel-btn-green' : 'pixel-btn-red'
					)}
				>
					{isWin ? 'You Won' : 'Game Over'}
				</span>
				<span class="metric-num text-[11px] text-muted-foreground uppercase">
					{scenarioTitle} · Day {game.day}
				</span>
			</div>
			<Dialog.Title class="apple-title pt-1 uppercase">{endTitle}</Dialog.Title>
			{#if isWin}
				<div class="mt-1 flex items-center gap-2">
					<span class="bg-primary px-2 py-0.5 text-[10px] text-white uppercase">
						{endingArchetype.title}
					</span>
					{#if game.hardcoreMode}
						<span class="bg-system-red px-2 py-0.5 text-[10px] text-white uppercase">
							HARDCORE
						</span>
					{/if}
				</div>
				<p class="pt-1 text-[11px] text-primary">{endingArchetype.tagline}</p>
			{/if}
			<Dialog.Description class="pt-1 text-xs leading-relaxed text-foreground">
				{endEpilogue}
			</Dialog.Description>
		</Dialog.Header>

		<!-- How you played: your choices quoted back to you -->
		{@const verdict = goalVerdict(game)}
		<section class="pixel-inset space-y-1.5 p-2.5" aria-label="How you played">
			<div class="text-[10px] text-muted-foreground uppercase">How you played</div>
			<ul class="space-y-1 text-[11px] leading-snug text-foreground">
				{#each pathEpilogue(game) as line (line)}
					<li>{line}</li>
				{/each}
			</ul>
			<p class={cn('text-[11px]', verdict.met ? 'text-system-green' : 'text-system-red')}>
				{verdict.text}
			</p>
		</section>

		<!-- Final Scorecard -->
		<div class="grid grid-cols-2 gap-2">
			<div class="pixel-inset p-2.5">
				<div class="text-[10px] text-muted-foreground uppercase">Final Health</div>
				<div class="metric-num mt-0.5 text-base text-foreground">
					{game.vitality.toFixed(0)}/100
				</div>
			</div>
			<div class="pixel-inset p-2.5">
				<div class="text-[10px] text-muted-foreground uppercase">Final Stress</div>
				<div class="metric-num mt-0.5 text-base text-foreground">{game.stress.toFixed(0)}/100</div>
			</div>
			<div class="pixel-inset p-2.5">
				<div class="text-[10px] text-muted-foreground uppercase">Net Worth</div>
				<div
					class={cn(
						'metric-num mt-0.5 text-base',
						storyProgress.netWorth < 0 ? 'text-system-red' : 'text-system-green'
					)}
				>
					{formatCurrency(storyProgress.netWorth)}
				</div>
			</div>
			<div class="pixel-inset p-2.5">
				<div class="text-[10px] text-muted-foreground uppercase">PayLater Debt</div>
				<div class="metric-num mt-0.5 text-base text-foreground">{formatCurrency(game.debt)}</div>
			</div>
		</div>

		<Dialog.Footer class="flex-col gap-2 sm:flex-row">
			<button
				type="button"
				onclick={() => {
					endingDialogOpen = false;
					receiptOpen = true;
				}}
				class="pixel-btn flex w-full items-center justify-center gap-1.5 py-2 text-xs uppercase"
			>
				<PixelIcon name="download" class="size-3.5" />
				Life Receipt
			</button>
			<button
				type="button"
				onclick={() => {
					dismissedVerdictStatus = game.status;
					endingDialogOpen = false;
				}}
				class="pixel-btn w-full py-2 text-xs uppercase"
			>
				Keep Exploring
			</button>
			<button
				type="button"
				onclick={() => onResetRun()}
				class="pixel-btn-blue w-full py-2 text-xs uppercase"
			>
				New Scenario
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<!-- NOTIFICATION / AD DETAIL MODAL (Read More View with Prev/Next/Scroll/Swipe & Full Pixel Product Art) -->
<Dialog.Root bind:open={inspectDialogOpen}>
	<Dialog.Content
		showCloseButton={false}
		class="pixel-panel max-w-md"
		onwheel={handleInspectWheel}
		ontouchstart={handleInspectTouchStart}
		ontouchend={handleInspectTouchEnd}
	>
		{#if inspectedToast}
			{@const canAfford =
				inspectedToast.upfrontCost <= 0 || game.cash >= inspectedToast.upfrontCost}
			{@const showBsXray = (game.bsImmunity ?? 0) >= 40 && inspectedToast.category === 'grift'}

			<!-- Top Navigation & Close Row (Balanced & Consistent With Global Close Button) -->
			<div class="flex items-center justify-between gap-2 border-b border-border/25 pb-2.5">
				<div class="flex items-center gap-1.5">
					{#if orderedToasts.length > 1}
						<button
							type="button"
							onclick={() => stepInspectedToast(-1)}
							class="pixel-btn flex h-8 items-center gap-1 px-2 text-[10px] uppercase"
						>
							<PixelIcon name="chevron-left" class="size-3" />
							Prev
						</button>
						<span class="metric-num px-1 text-[10px] text-muted-foreground uppercase">
							{safeInspectIdx + 1}/{orderedToasts.length}
						</span>
						<button
							type="button"
							onclick={() => stepInspectedToast(1)}
							class="pixel-btn flex h-8 items-center gap-1 px-2 text-[10px] uppercase"
						>
							Next
							<PixelIcon name="chevron-right" class="size-3" />
						</button>
					{:else}
						<span class="metric-num text-[10px] text-muted-foreground uppercase">
							Alert 1 / 1
						</span>
					{/if}
				</div>
				<button
					type="button"
					aria-label="Close message"
					onclick={() => (inspectDialogOpen = false)}
					class="pixel-btn flex size-8 shrink-0 items-center justify-center"
				>
					<PixelIcon name="close" class="size-3.5" />
				</button>
			</div>

			<Dialog.Header class="text-left">
				<div class="flex items-center gap-2.5">
					<SenderAvatar platform={inspectedToast.platform} handle={inspectedToast.handle} />
					<div class="min-w-0">
						<div class="truncate text-xs text-foreground">{inspectedToast.handle}</div>
						<div class="text-[10px] text-muted-foreground uppercase">
							{inspectedToast.platform} · {inspectedToast.timestampLabel}
						</div>
					</div>
				</div>
				<Dialog.Title class="apple-title pt-2">{inspectedToast.title}</Dialog.Title>
			</Dialog.Header>

			<!-- Full-Width Pixel Ad / Product Illustration -->
			<NotificationMedia card={inspectedToast} size="banner" />

			{#if showBsXray}
				<div
					class="flex items-center justify-between gap-2 border-2 border-system-red bg-system-red/10 px-2.5 py-1.5 text-[10px] text-system-red uppercase"
				>
					<span>BS Detector X-Ray · Predatory Grift</span>
					<span class="metric-num">
						{inspectedToast.dailyCost > 0
							? `-$${(inspectedToast.dailyCost * 30).toFixed(0)}/mo drain`
							: 'Placebo Crash after Day 5'}
					</span>
				</div>
			{/if}

			<p class="text-xs leading-relaxed text-foreground">
				{inspectedToast.body}
			</p>

			<!-- Satire Fine Print / Reality Note -->
			<div class="pixel-inset p-2.5 text-[11px] leading-relaxed text-muted-foreground">
				<span class="text-primary uppercase">Reality Check: </span>
				{inspectedToast.satireHook}
			</div>

			<!-- Clear Cost, Daily Burn & Time Breakdown -->
			<div class="grid grid-cols-3 gap-1.5 text-center">
				<div class="pixel-inset p-2">
					<div class="text-[9px] text-muted-foreground uppercase">Upfront</div>
					<div class="metric-num mt-0.5 text-xs text-foreground">
						{inspectedToast.upfrontCost > 0
							? `$${inspectedToast.upfrontCost}`
							: inspectedToast.upfrontCost < 0
								? `+$${Math.abs(inspectedToast.upfrontCost)}`
								: 'FREE'}
					</div>
				</div>
				<div class="pixel-inset p-2">
					<div class="text-[9px] text-muted-foreground uppercase">Daily</div>
					<div class="metric-num mt-0.5 text-xs text-foreground">
						{#if inspectedToast.dailyLivingSavings}
							+${inspectedToast.dailyLivingSavings.toFixed(2)}/d
						{:else if inspectedToast.dailyCost > 0}
							-${inspectedToast.dailyCost.toFixed(2)}/d
						{:else}
							$0/d
						{/if}
					</div>
				</div>
				<div class="pixel-inset p-2">
					<div class="text-[9px] text-muted-foreground uppercase">Time Load</div>
					<div class="metric-num mt-0.5 text-xs text-foreground">
						{inspectedToast.dailyTimeMinutes >= 0 ? '+' : ''}{inspectedToast.dailyTimeMinutes}m/d
					</div>
				</div>
			</div>

			<Dialog.Footer class="flex-wrap gap-1.5 sm:justify-between">
				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => handleInspectDecide(inspectedToast.id, 'dismiss')}
					class="pixel-btn min-h-9 flex-1 px-3 py-1.5 text-xs uppercase disabled:opacity-45"
				>
					Skip
				</button>

				{#if inspectedToast.payLaterEligible && inspectedToast.upfrontCost > 0 && !game.hardcoreMode}
					<button
						type="button"
						disabled={busyAction !== null}
						onclick={() => handleInspectDecide(inspectedToast.id, 'adopt_paylater')}
						class="pixel-btn-paylater metric-num min-h-9 flex-1 px-3 py-1.5 text-[11px] uppercase disabled:opacity-45"
					>
						<span class="font-bold">Pay in 4</span> · ${(inspectedToast.upfrontCost * 0.25).toFixed(
							0
						)}
					</button>
				{/if}

				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => handleInspectDecide(inspectedToast.id, 'adopt')}
					class="pixel-btn-blue min-h-9 flex-1 px-3 py-1.5 text-xs uppercase disabled:opacity-45"
				>
					{inspectedToast.upfrontCost > 0 ? (canAfford ? 'Buy Now' : 'Overdraft') : 'Try It'}
				</button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- MID-STORY PLOT TWIST / LIFE EVENT DILEMMA MODAL -->
<Dialog.Root open={Boolean(game.activeDilemma)}>
	<Dialog.Content showCloseButton={false} class="pixel-panel max-w-md">
		{#if game.activeDilemma}
			{@const dilemma = game.activeDilemma}
			<Dialog.Header class="text-left">
				<div class="flex items-center gap-2.5">
					<SenderAvatar platform={dilemma.platform} handle={dilemma.handle} />
					<div class="min-w-0">
						<span class="text-[10px] text-primary uppercase">
							Day {game.day} · Story Event
						</span>
						<div class="truncate text-xs text-muted-foreground">{dilemma.handle}</div>
					</div>
				</div>
				<Dialog.Title class="apple-title pt-2">{dilemma.title}</Dialog.Title>
				<Dialog.Description class="pt-1 text-xs leading-relaxed text-foreground">
					{dilemma.body}
				</Dialog.Description>
			</Dialog.Header>

			<div class="flex flex-col gap-2">
				{#each dilemma.options as opt, idx (opt.id)}
					<button
						type="button"
						onclick={() => handleDilemmaChoice(opt.id)}
						class={cn(
							'flex flex-col items-start gap-0.5 px-3 py-2 text-left',
							opt.debtDelta && opt.debtDelta > 0
								? 'pixel-btn-paylater'
								: idx === 0
									? 'pixel-btn-blue'
									: 'pixel-btn'
						)}
					>
						<span class="text-xs uppercase">{opt.label}</span>
						<span class="metric-num text-[10px] opacity-85">{opt.effectLabel}</span>
					</button>
				{/each}
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- MID-RUN 3D MIRROR / WARDROBE EDITOR MODAL -->
<Dialog.Root bind:open={mirrorDialogOpen}>
	<Dialog.Content
		class="pixel-panel max-h-[90dvh] max-w-lg grid-cols-[minmax(0,1fr)] overflow-y-auto"
	>
		<Dialog.Header class="pr-10 text-left">
			<Dialog.Title class="apple-title flex items-center gap-2 uppercase">
				<PixelIcon name="user" class="size-4 text-primary" />
				Mirror &amp; Wardrobe
			</Dialog.Title>
			<Dialog.Description>
				Restyle hair, clothes, shoes or mood any time. Free, and it won't reset your run.
			</Dialog.Description>
		</Dialog.Header>

		<div class="flex flex-col gap-3">
			<!-- Your body: changes with workouts and food over the run -->
			<div class="pixel-inset flex flex-col gap-2 p-2.5">
				<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
					<span class="text-[10px] text-muted-foreground uppercase">Your body</span>
					<span class="metric-num text-foreground">{game.avatar.heightCm ?? 175} cm</span>
					<span class="metric-num text-foreground">
						Muscle {(game.avatar.muscle ?? 45).toFixed(1)}
					</span>
					<span class="metric-num text-foreground">
						Body fat {(game.avatar.bodyFat ?? 35).toFixed(1)}
					</span>
				</div>
				<BodyEffects
					heightCm={game.avatar.heightCm}
					muscle={game.avatar.muscle}
					bodyFat={game.avatar.bodyFat}
					roomUpgrades={game.roomUpgrades ?? []}
				/>
				<p class="text-[10px] text-muted-foreground">
					Workouts build muscle and burn fat. Ramen and espresso deliveries add fat; salads and oats
					trim it.
				</p>
			</div>

			<!-- Hair Style -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Hair Style</span>
				<div class="grid grid-cols-5 gap-1">
					{#each HAIR_STYLE_OPTIONS as opt (opt.id)}
						<button
							type="button"
							onclick={() => handleAvatarStylePatch({ hairStyle: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 py-1.5 text-[9px] uppercase',
								game.avatar.hairStyle === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<PixelOptionThumb
								kind="hair"
								value={opt.id}
								skinTone={game.avatar.skinTone}
								hairColor={game.avatar.hairColor}
								class="size-7"
							/>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Hair Color -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Hair Color</span>
				<div class="grid grid-cols-6 gap-1">
					{#each HAIR_COLOR_OPTIONS as opt (opt.id)}
						<button
							type="button"
							title={opt.label}
							aria-label={`Hair color ${opt.label}`}
							aria-pressed={game.avatar.hairColor === opt.id}
							onclick={() => handleAvatarStylePatch({ hairColor: opt.id })}
							class={cn(
								'h-8 border-2',
								game.avatar.hairColor === opt.id
									? 'border-primary ring-2 ring-primary'
									: 'border-border'
							)}
							style={`background:${opt.hex};`}
						></button>
					{/each}
				</div>
			</div>

			<!-- Top -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Top</span>
				<div class="grid grid-cols-5 gap-1">
					{#each TOP_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={game.avatar.outfit === opt.id}
							onclick={() => handleAvatarStylePatch({ outfit: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 py-1.5 text-[9px] leading-tight uppercase',
								game.avatar.outfit === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<PixelOptionThumb
								kind="top"
								value={opt.id}
								skinTone={game.avatar.skinTone}
								class="size-7"
							/>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Bottoms -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Bottoms</span>
				<div class="grid grid-cols-4 gap-1">
					{#each PANTS_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={game.avatar.pants === opt.id}
							onclick={() => handleAvatarStylePatch({ pants: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 py-1.5 text-[9px] leading-tight uppercase',
								game.avatar.pants === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<PixelOptionThumb
								kind="pants"
								value={opt.id}
								skinTone={game.avatar.skinTone}
								class="size-7"
							/>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Shoes -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Shoes</span>
				<div class="grid grid-cols-6 gap-1">
					{#each SHOE_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={game.avatar.shoes === opt.id}
							onclick={() => handleAvatarStylePatch({ shoes: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 py-1.5 text-[9px] leading-tight uppercase',
								game.avatar.shoes === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<PixelOptionThumb
								kind="shoes"
								value={opt.id}
								skinTone={game.avatar.skinTone}
								class="size-7"
							/>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<!-- Expression -->
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Mood</span>
				<div class="grid grid-cols-4 gap-1">
					{#each MOOD_OPTIONS as opt (opt.id)}
						<button
							type="button"
							onclick={() => handleAvatarStylePatch({ expression: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 py-1.5 text-[9px] uppercase',
								game.avatar.expression === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<PixelOptionThumb kind="mood" value={opt.id} class="size-7" />
							{opt.label}
						</button>
					{/each}
				</div>
			</div>
		</div>

		<Dialog.Footer>
			<button
				type="button"
				onclick={() => (mirrorDialogOpen = false)}
				class="pixel-btn-blue w-full py-2 text-xs uppercase"
			>
				Done
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<!-- KEYBOARD SHORTCUTS & CONTROLS HELP MODAL -->
<!-- DECORATE: free paint / floor / lighting + shop furniture overview -->
<Dialog.Root bind:open={decorDialogOpen}>
	<Dialog.Content
		class="pixel-panel max-h-[90dvh] max-w-lg grid-cols-[minmax(0,1fr)] overflow-y-auto"
	>
		<Dialog.Header class="pr-10 text-left">
			<Dialog.Title class="apple-title flex items-center gap-2 uppercase">
				<PixelIcon name="home" class="size-4 text-primary" />
				Decorate
			</Dialog.Title>
			<Dialog.Description>
				Paint, floors and lighting are free and change instantly. Furniture comes from the Shop and
				each piece has a real effect.
			</Dialog.Description>
		</Dialog.Header>

		<div class="flex flex-col gap-3">
			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Wall Paint</span>
				<div class="grid grid-cols-4 gap-1 sm:grid-cols-7">
					{#each WALL_PAINT_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={roomStyle.wall === opt.id}
							onclick={() => handleRoomStylePatch({ wall: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 p-1 text-[9px] leading-tight uppercase',
								roomStyle.wall === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<span
								class="h-6 w-full border-2 border-border"
								style={`background:${opt.id === 'scenario' ? 'repeating-linear-gradient(45deg,#e4e4e7 0 4px,#a1a1aa 4px 8px)' : opt.light};`}
								aria-hidden="true"
							></span>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Floor</span>
				<div class="grid grid-cols-3 gap-1 sm:grid-cols-6">
					{#each FLOOR_STYLE_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={roomStyle.floor === opt.id}
							onclick={() => handleRoomStylePatch({ floor: opt.id })}
							class={cn(
								'flex flex-col items-center gap-1 p-1 text-[9px] leading-tight uppercase',
								roomStyle.floor === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<span
								class="h-6 w-full border-2 border-border"
								style={`background:repeating-conic-gradient(${opt.light[0]} 0 25%, ${opt.light[1]} 0 50%) 0 0/8px 8px;`}
								aria-hidden="true"
							></span>
							{opt.label}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">Lighting Mood</span>
				<div class="grid grid-cols-2 gap-1 sm:grid-cols-4">
					{#each LIGHT_MOOD_OPTIONS as opt (opt.id)}
						<button
							type="button"
							aria-pressed={roomStyle.light === opt.id}
							onclick={() => handleRoomStylePatch({ light: opt.id })}
							class={cn(
								'flex flex-col items-start gap-0.5 px-2 py-1.5 text-left',
								roomStyle.light === opt.id ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<span class="text-[10px] uppercase">{opt.label}</span>
							<span class="text-[9px] leading-tight opacity-75">{opt.hint}</span>
						</button>
					{/each}
				</div>
			</div>

			<div class="flex flex-col gap-1.5">
				<span class="text-[10px] text-muted-foreground uppercase">
					Furniture · {ROOM_UPGRADES.filter((u) => ownedUpgrades.has(u.id))
						.length}/{ROOM_UPGRADES.length} owned
				</span>
				<ul class="flex flex-col gap-1">
					{#each ROOM_UPGRADES as item (item.id)}
						{@const owned = ownedUpgrades.has(item.id)}
						<li class="pixel-inset flex items-center gap-2 px-2 py-1.5">
							<PixelIcon name={item.icon} class="size-4 shrink-0 text-primary" />
							<div class="min-w-0 flex-1">
								<div class="truncate text-[11px] text-foreground">{item.name}</div>
								<div class="truncate text-[10px] text-muted-foreground">{item.effectLabel}</div>
							</div>
							{#if owned}
								<span class="text-[10px] text-system-green uppercase">In room</span>
							{:else}
								<span class="metric-num text-[10px] text-muted-foreground">${item.price}</span>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		</div>

		<Dialog.Footer class="gap-2">
			<button
				type="button"
				onclick={() => {
					decorDialogOpen = false;
					openPhone('shop');
				}}
				class="pixel-btn-blue flex min-h-10 items-center justify-center gap-1.5 px-3 text-xs uppercase"
			>
				<PixelIcon name="shopping-bag" class="size-4" />
				Shop furniture
			</button>
			<button
				type="button"
				onclick={() => (decorDialogOpen = false)}
				class="pixel-btn min-h-10 px-3 text-xs uppercase"
			>
				Done
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={shortcutsOpen}>
	<Dialog.Content class="pixel-panel max-w-sm">
		<Dialog.Header class="pr-10 text-left">
			<Dialog.Title class="apple-title uppercase">Controls &amp; Shortcuts</Dialog.Title>
			<Dialog.Description>
				Click any 3D object in your room (or use the Room button) to care for needs and earn cash.
			</Dialog.Description>
		</Dialog.Header>

		<div class="pixel-inset flex flex-col gap-1.5 p-3 text-xs">
			{#each [['P', 'Open / Close Phone (Work, Shop, Invest, Stats, Log)'], ['S', 'Open Protocol Stack Cupboard'], ['1', 'End the day (sleep)'], ['A / D', 'Try / Skip active alert'], ['L', 'Toggle cozy Lo-Fi & Rain music'], ['M', 'Mute / Unmute retro SFX'], ['?', 'Toggle this shortcuts guide']] as [keyLabel, desc] (keyLabel)}
				<div class="flex items-center justify-between gap-3">
					<kbd
						class="border border-border bg-card px-1.5 py-0.5 text-[10px] text-primary uppercase"
					>
						{keyLabel}
					</kbd>
					<span class="text-right text-[11px] text-foreground">{desc}</span>
				</div>
			{/each}
		</div>

		<div class="pixel-inset flex items-center justify-between gap-2 px-3 py-2 text-xs">
			<div>
				<div class="text-[11px] text-foreground uppercase">Skill Mini-Games</div>
				<div class="text-[10px] text-muted-foreground">
					5-second timing bonus on Desk, Workout &amp; Poster
				</div>
			</div>
			<button
				type="button"
				onclick={() => setSkipMiniGames(!skipMiniGames)}
				class={cn(
					'min-h-8 px-2.5 py-1 text-[10px] uppercase',
					skipMiniGames ? 'pixel-btn' : 'pixel-btn-blue'
				)}
			>
				{skipMiniGames ? 'OFF' : 'ON'}
			</button>
		</div>

		<Dialog.Footer>
			<button
				type="button"
				onclick={() => (shortcutsOpen = false)}
				class="pixel-btn-blue w-full py-2 text-xs uppercase"
			>
				Got It
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<!-- OPTIONAL 5-SECOND SKILL MINI-GAME MODAL -->
<SkillMiniGameModal
	bind:open={skillModalOpen}
	challenge={activeSkillChallenge}
	onComplete={handleSkillChallengeComplete}
	onDisableMiniGames={() => setSkipMiniGames(true)}
/>

<!-- SHAREABLE THERMAL-PRINTER LIFE RECEIPT MODAL -->
<LifeReceiptModal bind:open={receiptOpen} {game} {metaProfile} />

<!-- END-OF-DAY RECAP & TOMORROW TEASER MODAL -->
<DailyRecapModal
	bind:open={dailyRecapOpen}
	recap={activeDailyRecap}
	projectName={storyProgress.story.projectName}
	rivalHandle={storyProgress.story.rivalHandle}
/>
