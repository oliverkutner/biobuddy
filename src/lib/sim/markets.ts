import { nextRand } from './rng';
import type { GameState, MarketAssetId, MarketAssetKind, MarketHolding, MarketState } from './types';

export interface MarketAssetMeta {
	id: MarketAssetId;
	name: string;
	kind: MarketAssetKind;
	risk: 'LOW' | 'MED' | 'HIGH' | 'DEGEN';
	tagline: string;
	basePrice: number;
	minPrice: number;
	/** Expected daily log/pct drift */
	dailyDrift: number;
	/** Daily volatility scale */
	dailyVol: number;
	/** Daily dividend / staking yield paid straight to Cash */
	dailyYield: number;
	/** Optional fat-tail pump/dump shock chance & amplitude */
	shockChance?: number;
	shockScale?: number;
	/** Extra daily stress when holding high-anxiety assets */
	stressWhenHeld?: number;
}

export const MARKET_ASSETS: MarketAssetMeta[] = [
	{
		id: 'BORING',
		name: 'Total Index ETF',
		kind: 'stock',
		risk: 'LOW',
		tagline: 'Boring global index. Quietly compounds + pays cash yield.',
		basePrice: 100,
		minPrice: 40,
		dailyDrift: 0.00042,
		dailyVol: 0.013,
		dailyYield: 0.00014
	},
	{
		id: 'FRUIT',
		name: 'Fruit Corp',
		kind: 'stock',
		risk: 'MED',
		tagline: 'Sells $1,499 glass rectangles. Margin-protected blue chip.',
		basePrice: 192,
		minPrice: 65,
		dailyDrift: 0.00052,
		dailyVol: 0.026,
		dailyYield: 0.00005
	},
	{
		id: 'BIOAI',
		name: 'LongevAI Labs',
		kind: 'stock',
		risk: 'HIGH',
		tagline: 'AI peptide startup. Either 3x moonshot or FDA warning.',
		basePrice: 44,
		minPrice: 4,
		dailyDrift: 0.00025,
		dailyVol: 0.068,
		dailyYield: 0,
		shockChance: 0.055,
		shockScale: 0.24
	},
	{
		id: 'BITC',
		name: 'BitCorn',
		kind: 'crypto',
		risk: 'HIGH',
		tagline: 'Digital gold. Trades 24/7 so your cortisol never sleeps.',
		basePrice: 68400,
		minPrice: 14000,
		dailyDrift: 0.00048,
		dailyVol: 0.052,
		dailyYield: 0,
		shockChance: 0.045,
		shockScale: 0.16
	},
	{
		id: 'SOLZ',
		name: 'Solstice Chain',
		kind: 'crypto',
		risk: 'HIGH',
		tagline: 'Fast L1 altcoin with staking yield and sharp swings.',
		basePrice: 148,
		minPrice: 12,
		dailyDrift: 0.00035,
		dailyVol: 0.092,
		dailyYield: 0.00018,
		shockChance: 0.065,
		shockScale: 0.26
	},
	{
		id: 'CORTI',
		name: '$CORTI Meme',
		kind: 'crypto',
		risk: 'DEGEN',
		tagline: 'PodBro meme token. Huge pumps, brutal rugpulls.',
		basePrice: 0.042,
		minPrice: 0.001,
		dailyDrift: -0.0016,
		dailyVol: 0.21,
		dailyYield: 0,
		shockChance: 0.11,
		shockScale: 0.55,
		stressWhenHeld: 0.35
	}
];

export const MARKET_ASSET_MAP = new Map<MarketAssetId, MarketAssetMeta>(
	MARKET_ASSETS.map((a) => [a.id, a])
);

const MAX_HISTORY_LEN = 24;

function round2(val: number): number {
	return Math.round(val * 100) / 100;
}

function roundPrice(val: number): number {
	if (val >= 1000) return Math.round(val);
	if (val >= 1) return Math.round(val * 100) / 100;
	return Math.round(val * 10000) / 10000;
}

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

export function formatAssetPrice(price: number): string {
	if (price >= 1000) return `$${Math.round(price).toLocaleString('en-US')}`;
	if (price >= 1) return `$${price.toFixed(2)}`;
	return `$${price.toFixed(4)}`;
}

