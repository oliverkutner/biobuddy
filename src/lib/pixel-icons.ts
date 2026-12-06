import cellularSignalSvg from 'pixelarticons/svg/cellular-signal-3.svg?raw';
import checkSvg from 'pixelarticons/svg/check.svg?raw';
import chevronLeftSvg from 'pixelarticons/svg/chevron-left.svg?raw';
import chevronRightSvg from 'pixelarticons/svg/chevron-right.svg?raw';
import closeSvg from 'pixelarticons/svg/close.svg?raw';
import laptopSolidSvg from 'pixelarticons/svg/laptop-solid.svg?raw';
import menuSvg from 'pixelarticons/svg/menu.svg?raw';
import mugSolidSvg from 'pixelarticons/svg/mug-solid.svg?raw';
import pauseSolidSvg from 'pixelarticons/svg/pause-solid.svg?raw';
import refreshSolidSvg from 'pixelarticons/svg/refresh-solid.svg?raw';
import shuffleSvg from 'pixelarticons/svg/shuffle.svg?raw';
import slidersSvg from 'pixelarticons/svg/sliders-horizontal.svg?raw';
import sunSolidSvg from 'pixelarticons/svg/sun-solid.svg?raw';
import trendingUpSvg from 'pixelarticons/svg/trending-up.svg?raw';
import volumeXSolidSvg from 'pixelarticons/svg/volume-x-solid.svg?raw';
import wifiSvg from 'pixelarticons/svg/wifi.svg?raw';

const RAW_ICONS = {
	'cellular-signal': cellularSignalSvg,
	check: checkSvg,
	'chevron-left': chevronLeftSvg,
	'chevron-right': chevronRightSvg,
	close: closeSvg,
	coffee: mugSolidSvg,
	laptop: laptopSolidSvg,
	menu: menuSvg,
	pause: pauseSolidSvg,
	reload: refreshSolidSvg,
	shuffle: shuffleSvg,
	sliders: slidersSvg,
	sun: sunSolidSvg,
	'trending-up': trendingUpSvg,
	'volume-x': volumeXSolidSvg,
	wifi: wifiSvg
} as const;

const HEART_SOLID =
	'M5 2h4v2H5zm10 0h4v2h-4zM3 4h8v2H3zm10 0h8v2h-8zM1 6h22v6H1zm2 6h18v2H3zm2 2h14v2H5zm2 2h10v2H7zm2 2h6v2H9zm2 2h2v2h-2z';
const ZAP_SOLID =
	'M12 1h2v2h-2zm-2 2h4v2h-4zM8 5h6v2H8zM6 7h8v2H6zM4 9h18v2H4zM2 11h20v2H2zm8 2h10v2H10zm0 2h8v2h-8zm0 2h6v2h-6zm0 2h4v2h-4zm0 2h2v2h-2z';
const FIRE_SOLID =
	'M9 2h2v4H9zM7 6h6v2H7zM5 8h8v2H5zm10 0h2v2h-2zM3 10h16v2H3zm0 2h18v6H3zm2 6h14v2H5zm2 2h10v2H7z';
const CLOCK_SOLID =
	'M6 2h12v2h2v2h2v12h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2V2zM11 6v7h6v-2h-4V6h-2z';

