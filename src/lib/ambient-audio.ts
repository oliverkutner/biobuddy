import type { WeatherKind } from '#lib/sim/types.js';

const MUSIC_KEY = 'biobuddy-lofi-music';

// Cozy lo-fi pentatonic chord progression (Cmaj9 -> Am9 -> Fmaj7 -> G6)
const CHORDS: number[][] = [
	[261.63, 329.63, 392.0, 493.88],
	[220.0, 261.63, 329.63, 392.0],
	[174.61, 220.0, 261.63, 329.63],
	[196.0, 246.94, 293.66, 329.63]
];

class AmbientAudioEngine {
	private ctx: AudioContext | null = null;
	private enabled = false;
	private weather: WeatherKind = 'sunny';
	private stepTimer: ReturnType<typeof setInterval> | null = null;
	private rainNode: AudioBufferSourceNode | null = null;
	private rainGain: GainNode | null = null;
	private stepIdx = 0;

	constructor() {
		if (typeof window !== 'undefined') {
			this.enabled = localStorage.getItem(MUSIC_KEY) === 'true';
		}
	}

	isEnabled(): boolean {
		return this.enabled;
	}

	setWeather(next: WeatherKind): void {
		this.weather = next;
		this.syncRainLevel();
	}

	toggle(): boolean {
		this.setEnabled(!this.enabled);
		return this.enabled;
	}

	setEnabled(next: boolean): void {
		this.enabled = next;
		if (typeof window !== 'undefined') {
			localStorage.setItem(MUSIC_KEY, String(next));
		}
		if (next) this.start();
		else this.stop();
	}

	private ensureContext(): AudioContext | null {
		if (typeof window === 'undefined') return null;
		if (!this.ctx) {
			const AudioCtx =
				window.AudioContext ||
				(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!AudioCtx) return null;
			this.ctx = new AudioCtx();
		}
		if (this.ctx.state === 'suspended') {
			void this.ctx.resume();
		}
		return this.ctx;
	}

	private playSoftNote(freq: number, duration: number, volume = 0.022): void {
		const ctx = this.ctx;
		if (!ctx || !this.enabled) return;
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		const filter = ctx.createBiquadFilter();
		const gain = ctx.createGain();

		osc.type = 'triangle';
		osc.frequency.setValueAtTime(freq, now);

		filter.type = 'lowpass';
		filter.frequency.setValueAtTime(920, now);

		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.linearRampToValueAtTime(volume, now + 0.04);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

		osc.connect(filter);
		filter.connect(gain);
		gain.connect(ctx.destination);

		osc.start(now);
		osc.stop(now + duration + 0.05);
	}

	private startRainNoise(): void {
		const ctx = this.ctx;
		if (!ctx || this.rainNode) return;
		const bufferSize = ctx.sampleRate * 2;
		const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
		const data = buffer.getChannelData(0);
		let b0 = 0;
		let b1 = 0;
		let b2 = 0;
		for (let i = 0; i < bufferSize; i++) {
			const white = Math.random() * 2 - 1;
			b0 = 0.997 * b0 + white * 0.029;
			b1 = 0.985 * b1 + white * 0.032;
			b2 = 0.95 * b2 + white * 0.048;
			data[i] = (b0 + b1 + b2 + white * 0.015) * 0.35;
		}

		const src = ctx.createBufferSource();
		src.buffer = buffer;
		src.loop = true;

		const filter = ctx.createBiquadFilter();
		filter.type = 'bandpass';
		filter.frequency.setValueAtTime(1100, ctx.currentTime);
		filter.Q.setValueAtTime(0.6, ctx.currentTime);

		const gain = ctx.createGain();
		gain.gain.setValueAtTime(this.weather === 'rainy' ? 0.035 : 0.0001, ctx.currentTime);

		src.connect(filter);
		filter.connect(gain);
		gain.connect(ctx.destination);
		src.start();

		this.rainNode = src;
		this.rainGain = gain;
	}

	private syncRainLevel(): void {
		if (!this.ctx || !this.rainGain) return;
		const target = this.enabled && this.weather === 'rainy' ? 0.035 : 0.0001;
		this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
	}

	start(): void {
		if (!this.enabled) return;
		const ctx = this.ensureContext();
		if (!ctx) return;
		this.startRainNoise();
		this.syncRainLevel();

		if (this.stepTimer) return;
		this.stepTimer = setInterval(() => {
			if (!this.enabled) return;
			const chord = CHORDS[Math.floor(this.stepIdx / 4) % CHORDS.length];
			const noteIdx = this.stepIdx % 4;
			if (noteIdx === 0) {
				// Soft bass root + warm top voice
				this.playSoftNote(chord[0] * 0.5, 1.3, 0.024);
				this.playSoftNote(chord[2], 0.9, 0.015);
			} else if (noteIdx === 2) {
				this.playSoftNote(chord[3], 0.85, 0.014);
			} else if (noteIdx === 3) {
				this.playSoftNote(chord[1], 0.7, 0.012);
			}
			this.stepIdx = (this.stepIdx + 1) % 16;
		}, 410);
	}

	stop(): void {
		if (this.stepTimer) {
			clearInterval(this.stepTimer);
			this.stepTimer = null;
		}
		if (this.rainNode) {
			try {
				this.rainNode.stop();
			} catch {
				// Already stopped
			}
			this.rainNode.disconnect();
			this.rainNode = null;
		}
		if (this.rainGain) {
			this.rainGain.disconnect();
			this.rainGain = null;
		}
	}
}

export const ambientAudio = new AmbientAudioEngine();
