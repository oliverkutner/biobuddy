import * as v from 'valibot';

export const BodyTypeSchema = v.picklist(
	['lean', 'average', 'plus', 'compact'],
	'Select a body composition to calibrate your algorithm.'
);

// Only used for ad targeting satire: it changes which grifts hunt you, never your stats
export const SexSchema = v.picklist(['female', 'male', 'unspecified']);

export const SkinToneSchema = v.picklist(['porcelain', 'warm', 'olive', 'caramel', 'deep']);
export const HairStyleSchema = v.picklist([
	'messy',
	'buzz',
	'crew',
	'sidepart',
	'quiff',
	'mohawk',
	'bob',
	'long',
	'ponytail',
	'bun',
	'curly',
	'afro',
	'bald'
]);
export const HairColorSchema = v.picklist([
	'espresso',
	'black',
	'chestnut',
	'auburn',
	'blonde',
	'platinum',
	'copper',
	'silver',
	'pink',
	'blue',
	'green',
	'lilac'
]);
export const ExpressionSchema = v.picklist(['optimistic', 'skeptical', 'wired', 'chill']);
/** Top (kept as "outfit" so older saves still load) */
export const OutfitSchema = v.picklist([
	'hoodie',
	'tee',
	'athleisure',
	'linen',
	'techvest',
	'turtleneck',
	'blazer',
	'flannel',
	'puffer',
	'tank'
]);
export const PantsSchema = v.picklist([
	'joggers',
	'jeans',
	'chinos',
	'shorts',
	'cargo',
	'leggings',
	'trousers',
	'skirt'
]);
export const ShoesSchema = v.picklist(['sneakers', 'runners', 'boots', 'loafers', 'slides', 'toeshoes']);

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
	sex: v.optional(SexSchema, 'unspecified'),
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
	pants: v.optional(PantsSchema, 'joggers'),
	shoes: v.optional(ShoesSchema, 'sneakers'),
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
			v.pipe(v.string(), v.trim(), v.minLength(2), v.maxLength(24)),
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

export type BodyType = v.InferOutput<typeof BodyTypeSchema>;
export type Sex = v.InferOutput<typeof SexSchema>;
export type SkinTone = v.InferOutput<typeof SkinToneSchema>;
export type HairStyle = v.InferOutput<typeof HairStyleSchema>;
export type HairColor = v.InferOutput<typeof HairColorSchema>;
export type Expression = v.InferOutput<typeof ExpressionSchema>;
export type Outfit = v.InferOutput<typeof OutfitSchema>;
export type Pants = v.InferOutput<typeof PantsSchema>;
export type Shoes = v.InferOutput<typeof ShoesSchema>;
export type StarterItemId = v.InferOutput<typeof StarterItemIdSchema>;
export type BudgetPreset = v.InferOutput<typeof BudgetPresetSchema>;
export type PrimaryGoal = v.InferOutput<typeof PrimaryGoalSchema>;

export type FruitIdSignupInput = v.InferInput<typeof FruitIdSignupSchema>;
export type FruitIdSignupOutput = v.InferOutput<typeof FruitIdSignupSchema>;
export type AvatarBuilderInput = v.InferInput<typeof AvatarBuilderSchema>;
export type AvatarBuilderOutput = v.InferOutput<typeof AvatarBuilderSchema>;
export type CompleteOnboardingOutput = v.InferOutput<typeof CompleteOnboardingSchema>;
