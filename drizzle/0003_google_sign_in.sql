ALTER TABLE accounts ADD COLUMN google_sub TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX accounts_google_sub_unique ON accounts (google_sub);
--> statement-breakpoint
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
