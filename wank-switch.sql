CREATE TABLE IF NOT EXISTS wank_switch (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  scans_enabled INTEGER NOT NULL CHECK(scans_enabled IN (0,1))
);
INSERT OR IGNORE INTO wank_switch(id, scans_enabled) VALUES(1, 1);
