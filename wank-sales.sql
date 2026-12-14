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
