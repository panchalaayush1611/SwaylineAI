CREATE TABLE vault (owner TEXT NOT NULL, service TEXT NOT NULL, secret TEXT NOT NULL, revision TEXT NOT NULL, PRIMARY KEY(owner,service));
--> statement-breakpoint
CREATE TABLE handshakes (nonce TEXT PRIMARY KEY, owner TEXT NOT NULL, service TEXT NOT NULL, expires BIGINT NOT NULL);
--> statement-breakpoint
CREATE TABLE limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires BIGINT NOT NULL);
--> statement-breakpoint
CREATE TABLE requests (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, company TEXT NOT NULL, created TEXT NOT NULL, stage TEXT NOT NULL, source TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE support (id TEXT PRIMARY KEY, email TEXT NOT NULL, company TEXT NOT NULL, created TEXT NOT NULL, stage TEXT NOT NULL, source TEXT NOT NULL);
