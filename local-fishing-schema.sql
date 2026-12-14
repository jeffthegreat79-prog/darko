CREATE TABLE IF NOT EXISTS fish_commands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kick_message_id TEXT UNIQUE,
    username TEXT NOT NULL,
    command TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    claimed_at INTEGER,
    processed_at INTEGER,
    catch_name TEXT,
    catch_rarity TEXT,
    catch_weight REAL,
    catch_coins INTEGER,
    catch_icon TEXT,
    catch_is_trophy INTEGER,
    catch_type TEXT NOT NULL DEFAULT 'fish'
);

CREATE TABLE IF NOT EXISTS kick_auth (
    id INTEGER PRIMARY KEY,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    scope TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hoodie_giveaways (
    id TEXT PRIMARY KEY,
    active INTEGER NOT NULL DEFAULT 0,
    odds_denominator INTEGER NOT NULL DEFAULT 5,
    claimed_by TEXT,
    claimed_at INTEGER,
    created_at INTEGER DEFAULT (unixepoch())
);