// 100% solid filled 24x24 pixel-art icons (using evenodd cutouts for crisp internal details)
const SOLID_PATHS = {
	archive: ['M2 3h20v5H2V3zm2 7h16v11H4V10zm5 3v2h6v-2H9z'],
	'battery-full': ['M2 6h18v4h2v4h-2v4H2V6zm3 3v6h3V9H5zm4 0v6h3V9H9zm4 0v6h3V9h-3z'],
	bed: ['M2 5h2v7h6V7h10v2h2v10h-2v-3H4v3H2V5zm4 2h3v3H6V7z'],
	box: ['M3 3h18v5H3V3zm1 7h16v11H4V10zm5 2v2h6v-2H9z'],
	camera: ['M8 4h8v2h5v14H3V6h5V4zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
	card: ['M2 5h20v14H2V5zm2 4v2h16V9H4zm2 5v2h5v-2H6z'],
	'chart-line': ['M2 3h2v16h18v2H2V3zm4 11h3v4H6v-4zm5-4h3v8h-3v-8zm5-5h3v13h-3V5z'],
	clock: [CLOCK_SOLID],
	'clock-solid': [CLOCK_SOLID],
	cloud: ['M8 5h6v2h2v2h4v2h2v6h-2v2H4v-2H2v-4h2v-2h2V7h2V5z'],
	coins: ['M6 2h12v2h2v2h2v12h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2V2zm5 4v2H9v4h4v2H9v2h2v2h2v-2h2v-4h-4v-2h4V8h-2V6h-2z'],
	copy: ['M4 2h12v4H8v10H4V2zm6 6h10v14H10V8z'],
	'credit-card': ['M2 5h20v14H2V5zm2 4v2h16V9H4zm2 5v2h5v-2H6z'],
	download: ['M10 3h4v8h4v2h-2v2h-2v2h-4v-2H8v-2H6v-2h4V3zM3 18h18v3H3v-3z'],
	'file-text': ['M4 2h11v5h5v15H4V2zm3 8v2h10v-2H7zm0 4v2h10v-2H7zm0 4v2h7v-2H7z'],
	fire: [FIRE_SOLID],
	'fire-solid': [FIRE_SOLID],
	heart: [HEART_SOLID],
	'heart-solid': [HEART_SOLID],
	home: ['M11 2h2v2h2v2h2v2h2v2h2v2h-2v9H5v-9H3v-2h2V8h2V6h2V4h2V2zm-1 11v8h4v-8h-4z'],
	leaf: ['M12 2h8v8h-2v4h-2v2h-2v2H8v-2H6v-2H4V8h2V6h2V4h4V2zM4 18h4v2H6v2H4v-4z'],
	mic: ['M9 2h6v10H9V2zM6 9h2v4h8V9h2v6h-5v4h3v2H8v-2h3v-4H6V9z'],
	moon: ['M10 2h4v2h-2v2h-2v4h2v4h4v2h4v2h-2v2h-2v2H8v-2H6v-2H4v-2H2V8h2V6h2V4h4V2z'],
	music: ['M10 3h10v12h-2v4h-4v-4h4V8h-6v9h-2v4H6v-4h4V3z'],
	notebook: ['M5 2h15v20H5v-2H3v-2h2v-3H3v-2h2v-3H3V8h2V5H3V3h2V2zm4 4v2h8V6H9zm0 4v2h8v-2H9zm0 4v2h6v-2H9z'],
	play: ['M6 3h3v2h3v2h3v2h3v6h-3v2h-3v2H9v2H6V3z'],
	save: ['M3 3h14v2h2v2h2v14H3V3zm4 2v5h8V5H7zm0 9v5h10v-5H7z'],
	'shopping-bag': ['M8 2h8v4h5v15H3V6h5V2zm2 2v2h4V4h-4z'],
	'shopping-cart': ['M2 3h4v3h15v8H7v2h12v2H5V5H2V3zm4 16h3v3H6v-3zm10 0h3v3h-3v-3z'],
	smartphone: ['M6 2h12v20H6V2zm4 2v1h4V4h-4zm-1 14v2h6v-2H9z'],
	sparkles: ['M11 2h2v5h2v2h5v2h-5v2h-2v5h-2v-5H9v-2H4V9h5V7h2V2zM4 16h2v2h2v2H6v2H4v-2H2v-2h2v-2z'],
	sunglasses: ['M1 8h22v3h-2v5h-8v-4h-2v4H3v-5H1V8z'],
	trophy: ['M6 3h12v2h4v6h-4v2h-2v2h-3v3h4v3H7v-3h4v-3H8v-2H6v-2H2V5h4V3zM4 7v2h2V7H4zm14 0v2h2V7h-2z'],
	user: ['M8 3h8v7H8V3zM4 13h16v8H4v-8z'],
	users: ['M6 4h6v6H6V4zm8 2h5v5h-5V6zM2 13h14v7H2v-7zm15 1h5v6h-5v-6z'],
	video: ['M2 6h14v4l6-3v10l-6-3v4H2V6z'],
	'volume-2': ['M10 4h2v16h-2v-2H8v-2H6v-1H2V9h4V8h2V6h2V4zm5 4h2v8h-2V8zm4-2h2v12h-2V6z'],
	zap: [ZAP_SOLID],
	'zap-solid': [ZAP_SOLID]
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
