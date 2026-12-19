CREATE TABLE IF NOT EXISTS wank_black_market_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  chance_bps INTEGER NOT NULL DEFAULT 5
    CHECK (chance_bps BETWEEN 0 AND 10000)
);

INSERT OR IGNORE INTO wank_black_market_settings
  (id, chance_bps)
VALUES (1, 5);
