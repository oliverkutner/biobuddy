CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`day_start` integer NOT NULL,
	`day_end` integer NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`summary_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`mode` text DEFAULT 'guest' NOT NULL,
	`handle` text NOT NULL,
	`email` text,
	`password_hash` text,
	`consent_biological_backup` integer DEFAULT false NOT NULL,
	`consent_algorithmic_nudges` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`display_name` text NOT NULL,
	`avatar_json` text NOT NULL,
	`day` integer DEFAULT 1 NOT NULL,
	`vitality` real DEFAULT 62 NOT NULL,
	`energy` real DEFAULT 58 NOT NULL,
	`stress` real DEFAULT 38 NOT NULL,
	`cash` real DEFAULT 260 NOT NULL,
	`debt` real DEFAULT 0 NOT NULL,
	`debt_apr` real DEFAULT 0.299 NOT NULL,
	`daily_income` real DEFAULT 42 NOT NULL,
	`daily_living_cost` real DEFAULT 34 NOT NULL,
	`routine_minutes` real DEFAULT 10 NOT NULL,
	`friction_tolerance` real DEFAULT 50 NOT NULL,
	`max_slots` integer DEFAULT 3 NOT NULL,
	`active_habits_json` text DEFAULT '[]' NOT NULL,
	`dismissed_ids_json` text DEFAULT '[]' NOT NULL,
	`rng_seed` integer DEFAULT 1337 NOT NULL,
	`total_spent_on_grifts` real DEFAULT 0 NOT NULL,
	`total_interest_paid` real DEFAULT 0 NOT NULL,
	`total_fundamentals_adopted` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`day` integer NOT NULL,
	`vitality` real NOT NULL,
	`energy` real NOT NULL,
	`stress` real NOT NULL,
	`cash` real NOT NULL,
	`debt` real NOT NULL,
	`net_worth` real NOT NULL,
	`routine_minutes` real NOT NULL,
	`event_note` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`run_id`) REFERENCES `runs`(`id`) ON UPDATE no action ON DELETE cascade
);
