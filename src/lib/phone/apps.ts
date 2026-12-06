/**
 * fPhone app registry: one entry per app on the home screen. Labels are plain
 * words on purpose (players should know where to go); the satire lives inside.
 */
import type { PhoneAppTab } from '#lib/sim/types.js';

export type PhoneAppId = Exclude<PhoneAppTab, 'home'>;

export interface PhoneAppMeta {
	/** Short label under the icon */
	label: string;
	/** Header title inside the app */
	title: string;
	/** Icon tile background */
	tile: string;
}

export const PHONE_APPS: Record<PhoneAppId, PhoneAppMeta> = {
	messages: { label: 'Messages', title: 'Messages', tile: '#2fb350' },
	work: { label: 'Work', title: 'Work & Bills', tile: '#0a6cf0' },
	shop: { label: 'Shop', title: 'Shop', tile: '#f28a00' },
	invest: { label: 'Invest', title: 'Stocks & Crypto', tile: '#16171b' },
	health: { label: 'Health', title: 'Health', tile: '#f4f4f6' },
	goals: { label: 'Goals', title: 'Story Goals', tile: '#9b45d1' },
	trophies: { label: 'Trophies', title: 'Trophies', tile: '#e8a800' },
	friends: { label: 'Friends', title: 'Friends', tile: '#1f9bb3' },
	log: { label: 'Log', title: 'Activity Log', tile: '#6b6b73' },
	saves: { label: 'Saves', title: 'Save Slots', tile: '#4f4bc9' }
};

/** Pinned to the dock: the four apps you use most, never repeated in the grid */
export const DOCK_APPS: PhoneAppId[] = ['messages', 'work', 'shop', 'invest'];
export const GRID_APPS: PhoneAppId[] = ['health', 'goals', 'trophies', 'friends', 'log', 'saves'];
