CREATE TABLE jw_users(uid TEXT PRIMARY KEY, login TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, digest TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE jw_sessions(token_hash TEXT PRIMARY KEY, uid TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX jw_expiry ON jw_sessions(expires);
--> statement-breakpoint
CREATE TABLE jw_limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