/** Seed a realistic initial 8-day pre-history so sparklines render right away on Day 1 */
export function createInitialMarketState(seed: number): MarketState {
	let s = seed ^ 0x5f3759df;
	const prices = {} as Record<MarketAssetId, number>;
	const prevPrices = {} as Record<MarketAssetId, number>;
	const history = {} as Record<MarketAssetId, number[]>;

	for (const asset of MARKET_ASSETS) {
		const pts: number[] = [];
		let p = asset.basePrice;
		for (let i = 0; i < 8; i++) {
			const r1 = nextRand(s);
			s = r1.nextSeed;
			const r2 = nextRand(s);
			s = r2.nextSeed;
			const bell = r1.value + r2.value - 1; // triangular [-1, 1]
			const pct = asset.dailyDrift + bell * asset.dailyVol * 0.7;
			p = Math.max(asset.minPrice, roundPrice(p * (1 + pct)));
			pts.push(p);
		}
		history[asset.id] = pts;
		prices[asset.id] = pts[pts.length - 1];
		prevPrices[asset.id] = pts[pts.length - 2] ?? pts[pts.length - 1];
	}

	return {
		prices,
		prevPrices,
		history,
		holdings: {},
		realizedPnl: 0,
		dividendsEarned: 0
	};
}

export function ensureMarketState(state: GameState): MarketState {
	if (state.market && state.market.prices && state.market.history) {
		return state.market;
	}
	return createInitialMarketState(state.rngSeed || 1337);
}

export function computePortfolioSummary(market: MarketState): {
	totalValue: number;
	totalCostBasis: number;
	unrealizedPnl: number;
	unrealizedPct: number;
	holdingCount: number;
} {
	let totalValue = 0;
	let totalCostBasis = 0;
	let holdingCount = 0;

	for (const asset of MARKET_ASSETS) {
		const h = market.holdings[asset.id];
		if (!h || h.shares <= 0) continue;
		const price = market.prices[asset.id] ?? asset.basePrice;
		totalValue += h.shares * price;
		totalCostBasis += h.costBasis;
		holdingCount += 1;
	}

	const roundedVal = round2(totalValue);
	const roundedBasis = round2(totalCostBasis);
	const unrealizedPnl = round2(roundedVal - roundedBasis);
	const unrealizedPct = roundedBasis > 0 ? (unrealizedPnl / roundedBasis) * 100 : 0;

	return {
		totalValue: roundedVal,
		totalCostBasis: roundedBasis,
		unrealizedPnl,
		unrealizedPct,
		holdingCount
	};
}

/**
 * Advance all stock & crypto prices by 1 simulated day.
 * Returns updated market state, cash dividend/staking payout, daily mark-to-market P&L, and cortisol delta.
 */
export function advanceMarketDay(
	prevMarket: MarketState,
	rngSeed: number
): {
	market: MarketState;
	nextSeed: number;
	dividendCash: number;
	dailyMtmPnl: number;
	stressDelta: number;
} {
	let s = rngSeed;
	const nextPrices = { ...prevMarket.prices };
	const nextPrevPrices = { ...prevMarket.prices };
	const nextHistory = {} as Record<MarketAssetId, number[]>;

	let prevHoldingsVal = 0;
	let nextHoldingsVal = 0;
	let dividendCash = 0;
	let heldAnxietyStress = 0;

	for (const asset of MARKET_ASSETS) {
		const oldPrice = prevMarket.prices[asset.id] ?? asset.basePrice;
		const r1 = nextRand(s);
		s = r1.nextSeed;
		const r2 = nextRand(s);
		s = r2.nextSeed;
		const r3 = nextRand(s);
		s = r3.nextSeed;

		// Triangular-distributed shock in [-1, 1]
		const bell = r1.value + r2.value - 1;
		let pctMove = asset.dailyDrift + bell * asset.dailyVol;

		// Occasional fat-tail news / pump / crash events for volatile stocks & crypto
		if (asset.shockChance && asset.shockScale && r3.value < asset.shockChance) {
			const r4 = nextRand(s);
			s = r4.nextSeed;
			// Slightly biased down for degen meme coins, balanced-positive for BITC/SOLZ/BIOAI
			const upBias = asset.risk === 'DEGEN' ? 0.44 : 0.52;
			const dir = r4.value < upBias ? 1 : -1;
			const magnitude = (0.45 + r4.value * 0.55) * asset.shockScale;
			pctMove += dir * magnitude;
		}

		// Gentle soft ceiling for extreme meme runs so numbers stay readable
		if (oldPrice > asset.basePrice * 12) {
			pctMove -= 0.04;
		}

		const clampedMove = clamp(pctMove, -0.58, 0.95);
		const newPrice = Math.max(asset.minPrice, roundPrice(oldPrice * (1 + clampedMove)));
		nextPrices[asset.id] = newPrice;

		const prevArr = prevMarket.history[asset.id] ?? [oldPrice];
		nextHistory[asset.id] = [...prevArr, newPrice].slice(-MAX_HISTORY_LEN);

		const holding = prevMarket.holdings[asset.id];
		if (holding && holding.shares > 0) {
			prevHoldingsVal += holding.shares * oldPrice;
			const posValue = holding.shares * newPrice;
			nextHoldingsVal += posValue;

			if (asset.dailyYield > 0) {
				dividendCash += posValue * asset.dailyYield;
			}
			if (asset.stressWhenHeld) {
				heldAnxietyStress += asset.stressWhenHeld;
			}
		}
	}

	const roundedDiv = round2(dividendCash);
	const dailyMtmPnl = round2(nextHoldingsVal - prevHoldingsVal);

	// Cortisol impact from holding portfolio swings
	let stressDelta = heldAnxietyStress;
	if (prevHoldingsVal >= 25) {
		const dailyPct = dailyMtmPnl / prevHoldingsVal;
		if (dailyPct <= -0.1) {
			stressDelta += Math.min(3.5, Math.abs(dailyPct) * 14);
		} else if (dailyPct >= 0.08) {
			stressDelta -= Math.min(1.8, dailyPct * 8);
		}
	}

	return {
		market: {
			prices: nextPrices,
			prevPrices: nextPrevPrices,
			history: nextHistory,
			holdings: { ...prevMarket.holdings },
			realizedPnl: prevMarket.realizedPnl,
			dividendsEarned: round2((prevMarket.dividendsEarned ?? 0) + roundedDiv)
		},
		nextSeed: s,
		dividendCash: roundedDiv,
		dailyMtmPnl,
		stressDelta
	};
}

