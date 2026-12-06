import archiveSvg from 'pixelarticons/svg/archive.svg?raw';
import batteryFullSvg from 'pixelarticons/svg/battery-full.svg?raw';
import bedSvg from 'pixelarticons/svg/bed.svg?raw';
import boxSvg from 'pixelarticons/svg/box.svg?raw';
import cameraSvg from 'pixelarticons/svg/camera.svg?raw';
import cardSvg from 'pixelarticons/svg/card.svg?raw';
import cellularSignalSvg from 'pixelarticons/svg/cellular-signal-3.svg?raw';
import chartLineSvg from 'pixelarticons/svg/chart-line.svg?raw';
import checkSvg from 'pixelarticons/svg/check.svg?raw';
import chevronLeftSvg from 'pixelarticons/svg/chevron-left.svg?raw';
import chevronRightSvg from 'pixelarticons/svg/chevron-right.svg?raw';
import clockSvg from 'pixelarticons/svg/clock.svg?raw';
import closeSvg from 'pixelarticons/svg/close.svg?raw';
import cloudSvg from 'pixelarticons/svg/cloud.svg?raw';
import coffeeSvg from 'pixelarticons/svg/coffee.svg?raw';
import coinsSvg from 'pixelarticons/svg/coins.svg?raw';
import copySvg from 'pixelarticons/svg/copy.svg?raw';
import creditCardSvg from 'pixelarticons/svg/credit-card.svg?raw';
import downloadSvg from 'pixelarticons/svg/download.svg?raw';
import fileTextSvg from 'pixelarticons/svg/file-text.svg?raw';
import fireSvg from 'pixelarticons/svg/fire.svg?raw';
import heartSvg from 'pixelarticons/svg/heart.svg?raw';
import homeSvg from 'pixelarticons/svg/home.svg?raw';
import laptopSvg from 'pixelarticons/svg/laptop-glyph.svg?raw';
import leafSvg from 'pixelarticons/svg/leaf.svg?raw';
import menuSvg from 'pixelarticons/svg/menu.svg?raw';
import micSvg from 'pixelarticons/svg/mic.svg?raw';
import moonSvg from 'pixelarticons/svg/moon.svg?raw';
import musicSvg from 'pixelarticons/svg/music.svg?raw';
import notebookSvg from 'pixelarticons/svg/notebook.svg?raw';
import pauseSvg from 'pixelarticons/svg/pause.svg?raw';
import playSvg from 'pixelarticons/svg/play.svg?raw';
import reloadSvg from 'pixelarticons/svg/reload.svg?raw';
import saveSvg from 'pixelarticons/svg/save.svg?raw';
import shoppingBagSvg from 'pixelarticons/svg/shopping-bag.svg?raw';
import shoppingCartSvg from 'pixelarticons/svg/shopping-cart.svg?raw';
import shuffleSvg from 'pixelarticons/svg/shuffle.svg?raw';
import slidersSvg from 'pixelarticons/svg/sliders-horizontal.svg?raw';
import smartphoneSvg from 'pixelarticons/svg/smartphone.svg?raw';
import sparklesSvg from 'pixelarticons/svg/sparkles.svg?raw';
import sunSvg from 'pixelarticons/svg/sun.svg?raw';
import sunglassesSvg from 'pixelarticons/svg/sunglasses.svg?raw';
import trendingUpSvg from 'pixelarticons/svg/trending-up.svg?raw';
import trophySvg from 'pixelarticons/svg/trophy.svg?raw';
import userSvg from 'pixelarticons/svg/user.svg?raw';
import usersSvg from 'pixelarticons/svg/users.svg?raw';
import videoSvg from 'pixelarticons/svg/video.svg?raw';
import volume2Svg from 'pixelarticons/svg/volume-2.svg?raw';
import volumeXSvg from 'pixelarticons/svg/volume-x.svg?raw';
import wifiSvg from 'pixelarticons/svg/wifi.svg?raw';
import zapSvg from 'pixelarticons/svg/zap.svg?raw';

