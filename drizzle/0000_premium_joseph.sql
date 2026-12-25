CREATE TABLE `traces` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`model` text NOT NULL,
	`duration` real NOT NULL,
	`units` integer NOT NULL,
	`gap` integer NOT NULL
);
