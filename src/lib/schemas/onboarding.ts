import * as v from 'valibot';

export const BodyTypeSchema = v.picklist(
	['lean', 'average', 'plus', 'compact'],
	'Select a body composition to calibrate your algorithm.'
);

export const SkinToneSchema = v.picklist(['porcelain', 'warm', 'olive', 'caramel', 'deep']);
export const HairStyleSchema = v.picklist(['messy', 'buzz', 'bob', 'bun', 'curly']);
export const HairColorSchema = v.picklist(['espresso', 'chestnut', 'blonde', 'copper', 'silver']);
export const ExpressionSchema = v.picklist(['optimistic', 'skeptical', 'wired', 'chill']);
export const OutfitSchema = v.picklist(['hoodie', 'athleisure', 'linen', 'techvest']);

export const StarterItemIdSchema = v.picklist([
	'water-bottle',
	'cheap-sneakers',
	'knockoff-glasses',
	'notebook'
]);

export const BudgetPresetSchema = v.picklist([
	'broke-intern',
	'mid-burnout',
	'credit-curious',
	'night-shift',
	'suburban-parent',
	'nomad-minimalist'
]);

export const PrimaryGoalSchema = v.picklist(['sleep', 'longevity', 'aesthetics', 'sanity']);

export const FruitIdSignupSchema = v.object({
	handle: v.pipe(
		v.string('Enter a FruitID handle.'),
		v.trim(),
		v.minLength(3, 'Handle must be at least 3 characters.'),
		v.maxLength(24, 'Handle must be 24 characters or fewer.'),
		v.regex(/^[a-z0-9._-]+$/i, 'Use only letters, numbers, dots, underscores, or hyphens.')
	),
	email: v.pipe(
		v.string('Enter your FruitID email.'),
		v.trim(),
		v.nonEmpty('Enter your FruitID email.'),
		v.email('Enter a valid email address (e.g. alex@fruitid.bio).')
	),
	password: v.pipe(
		v.string('Create a FruitID password.'),
		v.minLength(8, 'Password must be at least 8 characters.'),
		v.check((val) => /[A-Z]/.test(val), 'Include at least 1 uppercase letter.'),
		v.check((val) => /[0-9]/.test(val), 'Include at least 1 number.'),
		v.check(
			(val) => /[^A-Za-z0-9]/.test(val),
			'Include at least 1 special character (!@#$) to ward off bio-hackers.'
		)
	),
	consentBiologicalBackup: v.boolean(),
	consentAlgorithmicNudges: v.boolean(),
	acceptTerms: v.pipe(
		v.boolean(),
		v.check(
			(val) => val === true,
			'You must accept the FruitID Bio-Arbitration & Placebo Waiver to proceed.'
		)
	)
});

export const AvatarStep1Schema = v.object({
	displayName: v.pipe(
		v.string('Name your test subject.'),
		v.trim(),
		v.minLength(2, 'Display name needs at least 2 characters.'),
		v.maxLength(24, 'Keep display name under 24 characters.')
	),
	bodyType: BodyTypeSchema,
	heightCm: v.optional(v.pipe(v.number(), v.minValue(150), v.maxValue(200)), 175),
	muscle: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(100)), 45),
	bodyFat: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(100)), 35)
});

export function deriveBodyTypeFromSliders(
	heightCm: number,
	muscle: number,
	bodyFat: number
): BodyType {
	if (heightCm <= 165) return 'compact';
	if (bodyFat >= 64) return 'plus';
	if (bodyFat <= 28 && muscle <= 58) return 'lean';
	return 'average';
}

export const AvatarStep2Schema = v.object({
	skinTone: SkinToneSchema,
	hairStyle: HairStyleSchema,
	hairColor: HairColorSchema,
	expression: ExpressionSchema,
	outfit: OutfitSchema,
	starterItems: v.pipe(
		v.array(StarterItemIdSchema),
		v.minLength(1, 'Pick at least 1 starter item from the thrift bin.'),
		v.maxLength(2, 'Limited stash: choose at most 2 starter items.')
	)
});

export const AvatarStep3Schema = v.object({
	budgetPreset: BudgetPresetSchema,
	primaryGoal: PrimaryGoalSchema
});

export const AvatarBuilderSchema = v.object({
	...AvatarStep1Schema.entries,
	...AvatarStep2Schema.entries,
	...AvatarStep3Schema.entries
});

export const AccountPayloadSchema = v.variant('mode', [
	v.object({
		mode: v.literal('fruitid'),
		...FruitIdSignupSchema.entries
	}),
	v.object({
		mode: v.literal('guest'),
		handle: v.optional(
			v.pipe(
				v.string(),
				v.trim(),
				v.minLength(2),
				v.maxLength(24)
			),
			'guest_subject'
		),
		consentBiologicalBackup: v.optional(v.boolean(), false),
		consentAlgorithmicNudges: v.optional(v.boolean(), true)
	})
]);

export const CompleteOnboardingSchema = v.object({
	account: AccountPayloadSchema,
	avatar: AvatarBuilderSchema
});

export const DecisionPayloadSchema = v.object({
	cardId: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64)),
	action: v.picklist(['adopt', 'adopt_paylater', 'dismiss'])
});

export const FastForwardPayloadSchema = v.object({
	days: v.picklist([1, 7, 30, 180])
});

export const ManageRunPayloadSchema = v.variant('kind', [
	v.object({
		kind: v.literal('drop_habit'),
		habitId: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(64))
	}),
	v.object({
		kind: v.literal('pay_debt'),
		amount: v.pipe(v.number(), v.finite(), v.minValue(10, 'Minimum payment is $10.'))
	})
]);

export type BodyType = v.InferOutput<typeof BodyTypeSchema>;
export type SkinTone = v.InferOutput<typeof SkinToneSchema>;
export type HairStyle = v.InferOutput<typeof HairStyleSchema>;
export type HairColor = v.InferOutput<typeof HairColorSchema>;
export type Expression = v.InferOutput<typeof ExpressionSchema>;
export type Outfit = v.InferOutput<typeof OutfitSchema>;
export type StarterItemId = v.InferOutput<typeof StarterItemIdSchema>;
export type BudgetPreset = v.InferOutput<typeof BudgetPresetSchema>;
export type PrimaryGoal = v.InferOutput<typeof PrimaryGoalSchema>;

export type FruitIdSignupInput = v.InferInput<typeof FruitIdSignupSchema>;
export type FruitIdSignupOutput = v.InferOutput<typeof FruitIdSignupSchema>;
export type AvatarBuilderInput = v.InferInput<typeof AvatarBuilderSchema>;
export type AvatarBuilderOutput = v.InferOutput<typeof AvatarBuilderSchema>;
export type CompleteOnboardingOutput = v.InferOutput<typeof CompleteOnboardingSchema>;
export type DecisionPayload = v.InferOutput<typeof DecisionPayloadSchema>;
export type FastForwardPayload = v.InferOutput<typeof FastForwardPayloadSchema>;
export type ManageRunPayload = v.InferOutput<typeof ManageRunPayloadSchema>;
