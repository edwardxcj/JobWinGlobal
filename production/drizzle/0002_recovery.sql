ALTER TABLE jw_users ADD COLUMN recovery_hash TEXT;
--> statement-breakpoint
ALTER TABLE jw_users ADD COLUMN generation INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE jw_sessions ADD COLUMN generation INTEGER NOT NULL DEFAULT 0;
