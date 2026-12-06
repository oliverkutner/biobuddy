import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const players = sqliteTable('players', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	mode: text('mode').notNull().default('guest'),
	handle: text('handle').notNull(),
	email: text('email'),
	passwordHash: text('password_hash'),
	consentBiologicalBackup: integer('consent_biological_backup', { mode: 'boolean' })
		.notNull()
		.default(false),
	consentAlgorithmicNudges: integer('consent_algorithmic_nudges', { mode: 'boolean' })
		.notNull()
		.default(true),
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const runs = sqliteTable('runs', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	playerId: text('player_id')
		.notNull()
		.references(() => players.id, { onDelete: 'cascade' }),
	displayName: text('display_name').notNull(),
	avatarJson: text('avatar_json').notNull(),
	day: integer('day').notNull().default(1),
	vitality: real('vitality').notNull().default(62),
	energy: real('energy').notNull().default(58),
	stress: real('stress').notNull().default(38),
	cash: real('cash').notNull().default(260),
	debt: real('debt').notNull().default(0),
	debtApr: real('debt_apr').notNull().default(0.299),
	dailyIncome: real('daily_income').notNull().default(42),
	dailyLivingCost: real('daily_living_cost').notNull().default(34),
	routineMinutes: real('routine_minutes').notNull().default(10),
	frictionTolerance: real('friction_tolerance').notNull().default(50),
	maxSlots: integer('max_slots').notNull().default(3),
	activeHabitsJson: text('active_habits_json').notNull().default('[]'),
	dismissedIdsJson: text('dismissed_ids_json').notNull().default('[]'),
	rngSeed: integer('rng_seed').notNull().default(1337),
	totalSpentOnGrifts: real('total_spent_on_grifts').notNull().default(0),
	totalInterestPaid: real('total_interest_paid').notNull().default(0),
	totalFundamentalsAdopted: integer('total_fundamentals_adopted').notNull().default(0),
	status: text('status').notNull().default('active'),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const snapshots = sqliteTable('snapshots', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	runId: text('run_id')
		.notNull()
		.references(() => runs.id, { onDelete: 'cascade' }),
	day: integer('day').notNull(),
	vitality: real('vitality').notNull(),
	energy: real('energy').notNull(),
	stress: real('stress').notNull(),
	cash: real('cash').notNull(),
	debt: real('debt').notNull(),
	netWorth: real('net_worth').notNull(),
	routineMinutes: real('routine_minutes').notNull(),
	eventNote: text('event_note').notNull().default(''),
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const auditLogs = sqliteTable('audit_logs', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	runId: text('run_id')
		.notNull()
		.references(() => runs.id, { onDelete: 'cascade' }),
	dayStart: integer('day_start').notNull(),
	dayEnd: integer('day_end').notNull(),
	kind: text('kind').notNull(),
	title: text('title').notNull(),
	summaryJson: text('summary_json').notNull(),
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type PlayerRow = typeof players.$inferSelect;
export type RunRow = typeof runs.$inferSelect;
export type SnapshotRow = typeof snapshots.$inferSelect;
export type AuditLogRow = typeof auditLogs.$inferSelect;
