export async function purchaseChatItem(
  env,
  { messageId, username, kind, item }
) {
  const db = env.FISH_DB
  const token = crypto.randomUUID()

  if (
    !messageId ||
    !username ||
    !['bait', 'rod'].includes(kind) ||
    !Number.isSafeInteger(item.cost) ||
    item.cost < 0
  ) {
    return { success: false, reason: 'invalid_purchase' }
  }

  const quantity = kind === 'bait' ? 5 : 1
  const equippedColumn = kind === 'bait'
    ? 'equipped_bait'
    : 'equipped_rod'

  const [, reservation, debit, inventory, loadout, receipt] =
    await db.batch([

      db.prepare(`
        INSERT INTO players (username)
        SELECT ?
        WHERE NOT EXISTS (
          SELECT 1 FROM players
          WHERE username = ? COLLATE NOCASE
        )
      `).bind(username, username),

      db.prepare(`
        INSERT INTO fish_shop_requests (
          message_id,
          purchase_token,
          player_username,
          item_type,
          item_name,
          cost,
          outcome
        )
        SELECT ?, ?, p.username, ?, ?, ?,
          CASE
            WHEN ? = 'rod' AND EXISTS (
              SELECT 1 FROM player_items i
              WHERE i.username = p.username COLLATE NOCASE
                AND i.item_type = 'rod'
                AND i.item_name = ? COLLATE NOCASE
            ) THEN 'already_owned'
            WHEN COALESCE(p.coins, 0) < ?
              THEN 'insufficient_coins'
            ELSE 'ok'
          END
        FROM players p
        WHERE p.username = (
          SELECT username FROM players
          WHERE username = ? COLLATE NOCASE
          ORDER BY (username = ?) DESC, username
          LIMIT 1
        )
        ON CONFLICT(message_id) DO NOTHING
      `).bind(
        messageId,
        token,
        kind,
        item.name,
        item.cost,
        kind,
        item.name,
        item.cost,
        username,
        username
      ),

      db.prepare(`
        UPDATE players
        SET coins = COALESCE(coins, 0) - ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE username = (
          SELECT player_username
          FROM fish_shop_requests
          WHERE purchase_token = ?
            AND outcome = 'ok'
        )
      `).bind(item.cost, token),

      db.prepare(`
        INSERT INTO player_items (
          username, item_type, item_name, quantity
        )
        SELECT player_username, item_type, item_name, ?
        FROM fish_shop_requests
        WHERE purchase_token = ?
          AND outcome = 'ok'
        ON CONFLICT(username, item_type, item_name)
        DO UPDATE SET quantity =
          COALESCE(player_items.quantity, 0)
          + excluded.quantity
      `).bind(quantity, token),

      db.prepare(`
        INSERT INTO player_loadout (
          username, ${equippedColumn}
        )
        SELECT player_username, item_name
        FROM fish_shop_requests
        WHERE purchase_token = ?
          AND outcome = 'ok'
        ON CONFLICT(username)
        DO UPDATE SET
          ${equippedColumn} = excluded.${equippedColumn}
      `).bind(token),

      db.prepare(`
        SELECT r.outcome, p.coins
        FROM fish_shop_requests r
        JOIN players p ON p.username = r.player_username
        WHERE r.purchase_token = ?
      `).bind(token)

    ])

  const result = receipt.results[0]

  if (!result) {
    return { success: false, reason: 'duplicate' }
  }

  return {
    success: result.outcome === 'ok',
    reason: result.outcome,
    coins: Number(result.coins),
    quantity
  }
}
