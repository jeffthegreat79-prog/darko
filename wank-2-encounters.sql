CREATE TABLE IF NOT EXISTS wank_encounter_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),

  enabled INTEGER NOT NULL DEFAULT 0
    CHECK (enabled IN (0, 1)),

  police_base INTEGER NOT NULL DEFAULT 2
    CHECK (police_base BETWEEN 0 AND 100),

  police_heat_bonus INTEGER NOT NULL DEFAULT 28
    CHECK (police_heat_bonus BETWEEN 0 AND 100),

  gang_base INTEGER NOT NULL DEFAULT 1
    CHECK (gang_base BETWEEN 0 AND 100),

  gang_heat_bonus INTEGER NOT NULL DEFAULT 14
    CHECK (gang_heat_bonus BETWEEN 0 AND 100),

  empty_chance INTEGER NOT NULL DEFAULT 10
    CHECK (empty_chance BETWEEN 0 AND 100),

  police_fine_percent INTEGER NOT NULL DEFAULT 15
    CHECK (police_fine_percent BETWEEN 0 AND 100),

  police_fine_max INTEGER NOT NULL DEFAULT 500
    CHECK (police_fine_max >= 0),

  gang_loss_percent INTEGER NOT NULL DEFAULT 10
    CHECK (gang_loss_percent BETWEEN 0 AND 100),

  gang_loss_max INTEGER NOT NULL DEFAULT 300
    CHECK (gang_loss_max >= 0),

  CHECK (
    police_base + police_heat_bonus +
    gang_base + gang_heat_bonus +
    empty_chance <= 100
  )
);

INSERT OR IGNORE INTO wank_encounter_settings (id)
VALUES (1);

CREATE TABLE IF NOT EXISTS wank_scan_outcomes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scan_token TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL COLLATE NOCASE,

  outcome TEXT NOT NULL CHECK (
    outcome IN ('vehicle', 'police', 'gang', 'empty')
  ),

  heat REAL NOT NULL CHECK (heat BETWEEN 0 AND 100),

  coins_lost INTEGER NOT NULL DEFAULT 0
    CHECK (coins_lost >= 0),

  garage_id INTEGER,

  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wank_outcomes_username
ON wank_scan_outcomes (username, id);