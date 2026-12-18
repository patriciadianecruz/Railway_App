-- Run only after backing up the legacy central User/Post tables.
-- This intentionally removes profile data from the central database.
DROP TABLE IF EXISTS "Post";
DROP TABLE IF EXISTS "User";

CREATE TABLE IF NOT EXISTS auth_accounts (
  uid text PRIMARY KEY,
  username text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  database_name text NOT NULL UNIQUE,
  is_active integer NOT NULL DEFAULT 1
);
