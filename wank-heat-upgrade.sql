CREATE TABLE IF NOT EXISTS wank_rarity_heat (id INTEGER PRIMARY KEY CHECK(id=1),
common_gain INTEGER NOT NULL DEFAULT 15 CHECK(common_gain BETWEEN 0 AND 100),
common_max_pct INTEGER NOT NULL DEFAULT 0 CHECK(common_max_pct BETWEEN 0 AND 100),
uncommon_gain INTEGER NOT NULL DEFAULT 20 CHECK(uncommon_gain BETWEEN 0 AND 100),
uncommon_max_pct INTEGER NOT NULL DEFAULT 0 CHECK(uncommon_max_pct BETWEEN 0 AND 100),
rare_gain INTEGER NOT NULL DEFAULT 30 CHECK(rare_gain BETWEEN 0 AND 100),
rare_max_pct INTEGER NOT NULL DEFAULT 0 CHECK(rare_max_pct BETWEEN 0 AND 100),
epic_gain INTEGER NOT NULL DEFAULT 45 CHECK(epic_gain BETWEEN 0 AND 100),
epic_max_pct INTEGER NOT NULL DEFAULT 5 CHECK(epic_max_pct BETWEEN 0 AND 100),
legendary_gain INTEGER NOT NULL DEFAULT 65 CHECK(legendary_gain BETWEEN 0 AND 100),
legendary_max_pct INTEGER NOT NULL DEFAULT 25 CHECK(legendary_max_pct BETWEEN 0 AND 100),
mythical_gain INTEGER NOT NULL DEFAULT 85 CHECK(mythical_gain BETWEEN 0 AND 100),
mythical_max_pct INTEGER NOT NULL DEFAULT 50 CHECK(mythical_max_pct BETWEEN 0 AND 100),
black_market_gain INTEGER NOT NULL DEFAULT 100 CHECK(black_market_gain BETWEEN 0 AND 100),
black_market_max_pct INTEGER NOT NULL DEFAULT 100 CHECK(black_market_max_pct BETWEEN 0 AND 100));
INSERT OR IGNORE INTO wank_rarity_heat(id) VALUES(1);
UPDATE wank_heat_settings SET decay_per_minute=1 WHERE id=1;
