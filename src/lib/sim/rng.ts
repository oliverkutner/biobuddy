/**
 * Pure deterministic Mulberry32 PRNG for reproducible simulation ticks and card feeds.
 */
export function nextRand(seed: number): { value: number; nextSeed: number } {
	let t = (seed + 0x6d2b79f5) | 0;
	const nextSeed = t;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	return { value, nextSeed };
}

export function hashStringToSeed(input: string): number {
	let h = 2166136261 >>> 0;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return (h >>> 0) || 1337;
}
