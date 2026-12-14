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
