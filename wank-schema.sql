CREATE TABLE IF NOT EXISTS player_garage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    vehicle_id TEXT NOT NULL,
    vehicle_name TEXT NOT NULL,
    rarity TEXT NOT NULL,
    value INTEGER NOT NULL,
    discovered_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wank_cooldowns (
    username TEXT PRIMARY KEY NOT NULL,
    last_scan_at INTEGER NOT NULL,
    scan_token TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wank_scan_requests (
    message_id TEXT PRIMARY KEY NOT NULL,
    scan_token TEXT NOT NULL,
    received_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wank_sales (
    garage_id INTEGER PRIMARY KEY,
    request_id TEXT NOT NULL UNIQUE,
    sale_token TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    kick_user_id INTEGER NOT NULL,
    player_username TEXT NOT NULL,
    vehicle_id TEXT NOT NULL,
    payout INTEGER NOT NULL CHECK(payout > 0),
    sold_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wank_achievement_claims (
    username TEXT COLLATE NOCASE NOT NULL,
    kick_user_id INTEGER NOT NULL,
    milestone INTEGER NOT NULL,
    reward INTEGER NOT NULL CHECK(reward > 0),
    claim_token TEXT NOT NULL UNIQUE,
    player_username TEXT NOT NULL,
    claimed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (username, milestone),
    UNIQUE (kick_user_id, milestone)
);

CREATE INDEX IF NOT EXISTS idx_wank_garage_owner_vehicle
ON player_garage (username COLLATE NOCASE, vehicle_id);
