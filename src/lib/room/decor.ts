/**
 * Free room decor: paint, floor and lighting mood. Pure cosmetics, so they can be
 * changed any time without touching the sim. Paid furniture with real effects
 * lives in the shop as `upg-*` room upgrades.
 */
import type { FloorStyle, LightMood, RoomStyle, WallPaint } from '#lib/sim/types.js';

export type { FloorStyle, LightMood, RoomStyle, WallPaint };

export const DEFAULT_ROOM_STYLE: RoomStyle = {
	wall: 'scenario',
	floor: 'scenario',
	light: 'natural'
};

export function getRoomStyle(style: Partial<RoomStyle> | undefined): RoomStyle {
	return { ...DEFAULT_ROOM_STYLE, ...(style ?? {}) };
}

/** `scenario` keeps the starter apartment's own look */
export const WALL_PAINTS: Record<
	WallPaint,
	{ label: string; light: string; dark: string; trim: string }
> = {
	scenario: { label: 'Original', light: '#f2f2f6', dark: '#18181f', trim: '#bdbdc7' },
	cream: { label: 'Oat Milk', light: '#efe6d4', dark: '#221e17', trim: '#b8a98c' },
	sage: { label: 'Sage', light: '#b9c9b0', dark: '#161d15', trim: '#7d9271' },
	terracotta: { label: 'Clay', light: '#d49a7c', dark: '#25160f', trim: '#9c5f43' },
	blush: { label: 'Millennial Pink', light: '#ecc4c4', dark: '#241819', trim: '#b98b8b' },
	navy: { label: 'Deep Navy', light: '#3b4a6b', dark: '#10141f', trim: '#273250' },
	charcoal: { label: 'Charcoal', light: '#555862', dark: '#141417', trim: '#34363d' }
};

/** Two-tone pixel checker colors for each floor, light & dark room */
export const FLOOR_STYLES: Record<
	FloorStyle,
	{ label: string; light: [string, string]; dark: [string, string] }
> = {
	scenario: { label: 'Original', light: ['#dcdce2', '#cfd0d8'], dark: ['#24242c', '#1c1c23'] },
	oak: { label: 'Oak Planks', light: ['#b48a5e', '#a37a50'], dark: ['#2e2218', '#261c13'] },
	concrete: {
		label: 'Polished Concrete',
		light: ['#a9abae', '#9fa1a5'],
		dark: ['#1f2022', '#1a1b1d']
	},
	carpet: { label: 'Shag Carpet', light: ['#8c7fa8', '#83769f'], dark: ['#211d29', '#1c1823'] },
	tile: { label: 'Checker Tile', light: ['#f4f4f5', '#27272a'], dark: ['#2a2a2e', '#111113'] },
	terrazzo: { label: 'Terrazzo', light: ['#e9e2d6', '#d6c9b6'], dark: ['#27241f', '#201d19'] }
};

/** Lighting mood tints the key light, the sky fill and adds an accent glow */
export const LIGHT_MOODS: Record<
	LightMood,
	{ label: string; hint: string; key: string | null; sky: string | null; accent: string | null }
> = {
	natural: {
		label: 'Natural',
		hint: 'Follows the time of day',
		key: null,
		sky: null,
		accent: null
	},
	warm: {
		label: 'Golden Hour',
		hint: 'Permanent sunset, zero productivity',
		key: '#ffd29a',
		sky: '#ffe8cc',
		accent: '#fb923c'
	},
	cool: {
		label: 'Open Office',
		hint: 'Fluorescent focus',
		key: '#e0f2fe',
		sky: '#dbeafe',
		accent: null
	},
	neon: {
		label: 'Streamer Neon',
		hint: 'RGB as a personality',
		key: '#f5d0fe',
		sky: '#c4b5fd',
		accent: '#d946ef'
	}
};

export const WALL_PAINT_OPTIONS = (Object.keys(WALL_PAINTS) as WallPaint[]).map((id) => ({
	id,
	...WALL_PAINTS[id]
}));
export const FLOOR_STYLE_OPTIONS = (Object.keys(FLOOR_STYLES) as FloorStyle[]).map((id) => ({
	id,
	...FLOOR_STYLES[id]
}));
export const LIGHT_MOOD_OPTIONS = (Object.keys(LIGHT_MOODS) as LightMood[]).map((id) => ({
	id,
	...LIGHT_MOODS[id]
}));