const RAW_ICONS = {
	archive: archiveSvg,
	'battery-full': batteryFullSvg,
	bed: bedSvg,
	box: boxSvg,
	camera: cameraSvg,
	card: cardSvg,
	'cellular-signal': cellularSignalSvg,
	'chart-line': chartLineSvg,
	check: checkSvg,
	'chevron-left': chevronLeftSvg,
	'chevron-right': chevronRightSvg,
	clock: clockSvg,
	close: closeSvg,
	cloud: cloudSvg,
	coffee: coffeeSvg,
	coins: coinsSvg,
	copy: copySvg,
	'credit-card': creditCardSvg,
	download: downloadSvg,
	'file-text': fileTextSvg,
	fire: fireSvg,
	heart: heartSvg,
	home: homeSvg,
	laptop: laptopSvg,
	leaf: leafSvg,
	menu: menuSvg,
	mic: micSvg,
	moon: moonSvg,
	music: musicSvg,
	notebook: notebookSvg,
	pause: pauseSvg,
	play: playSvg,
	reload: reloadSvg,
	save: saveSvg,
	'shopping-bag': shoppingBagSvg,
	'shopping-cart': shoppingCartSvg,
	shuffle: shuffleSvg,
	sliders: slidersSvg,
	smartphone: smartphoneSvg,
	sparkles: sparklesSvg,
	sun: sunSvg,
	sunglasses: sunglassesSvg,
	'trending-up': trendingUpSvg,
	trophy: trophySvg,
	user: userSvg,
	users: usersSvg,
	video: videoSvg,
	'volume-2': volume2Svg,
	'volume-x': volumeXSvg,
	wifi: wifiSvg,
	zap: zapSvg
} as const;

const SOLID_PATHS = {
	'heart-solid': [
		'M5 2h4v2H5zm10 0h4v2h-4zM3 4h8v2H3zm10 0h8v2h-8zM1 6h22v6H1zm2 6h18v2H3zm2 2h14v2H5zm2 2h10v2H7zm2 2h6v2H9zm2 2h2v2h-2z'
	],
	'zap-solid': [
		'M12 1h2v2h-2zm-2 2h4v2h-4zM8 5h6v2H8zM6 7h8v2H6zM4 9h18v2H4zM2 11h20v2H2zm8 2h10v2H10zm0 2h8v2h-8zm0 2h6v2h-6zm0 2h4v2h-4zm0 2h2v2h-2z'
	],
	'fire-solid': [
		'M9 2h2v4H9zM7 6h6v2H7zM5 8h8v2H5zm10 0h2v2h-2zM3 10h16v2H3zm0 2h18v6H3zm2 6h14v2H5zm2 2h10v2H7z'
	],
	'clock-solid': [
		'M6 2h12v2h2v2h2v12h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2V2zM11 6v7h6v-2h-4V6h-2z'
	]
} as const;

export type PixelIconName = keyof typeof RAW_ICONS | keyof typeof SOLID_PATHS;

function extractPaths(raw: string): string[] {
	const out: string[] = [];
	const regex = /\bd="([^"]+)"/g;
	let match: RegExpExecArray | null = regex.exec(raw);
	while (match) {
		out.push(match[1]);
		match = regex.exec(raw);
	}
	return out;
}

function buildIconPaths(): Record<PixelIconName, readonly string[]> {
	const result = {} as Record<PixelIconName, readonly string[]>;
	for (const key of Object.keys(RAW_ICONS) as (keyof typeof RAW_ICONS)[]) {
		result[key] = extractPaths(RAW_ICONS[key]);
	}
	for (const key of Object.keys(SOLID_PATHS) as (keyof typeof SOLID_PATHS)[]) {
		result[key] = SOLID_PATHS[key];
	}
	return result;
}

export const PIXEL_ICON_PATHS: Record<PixelIconName, readonly string[]> = buildIconPaths();
