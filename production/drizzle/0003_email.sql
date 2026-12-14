ALTER TABLE jw_users ADD COLUMN verified_email TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX jw_email ON jw_users(verified_email);
--> statement-breakpoint
CREATE TABLE jw_mail_tokens (recipient TEXT, purpose TEXT, uid TEXT, proof TEXT, expires INTEGER, generation INTEGER, tries INTEGER, PRIMARY KEY(recipient,purpose));
