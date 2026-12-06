/**
 * Choice paths: every meaningful choice nudges one of three satirical axes.
 * The finale quotes them back to you ("You financed 4 things…") and picks
 * your ending title from them.
 */
import type { ChoicePath, GameState, NotificationCard, PathTag } from './types';

export type { ChoicePath, PathTag };

export const EMPTY_PATH: ChoicePath = {
	hustle: 0,
	rest: 0,
	hype: 0,
	skeptic: 0,
	leverage: 0,
	cash: 0
};

export function getPath(state: Pick<GameState, 'path'>): ChoicePath {
	return { ...EMPTY_PATH, ...(state.path ?? {}) };
}

export function recordPath(state: GameState, tags: readonly PathTag[]): GameState {
	if (tags.length === 0) return state;
	const path = getPath(state);
	for (const tag of tags) path[tag] += 1;
	return { ...state, path };
}

/** What a feed decision says about you */
export function decisionPathTags(
	card: Pick<NotificationCard, 'id' | 'category'>,
	action: 'adopt' | 'adopt_paylater' | 'dismiss'
): PathTag[] {
	if (action === 'dismiss') return card.category === 'grift' ? ['skeptic'] : [];
	const tags: PathTag[] = [];
	if (card.category === 'grift') tags.push('hype');
	if (card.category === 'fundamental') tags.push('skeptic');
	if (action === 'adopt_paylater' || card.id === 'paylater-wellness-pass') tags.push('leverage');
	return tags;
}

/** A side "dominates" when it leads clearly, not by a single coin flip */
function leads(a: number, b: number): boolean {
	return a >= 3 && a >= b + 2;
}

export type PathLean = 'hustle' | 'rest' | 'hype' | 'skeptic' | 'leverage' | 'cash' | null;

export function dominantPath(path: ChoicePath): {
	work: PathLean;
	belief: PathLean;
	money: PathLean;
} {
	return {
		work: leads(path.hustle, path.rest) ? 'hustle' : leads(path.rest, path.hustle) ? 'rest' : null,
		belief: leads(path.hype, path.skeptic)
			? 'hype'
			: leads(path.skeptic, path.hype)
				? 'skeptic'
				: null,
		money: leads(path.leverage, path.cash)
			? 'leverage'
			: leads(path.cash, path.leverage)
				? 'cash'
				: null
	};
}

const times = (n: number) => (n === 1 ? 'once' : `${n} times`);

/** Three lines that quote your run back to you */
export function pathEpilogue(state: GameState): string[] {
	const p = getPath(state);
	const lean = dominantPath(p);

	const work =
		lean.work === 'hustle'
			? `You said yes to the grind ${times(p.hustle)} and rested ${times(p.rest)}. Your rival noticed. So did your lower back.`
			: lean.work === 'rest'
				? `You chose rest ${times(p.rest)} over the grind. Your cortisol sends a thank-you card.`
				: `Hustle ${p.hustle}, rest ${p.rest}. Balanced, as all things should be. Nobody will post about it.`;

	const belief =
		lean.belief === 'hype'
			? `You bought the hype ${times(p.hype)}. The algorithm named a server rack after you.`
			: lean.belief === 'skeptic'
				? `You scrolled past ${times(p.skeptic)} worth of miracle pitches. A mushroom-coffee startup lost its seed round.`
				: `Hype ${p.hype}, skepticism ${p.skeptic}. You trusted the feed exactly as much as it deserved: sometimes.`;

	const money =
		lean.money === 'leverage'
			? `You financed ${p.leverage} ${p.leverage === 1 ? 'purchase' : 'purchases'} in four painless* installments. *Painful.`
			: lean.money === 'cash'
				? `You paid cash ${times(p.cash)}. Boring. Solvent. Free.`
				: `Leverage ${p.leverage}, cash ${p.cash}. Your credit score shrugs.`;

	return [work, belief, money];
}

/** The goal you picked at character creation, graded */
export function goalVerdict(state: GameState): { met: boolean; text: string } {
	switch (state.avatar.primaryGoal) {
		case 'sleep': {
			const met = state.energy >= 60;
			return {
				met,
				text: met
					? `Goal met: you slept like a mammal (Energy ${state.energy.toFixed(0)}).`
					: `Goal missed: "sleep like a mammal" ended at Energy ${state.energy.toFixed(0)}.`
			};
		}
		case 'longevity': {
			const bio = state.bioAge ?? 30;
			const met = bio <= 29;
			return {
				met,
				text: met
					? `Goal met: Bio-Age ${bio.toFixed(1)}. You may outlive your enemies.`
					: `Goal missed: Bio-Age ${bio.toFixed(1)}. Your enemies remain on schedule.`
			};
		}
		case 'aesthetics': {
			const spent = state.totalSpentOnGrifts ?? 0;
			const met = spent <= 40;
			return {
				met,
				text: met
					? `Goal met: you survived BrainTok on $${spent.toFixed(0)} of grifts.`
					: `Goal missed: BrainTok took $${spent.toFixed(0)} off you.`
			};
		}
		case 'sanity':
		default: {
			const met = state.debt <= 0;
			return {
				met,
				text: met
					? 'Goal met: debt-free. The pastel loan app misses you.'
					: `Goal missed: $${state.debt.toFixed(0)} of debt is still following you home.`
			};
		}
	}
}
