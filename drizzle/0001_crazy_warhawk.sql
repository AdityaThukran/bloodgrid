CREATE TABLE `audit_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`event_type` text NOT NULL,
	`aggregate_id` text NOT NULL,
	`detail` text NOT NULL,
	`evidence_mode` text DEFAULT 'SYNTHETIC' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_blood_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hospital` text NOT NULL,
	`component` text NOT NULL,
	`blood_group` text NOT NULL,
	`units` integer NOT NULL,
	`urgency` text NOT NULL,
	`contact` text NOT NULL,
	`status` text DEFAULT 'Verified' NOT NULL,
	`centre` text DEFAULT 'Regional matching engine' NOT NULL,
	`eta_minutes` integer DEFAULT 45 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_blood_requests`("id", "hospital", "component", "blood_group", "units", "urgency", "contact", "status", "centre", "eta_minutes", "created_at") SELECT "id", "hospital", "component", "blood_group", "units", "urgency", "contact", "status", "centre", "eta_minutes", "created_at" FROM `blood_requests`;--> statement-breakpoint
DROP TABLE `blood_requests`;--> statement-breakpoint
ALTER TABLE `__new_blood_requests` RENAME TO `blood_requests`;--> statement-breakpoint
PRAGMA foreign_keys=ON;