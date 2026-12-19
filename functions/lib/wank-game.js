

import { scanVehicle, scanBlackMarketVehicle } from './wank.js'

export const WANK_COOLDOWN_MS = 180000

export async function performVehicleScan(
  db,
  username,
  messageId = crypto.randomUUID()
) {
  const now = Date.now()
  const token = crypto.randomUUID()
  const blackMarketSettings = await db.prepare(`
    SELECT chance_bps
    FROM wank_black_market_settings
    WHERE id = 1
  `).first()

  const blackMarketChance = Number(
    blackMarketSettings?.chance_bps ?? 0
  )

  const vehicle =
    Math.random() * 10000 < blackMarketChance
      ? scanBlackMarketVehicle()
      : scanVehicle()
  const roll = Math.random() * 100

  const [
    request,
    reservation,
    heatUpdate,
    outcomeInsert,
    penalty,
    award,
    garageLink,
    cooldown,
    outcomeResult
  ] = await db.batch([

    // Prevent duplicate requests.
    db.prepare(`
      INSERT OR IGNORE INTO wank_scan_requests
        (message_id, scan_token)
      VALUES (?, ?)
    `).bind(messageId, token),

    // Reserve the scan cooldown.
    db.prepare(`
      INSERT INTO wank_cooldowns
        (username, last_scan_at, scan_token)
      SELECT ?, ?, ?
      WHERE EXISTS (
        SELECT 1 FROM wank_scan_requests
        WHERE message_id = ? AND scan_token = ?
      )
      ON CONFLICT(username) DO UPDATE SET
        last_scan_at = excluded.last_scan_at,
        scan_token = excluded.scan_token
      WHERE wank_cooldowns.last_scan_at <= ?
    `).bind(
      username,
      now,
      token,
      messageId,
      token,
      now - WANK_COOLDOWN_MS
    ),

    // Cool down existing heat and add scan heat.
    db.prepare(`
      INSERT INTO wank_heat
        (username, heat, updated_at)
      SELECT ?, heat_per_scan, ?
      FROM wank_heat_settings
      WHERE id = 1
        AND EXISTS (
          SELECT 1 FROM wank_cooldowns
          WHERE username = ? AND scan_token = ?
        )

      ON CONFLICT(username) DO UPDATE SET
        heat = MIN(
          100,
          MAX(
            0,
            wank_heat.heat -
            (
              MAX(
                0,
                excluded.updated_at -
                wank_heat.updated_at
              ) / 60000.0
            ) * (
              SELECT decay_per_minute
              FROM wank_heat_settings
              WHERE id = 1
            )
          ) + excluded.heat
        ),
        updated_at = excluded.updated_at
    `).bind(username, now, username, token),

    // Determine and record the scan outcome.
    db.prepare(`
      WITH inputs AS (
        SELECT
          h.heat,
          s.*,
          ? AS roll,

          MAX(0, COALESCE((
            SELECT p.coins
            FROM players p
            WHERE p.username = ? COLLATE NOCASE
            ORDER BY (p.username = ?) DESC, p.username
            LIMIT 1
          ), 0)) AS balance

        FROM wank_heat h
        CROSS JOIN wank_encounter_settings s

        WHERE h.username = ? COLLATE NOCASE
          AND s.id = 1
          AND EXISTS (
            SELECT 1 FROM wank_cooldowns
            WHERE username = ? AND scan_token = ?
          )
      ),

      chances AS (
        SELECT *,
          police_base +
            police_heat_bonus * heat / 100.0
            AS police_chance,

          gang_base +
            gang_heat_bonus * heat / 100.0
            AS gang_chance

        FROM inputs
      ),

      picked AS (
        SELECT *,
          CASE
            WHEN enabled = 0 THEN 'vehicle'
            WHEN roll < police_chance THEN 'police'
            WHEN roll < police_chance + gang_chance
              THEN 'gang'
            WHEN roll <
              police_chance + gang_chance + empty_chance
              THEN 'empty'
            ELSE 'vehicle'
          END AS kind

        FROM chances
      )

      INSERT INTO wank_scan_outcomes (
        scan_token,
        username,
        outcome,
        heat,
        coins_lost,
        created_at
      )

      SELECT
        ?,
        ?,
        kind,
        heat,

        CASE kind
          WHEN 'police' THEN MIN(
            balance,
            police_fine_max,
            CAST(
              balance * police_fine_percent / 100.0
              AS INTEGER
            )
          )

          WHEN 'gang' THEN MIN(
            balance,
            gang_loss_max,
            CAST(
              balance * gang_loss_percent / 100.0
              AS INTEGER
            )
          )

          ELSE 0
        END,

        ?

      FROM picked
    `).bind(
      roll,
      username,
      username,
      username,
      username,
      token,
      token,
      username,
      now
    ),

    // Deduct penalties from the shared coin balance.
    db.prepare(`
      UPDATE players
      SET
        coins = COALESCE(coins, 0) - (
          SELECT coins_lost
          FROM wank_scan_outcomes
          WHERE scan_token = ?
        ),
        updated_at = CURRENT_TIMESTAMP

      WHERE username = (
        SELECT p.username
        FROM players p
        WHERE p.username = ? COLLATE NOCASE
        ORDER BY (p.username = ?) DESC, p.username
        LIMIT 1
      )

      AND EXISTS (
        SELECT 1 FROM wank_scan_outcomes
        WHERE scan_token = ?
          AND coins_lost > 0
      )
    `).bind(
      token,
      username,
      username,
      token
    ),

    // Award a car only for successful vehicle outcomes.
    db.prepare(`
      INSERT INTO player_garage (
        username,
        vehicle_id,
        vehicle_name,
        rarity,
        value
      )
      SELECT ?, ?, ?, ?, ?
      FROM wank_scan_outcomes
      WHERE scan_token = ?
        AND outcome = 'vehicle'
    `).bind(
      username,
      vehicle.id,
      vehicle.name,
      vehicle.rarity,
      vehicle.value,
      token
    ),

    // Link successful outcomes to the garage entry.
    db.prepare(`
      UPDATE wank_scan_outcomes
      SET garage_id = last_insert_rowid()
      WHERE scan_token = ?
        AND outcome = 'vehicle'
        AND changes() = 1
    `).bind(token),

    // Read cooldown.
    db.prepare(`
      SELECT last_scan_at
      FROM wank_cooldowns
      WHERE username = ?
    `).bind(username),

    // Read the completed scan.
    db.prepare(`
      SELECT *
      FROM wank_scan_outcomes
      WHERE scan_token = ?
    `).bind(token)
  ])

  if (request.meta.changes === 0) {
    return {
      success: false,
      reason: 'duplicate'
    }
  }

  if (reservation.meta.changes === 0) {
    const lastScan =
      cooldown.results[0]?.last_scan_at ?? now

    return {
      success: false,
      reason: 'cooldown',
      remainingSeconds: Math.max(
        0,
        Math.ceil(
          (lastScan + WANK_COOLDOWN_MS - Date.now()) / 1000
        )
      )
    }
  }

  const result = outcomeResult.results[0]

  if (!result) {
    throw new Error('WANK scan outcome missing')
  }

  const heat = Math.min(
    100,
    Math.max(0, Math.ceil(Number(result.heat)))
  )

  return {
    success: true,
    username,
    outcome: result.outcome,
    garageId: result.garage_id,
    vehicle: result.outcome === 'vehicle'
      ? vehicle
      : null,
    coinsLost: Number(result.coins_lost),
    heat,
    wantedLevel: Math.ceil(heat / 20)
  }
}
