export const DINKO_SLOTS = [
  { index: 0,  multiplier: 10,  weight: 10 },
  { index: 1,  multiplier: 5,   weight: 30 },
  { index: 2,  multiplier: 3,   weight: 80 },
  { index: 3,  multiplier: 1.5, weight: 200 },
  { index: 4,  multiplier: 1,   weight: 400 },
  { index: 5,  multiplier: 0.8, weight: 680 },
  { index: 6,  multiplier: 0.5, weight: 1200 },
  { index: 7,  multiplier: 0.8, weight: 680 },
  { index: 8,  multiplier: 1,   weight: 400 },
  { index: 9,  multiplier: 1.5, weight: 200 },
  { index: 10, multiplier: 3,   weight: 80 },
  { index: 11, multiplier: 5,   weight: 30 },
  { index: 12, multiplier: 10,  weight: 10 },
]

export function rollDinko(wager) {
  const totalWeight = DINKO_SLOTS.reduce(
    (sum, slot) => sum + slot.weight,
    0
  )

  let roll = Math.random() * totalWeight

  for (const slot of DINKO_SLOTS) {
    roll -= slot.weight

    if (roll <= 0) {
      return {
        slotIndex: slot.index,
        multiplier: slot.multiplier,
        payout: Math.floor(wager * slot.multiplier),
      }
    }
  }

  const fallback = DINKO_SLOTS[4]

  return {
    slotIndex: fallback.index,
    multiplier: fallback.multiplier,
    payout: Math.floor(wager * fallback.multiplier),
  }
}
export async function processDinkoPlay(
  env,
  { kickMessageId, username, wager }
) {
  const cleanWager = Number(wager)

  if (
    !kickMessageId ||
    !username ||
    !Number.isSafeInteger(cleanWager) ||
    cleanWager <= 0 ||
    cleanWager > Math.floor(Number.MAX_SAFE_INTEGER / 10)
  ) {
    return {
      success: false,
      reason: 'invalid_wager'
    }
  }

  const db = env.FISH_DB
  const token = crypto.randomUUID()
  const result = rollDinko(cleanWager)

  const [reservation, play, credit] = await db.batch([

    db.prepare(`
      INSERT INTO dinko_settlements (
        kick_message_id,
        settlement_token,
        player_username
      )
      SELECT ?, ?, p.username
      FROM players p
      WHERE p.username = (
        SELECT username
        FROM players
        WHERE username = ? COLLATE NOCASE
        ORDER BY (username = ?) DESC, username
        LIMIT 1
      )
      AND p.coins >= ?
      AND NOT EXISTS (
        SELECT 1 FROM dinko_plays
        WHERE kick_message_id = ?
      )
      ON CONFLICT(kick_message_id) DO NOTHING
    `).bind(
      kickMessageId,
      token,
      username,
      username,
      cleanWager,
      kickMessageId
    ),

    db.prepare(`
      INSERT INTO dinko_plays (
        kick_message_id,
        username,
        wager,
        slot_index,
        multiplier,
        payout,
        status
      )
      SELECT
        kick_message_id, ?, ?, ?, ?, ?, 'queued'
      FROM dinko_settlements
      WHERE settlement_token = ?
    `).bind(
      username,
      cleanWager,
      result.slotIndex,
      result.multiplier,
      result.payout,
      token
    ),

    db.prepare(`
      UPDATE players
      SET coins = coins - ? + ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE username = (
        SELECT player_username
        FROM dinko_settlements
        WHERE settlement_token = ?
      )
      RETURNING coins
    `).bind(
      cleanWager,
      result.payout,
      token
    )

  ])

  if (reservation.meta.changes === 0) {
    const existing = await db.prepare(`
      SELECT kick_message_id
      FROM dinko_settlements
      WHERE kick_message_id = ?

      UNION ALL

      SELECT kick_message_id
      FROM dinko_plays
      WHERE kick_message_id = ?
      LIMIT 1
    `).bind(
      kickMessageId,
      kickMessageId
    ).first()

    if (existing) {
      return {
        success: false,
        reason: 'duplicate'
      }
    }

    const player = await db.prepare(`
      SELECT coins
      FROM players
      WHERE username = ? COLLATE NOCASE
      ORDER BY (username = ?) DESC, username
      LIMIT 1
    `).bind(username, username).first()

    if (!player) {
      return {
        success: false,
        reason: 'player_not_found'
      }
    }

    return {
      success: false,
      reason: 'insufficient_coins',
      coins: Number(player.coins) || 0
    }
  }

  return {
    success: true,
    username,
    wager: cleanWager,
    slotIndex: result.slotIndex,
    multiplier: result.multiplier,
    payout: result.payout,
    coins: Number(credit.results[0].coins)
  }
}
