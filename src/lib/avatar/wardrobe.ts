/**
 * One catalog for everything the avatar can wear. The 3D model, the pixel
 * thumbnails, the character builder and the in-game mirror all read from here,
 * so adding an item in one place adds it everywhere.
 */
import type { HairColor, HairStyle, Outfit, Pants, Shoes } from '#lib/schemas/onboarding.js';

export const HAIR_STYLES: Record<HairStyle, { label: string }> = {
	messy: { label: 'Textured' },
	buzz: { label: 'Buzz' },
	crew: { label: 'Crew' },
	sidepart: { label: 'Side Part' },
	quiff: { label: 'Quiff' },
	mohawk: { label: 'Mohawk' },
	bob: { label: 'Bob' },
	long: { label: 'Long' },
	ponytail: { label: 'Ponytail' },
	bun: { label: 'Bun' },
	curly: { label: 'Curly' },
	afro: { label: 'Afro' },
	bald: { label: 'Bald' }
};

export const HAIR_COLORS: Record<HairColor, { label: string; hex: string }> = {
	espresso: { label: 'Espresso', hex: '#2b2220' },
	black: { label: 'Black', hex: '#141416' },
	chestnut: { label: 'Chestnut', hex: '#5d371e' },
	auburn: { label: 'Auburn', hex: '#7a2e1c' },
	blonde: { label: 'Blonde', hex: '#d6ae55' },
	platinum: { label: 'Platinum', hex: '#ece3c8' },
	copper: { label: 'Copper', hex: '#b44a22' },
	silver: { label: 'Silver', hex: '#9aa8ba' },
	pink: { label: 'Pink', hex: '#ec6fa8' },
	blue: { label: 'Blue', hex: '#3b6fd8' },
	green: { label: 'Green', hex: '#3fa55b' },
	lilac: { label: 'Lilac', hex: '#a78bdb' }
};

export type SleeveLength = 'long' | 'short' | 'none';

export const TOPS: Record<
	Outfit,
	{ label: string; top: string; sleeve: string; accent: string; sleeves: SleeveLength; bulk: number }
> = {
	hoodie: { label: 'Hoodie', top: '#445063', sleeve: '#3e4a5c', accent: '#cbd5e1', sleeves: 'long', bulk: 1 },
	tee: { label: 'Tee', top: '#e2e8f0', sleeve: '#d6dde6', accent: '#ef4444', sleeves: 'short', bulk: 1 },
	athleisure: { label: 'Track Zip', top: '#118a7e', sleeve: '#0f7e73', accent: '#5eead4', sleeves: 'long', bulk: 1 },
	linen: { label: 'Linen', top: '#e7dfd2', sleeve: '#dfd5c6', accent: '#a99a84', sleeves: 'long', bulk: 1 },
	techvest: { label: 'Fleece Vest', top: '#1e2531', sleeve: '#f1f5f9', accent: '#38bdf8', sleeves: 'long', bulk: 1.02 },
	turtleneck: { label: 'Turtleneck', top: '#18181b', sleeve: '#18181b', accent: '#3f3f46', sleeves: 'long', bulk: 1 },
	blazer: { label: 'Blazer', top: '#334155', sleeve: '#334155', accent: '#1e293b', sleeves: 'long', bulk: 1.02 },
	flannel: { label: 'Flannel', top: '#b42a2a', sleeve: '#a32626', accent: '#1f2937', sleeves: 'long', bulk: 1 },
	puffer: { label: 'Puffer', top: '#f97316', sleeve: '#ea580c', accent: '#c2410c', sleeves: 'long', bulk: 1.12 },
	tank: { label: 'Tank', top: '#f8fafc', sleeve: '#f8fafc', accent: '#94a3b8', sleeves: 'none', bulk: 1 }
};

export type PantsFit = 'long' | 'shorts' | 'skirt' | 'tight';

export const PANTS: Record<Pants, { label: string; color: string; accent: string; fit: PantsFit }> = {
	joggers: { label: 'Joggers', color: '#222731', accent: '#3b4352', fit: 'long' },
	jeans: { label: 'Jeans', color: '#2f4a7a', accent: '#6b8cc4', fit: 'long' },
	chinos: { label: 'Chinos', color: '#b39b72', accent: '#8f7b58', fit: 'long' },
	shorts: { label: 'Shorts', color: '#3f4b3a', accent: '#55634e', fit: 'shorts' },
	cargo: { label: 'Cargo', color: '#5a5a3c', accent: '#45452e', fit: 'long' },
	leggings: { label: 'Leggings', color: '#111827', accent: '#374151', fit: 'tight' },
	trousers: { label: 'Suit Pants', color: '#475569', accent: '#334155', fit: 'long' },
	skirt: { label: 'Skirt', color: '#6b21a8', accent: '#581c87', fit: 'skirt' }
};

export type ShoeKind = 'low' | 'high' | 'flat' | 'slide' | 'toe';

export const SHOES: Record<Shoes, { label: string; color: string; sole: string; kind: ShoeKind }> = {
	sneakers: { label: 'Sneakers', color: '#edf1f7', sole: '#f8fafc', kind: 'low' },
	runners: { label: 'Runners', color: '#84cc16', sole: '#f8fafc', kind: 'low' },
	boots: { label: 'Boots', color: '#5b3a1e', sole: '#1c1917', kind: 'high' },
	loafers: { label: 'Loafers', color: '#3b2416', sole: '#1c1917', kind: 'flat' },
	slides: { label: 'Socks & Slides', color: '#111827', sole: '#f8fafc', kind: 'slide' },
	toeshoes: { label: 'Toe Shoes', color: '#18181b', sole: '#27272a', kind: 'toe' }
};

/** Ordered option lists for pickers */
export const HAIR_STYLE_OPTIONS = (Object.keys(HAIR_STYLES) as HairStyle[]).map((id) => ({
	id,
	...HAIR_STYLES[id]
}));
export const HAIR_COLOR_OPTIONS = (Object.keys(HAIR_COLORS) as HairColor[]).map((id) => ({
	id,
	...HAIR_COLORS[id]
}));
export const TOP_OPTIONS = (Object.keys(TOPS) as Outfit[]).map((id) => ({ id, ...TOPS[id] }));
export const PANTS_OPTIONS = (Object.keys(PANTS) as Pants[]).map((id) => ({ id, ...PANTS[id] }));
export const SHOE_OPTIONS = (Object.keys(SHOES) as Shoes[]).map((id) => ({ id, ...SHOES[id] }));

/** Mix two hex colors (used for faded sides on a mohawk) */
export function mixHex(a: string, b: string, t: number): string {
	const pa = parseInt(a.slice(1), 16);
	const pb = parseInt(b.slice(1), 16);
	const ch = (shift: number) =>
		Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
	return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}
