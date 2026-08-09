CREATE TABLE `blood_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hospital` text NOT NULL,
	`component` text NOT NULL,
	`blood_group` text NOT NULL,
	`units` integer NOT NULL,
	`urgency` text NOT NULL,
	`contact` text NOT NULL,
	`status` text DEFAULT 'Matching' NOT NULL,
	`centre` text DEFAULT 'Regional matching engine' NOT NULL,
	`eta_minutes` integer DEFAULT 45 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
