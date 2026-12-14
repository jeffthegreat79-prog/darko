CREATE TABLE IF NOT EXISTS fish_shop_requests (
    message_id TEXT PRIMARY KEY NOT NULL,
    purchase_token TEXT NOT NULL UNIQUE,
    player_username TEXT NOT NULL,
    item_type TEXT NOT NULL,
    item_name TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK(cost >= 0),
    outcome TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
