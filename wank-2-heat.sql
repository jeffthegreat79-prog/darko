CREATE TABLE IF NOT EXISTS wank_heat (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  heat REAL NOT NULL DEFAULT 0
    CHECK (heat >= 0 AND heat <= 100),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wank_heat_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),

  heat_per_scan INTEGER NOT NULL DEFAULT 15
    CHECK (heat_per_scan BETWEEN 0 AND 100),

  decay_per_minute INTEGER NOT NULL DEFAULT 3
    CHECK (decay_per_minute BETWEEN 0 AND 100)
);

INSERT OR IGNORE INTO wank_heat_settings (
  id,
  heat_per_scan,
  decay_per_minute
)
VALUES (1, 15, 3);