export function buyMarketAsset(
	prev: GameState,
	assetId: MarketAssetId,
	usdAmount: number
): {
	state: GameState;
	note: string;
	reaction: string;
	blocked?: boolean;
} {
	const asset = MARKET_ASSET_MAP.get(assetId);
	if (!asset) {
		return {
			state: prev,
			note: 'Asset not found.',
			reaction: '“Ticker delisted.”',
			blocked: true
		};
	}

	const spend = round2(Math.min(usdAmount, prev.cash));
	if (spend < 1) {
		return {
			state: prev,
			note: `Not enough cash to buy ${asset.id}.`,
			reaction: '“Zero buying power. Time to work a shift at the Desk.”',
			blocked: true
		};
	}

	const market = ensureMarketState(prev);
	const price = market.prices[assetId] ?? asset.basePrice;
	const boughtShares = spend / price;
	const existing = market.holdings[assetId];
	const nextHolding: MarketHolding = {
		shares: (existing?.shares ?? 0) + boughtShares,
		costBasis: round2((existing?.costBasis ?? 0) + spend)
	};

	const nextMarket: MarketState = {
		...market,
		holdings: {
			...market.holdings,
			[assetId]: nextHolding
		}
	};

	const next: GameState = {
		...prev,
		cash: round2(prev.cash - spend),
		market: nextMarket
	};

	const reaction =
		asset.risk === 'DEGEN'
			? `“Apes together stressed. Bought $${spend.toFixed(0)} of ${asset.id}.”`
			: asset.risk === 'LOW'
				? `“Put $${spend.toFixed(0)} in ${asset.id}. Crypto Chirper is deeply bored.”`
				: `“Bought $${spend.toFixed(0)} of ${asset.id} at ${formatAssetPrice(price)}.”`;

	return {
		state: next,
		note: `Bought $${spend.toFixed(2)} of ${asset.id} @ ${formatAssetPrice(price)}.`,
		reaction
	};
}

