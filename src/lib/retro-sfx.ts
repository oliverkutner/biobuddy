import type { RoomObjectId } from '#lib/sim/types.js';

const MUTE_KEY = 'biobuddy-muted';

class RetroSfx {
	private ctx: AudioContext | null = null;
	private muted = false;

	constructor() {
		if (typeof window !== 'undefined') {
			this.muted = localStorage.getItem(MUTE_KEY) === 'true';
		}
	}

	isMuted(): boolean {
		return this.muted;
	}

	setMuted(next: boolean): void {
		this.muted = next;
		if (typeof window !== 'undefined') {
			localStorage.setItem(MUTE_KEY, String(next));
		}
	}

	private getContext(): AudioContext | null {
		if (this.muted || typeof window === 'undefined') return null;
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

	private tone(
		freq: number,
		startOffset: number,
		duration: number,
		type: OscillatorType = 'square',
		volume = 0.045
	): void {
		const ctx = this.getContext();
		if (!ctx) return;
		const now = ctx.currentTime + startOffset;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, now);

		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.linearRampToValueAtTime(volume, now + 0.008);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now);
		osc.stop(now + duration + 0.02);
	}

	playAdopt(): void {
		this.tone(440, 0, 0.065, 'square', 0.035);
		this.tone(659.25, 0.06, 0.09, 'square', 0.035);
	}

	playDismiss(): void {
		this.tone(240, 0, 0.055, 'triangle', 0.04);
		this.tone(180, 0.045, 0.06, 'triangle', 0.03);
	}

	playFastForward(): void {
		this.tone(330, 0, 0.045, 'square', 0.03);
		this.tone(440, 0.05, 0.045, 'square', 0.03);
		this.tone(587.33, 0.1, 0.075, 'square', 0.032);
	}

	playBlocked(): void {
		this.tone(175, 0, 0.06, 'square', 0.03);
		this.tone(145, 0.075, 0.08, 'square', 0.03);
	}

	playRoomObject(id: RoomObjectId): void {
		switch (id) {
			case 'bed':
				// Cozy soft lullaby triad
				this.tone(523.25, 0, 0.09, 'triangle', 0.05);
				this.tone(392.0, 0.085, 0.11, 'triangle', 0.045);
				this.tone(329.63, 0.175, 0.14, 'triangle', 0.04);
				break;
			case 'kitchen':
				// Crisp upbeat replenish blip
				this.tone(493.88, 0, 0.06, 'triangle', 0.05);
				this.tone(587.33, 0.06, 0.06, 'triangle', 0.05);
				this.tone(783.99, 0.12, 0.09, 'triangle', 0.045);
				break;
			case 'workout':
				// Energetic retro power-up step
				this.tone(329.63, 0, 0.06, 'square', 0.032);
				this.tone(440, 0.06, 0.06, 'square', 0.032);
				this.tone(659.25, 0.12, 0.1, 'square', 0.035);
				break;
			case 'desk':
				// Classic retro coin earn chime
				this.tone(987.77, 0, 0.055, 'square', 0.03);
				this.tone(1318.51, 0.055, 0.13, 'square', 0.032);
				break;
			case 'shelf':
				// Crisp cupboard latch & inventory pop
				this.tone(392.0, 0, 0.045, 'triangle', 0.045);
				this.tone(587.33, 0.045, 0.07, 'triangle', 0.04);
				break;
			case 'poster':
				// Uplifting 3-note inspiration sparkle
				this.tone(523.25, 0, 0.05, 'triangle', 0.045);
				this.tone(659.25, 0.05, 0.05, 'triangle', 0.045);
				this.tone(1046.5, 0.1, 0.1, 'triangle', 0.04);
				break;
			case 'pet':
				// Cute retro cat purr-chirp
				this.tone(659.25, 0, 0.045, 'sine', 0.05);
				this.tone(880, 0.045, 0.06, 'sine', 0.048);
				this.tone(1174.66, 0.1, 0.075, 'triangle', 0.04);
				break;
			case 'mirror':
				// Crisp vanity sparkle
				this.tone(587.33, 0, 0.045, 'triangle', 0.04);
				this.tone(880, 0.05, 0.07, 'triangle', 0.038);
				break;
		}
	}

	playPhoneToggle(): void {
		this.tone(523.25, 0, 0.04, 'triangle', 0.038);
		this.tone(783.99, 0.04, 0.055, 'triangle', 0.032);
	}

	playWin(): void {
		this.tone(523.25, 0, 0.08, 'square', 0.035);
		this.tone(659.25, 0.08, 0.08, 'square', 0.035);
		this.tone(783.99, 0.16, 0.08, 'square', 0.035);
		this.tone(1046.5, 0.24, 0.18, 'square', 0.04);
	}

	playLose(): void {
		this.tone(329.63, 0, 0.1, 'sawtooth', 0.03);
		this.tone(277.18, 0.11, 0.1, 'sawtooth', 0.03);
		this.tone(220.0, 0.22, 0.22, 'sawtooth', 0.035);
	}
}

export const retroSfx = new RetroSfx();
