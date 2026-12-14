CREATE TABLE IF NOT EXISTS dinko_settlements (
    kick_message_id TEXT PRIMARY KEY NOT NULL,
    settlement_token TEXT NOT NULL UNIQUE,
    player_username TEXT NOT NULL
);
