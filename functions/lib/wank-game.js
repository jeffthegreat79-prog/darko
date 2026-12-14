import { scanVehicle } from './wank.js'

export const WANK_COOLDOWN_MS = 180000

export async function performVehicleScan(
  db,
  username,
  messageId = crypto.randomUUID()
) {
  const now = Date.now()
  const token = crypto.randomUUID()
  const vehicle = scanVehicle()

  const [request, , award, cooldown] = await db.batch([
    db.prepare(`
      INSERT OR IGNORE INTO wank_scan_requests
        (message_id, scan_token)
      VALUES (?, ?)
    `).bind(messageId, token),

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

    db.prepare(`
      INSERT INTO player_garage
        (username, vehicle_id, vehicle_name, rarity, value)
      SELECT ?, ?, ?, ?, ?
      WHERE EXISTS (
        SELECT 1 FROM wank_cooldowns
        WHERE username = ? AND scan_token = ?
      )
    `).bind(
      username,
      vehicle.id,
      vehicle.name,
      vehicle.rarity,
      vehicle.value,
      username,
      token
    ),

    db.prepare(`
      SELECT last_scan_at
      FROM wank_cooldowns
      WHERE username = ?
    `).bind(username)
  ])

  if (request.meta.changes === 0) {
    return {
      success: false,
      reason: 'duplicate'
    }
  }

  if (award.meta.changes === 0) {
    const lastScan = cooldown.results[0].last_scan_at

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

  return {
    success: true,
    username,
    garageId: award.meta.last_row_id,
    vehicle
  }
}