export function sellMarketAsset(
	prev: GameState,
	assetId: MarketAssetId,
	fraction: number
): {
	state: GameState;
	note: string;
	reaction: string;
	realizedPnl: number;
	proceeds: number;
	blocked?: boolean;
} {
	const asset = MARKET_ASSET_MAP.get(assetId);
	const market = ensureMarketState(prev);
	const holding = market.holdings[assetId];

	if (!asset || !holding || holding.shares <= 0) {
		return {
			state: prev,
			note: `No ${assetId} position to sell.`,
			reaction: '“Nothing left to dump.”',
			realizedPnl: 0,
			proceeds: 0,
			blocked: true
		};
	}

	const frac = clamp(fraction, 0.01, 1);
	const price = market.prices[assetId] ?? asset.basePrice;
	const sharesSold = holding.shares * frac;
	const proceeds = round2(sharesSold * price);
	const basisSold = round2(holding.costBasis * frac);
	const realizedPnl = round2(proceeds - basisSold);

	const nextHoldings = { ...market.holdings };
	if (frac >= 0.999 || holding.shares - sharesSold < 1e-8) {
		delete nextHoldings[assetId];
	} else {
		nextHoldings[assetId] = {
			shares: holding.shares - sharesSold,
			costBasis: round2(Math.max(0, holding.costBasis - basisSold))
		};
	}

	const nextMarket: MarketState = {
		...market,
		holdings: nextHoldings,
		realizedPnl: round2((market.realizedPnl ?? 0) + realizedPnl)
	};

	const stressImpact =
		realizedPnl >= 15 ? -2 : realizedPnl <= -15 ? Math.min(5, Math.abs(realizedPnl) / 15) : 0;

	const next: GameState = {
		...prev,
		cash: round2(prev.cash + proceeds),
		stress: Math.round(clamp(prev.stress + stressImpact, 0, 100) * 10) / 10,
		market: nextMarket
	};

	const pnlLabel = `${realizedPnl >= 0 ? '+' : '-'}$${Math.abs(realizedPnl).toFixed(2)}`;
	const reaction =
		realizedPnl > 5
			? `“Booked ${pnlLabel} profit on ${asset.id}. Cash balance smiling.”`
			: realizedPnl < -5
				? `“Realized ${pnlLabel} loss on ${asset.id}. Calling it ‘tax-loss harvesting.’”`
				: `“Cashed out $${proceeds.toFixed(0)} of ${asset.id} (${pnlLabel}).”`;

	return {
		state: next,
		note: `Sold ${asset.id} for $${proceeds.toFixed(2)} (P&L ${pnlLabel}).`,
		reaction,
		realizedPnl,
		proceeds
	};
}

export function sellAllMarketAssets(prev: GameState): {
	state: GameState;
	note: string;
	reaction: string;
	realizedPnl: number;
	proceeds: number;
	blocked?: boolean;
} {
	const market = ensureMarketState(prev);
	const summary = computePortfolioSummary(market);
	if (summary.holdingCount === 0 || summary.totalValue <= 0) {
		return {
			state: prev,
			note: 'No investments to liquidate.',
			reaction: '“Portfolio is already 100% cash.”',
			realizedPnl: 0,
			proceeds: 0,
			blocked: true
		};
	}

	const proceeds = summary.totalValue;
	const realizedPnl = summary.unrealizedPnl;

	const nextMarket: MarketState = {
		...market,
		holdings: {},
		realizedPnl: round2((market.realizedPnl ?? 0) + realizedPnl)
	};

	const stressImpact =
		realizedPnl >= 20 ? -2.5 : realizedPnl <= -20 ? Math.min(6, Math.abs(realizedPnl) / 18) : 0;

	const next: GameState = {
		...prev,
		cash: round2(prev.cash + proceeds),
		stress: Math.round(clamp(prev.stress + stressImpact, 0, 100) * 10) / 10,
		market: nextMarket
	};

	const pnlLabel = `${realizedPnl >= 0 ? '+' : '-'}$${Math.abs(realizedPnl).toFixed(2)}`;
	return {
		state: next,
		note: `Liquidated portfolio for $${proceeds.toFixed(2)} (P&L ${pnlLabel}).`,
		reaction:
			realizedPnl >= 0
				? `“Cashed out $${proceeds.toFixed(0)} (${pnlLabel}). Certified money-haver.”`
				: `“Liquidated everything for $${proceeds.toFixed(0)} (${pnlLabel}). Back to cash.”`,
		realizedPnl,
		proceeds
	};
}

export function applyMarketNewsShock(
	prevMarket: MarketState,
	assetId: MarketAssetId,
	impactPct: number
): MarketState {
	const asset = MARKET_ASSET_MAP.get(assetId);
	if (!asset) return prevMarket;
	const cur = prevMarket.prices[assetId] ?? asset.basePrice;
	const nextPrice = Math.max(asset.minPrice, roundPrice(cur * (1 + impactPct)));
	const prevHist = prevMarket.history[assetId] ?? [cur];
	const updatedHist = [...prevHist.slice(0, -1), nextPrice];
	return {
		...prevMarket,
		prices: { ...prevMarket.prices, [assetId]: nextPrice },
		history: { ...prevMarket.history, [assetId]: updatedHist }
	};
}
