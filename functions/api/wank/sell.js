const headers = { 'Cache-Control': 'no-store' }

function reply(data, status = 200) {
  return Response.json(data, { status, headers })
}

export async function onRequestPost({ request, env }) {
  try {
    const origin = request.headers.get('Origin')

    if (origin !== new URL(request.url).origin) {
      return reply({
        success: false,
        error: 'Invalid origin'
      }, 403)
    }

    const sessionId = (request.headers.get('Cookie') || '')
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith('kick_viewer_session='))
      ?.slice('kick_viewer_session='.length)

    if (!sessionId) {
      return reply({
        success: false,
        error: 'Connect your Kick account'
      }, 401)
    }

    const db = env.FISH_DB

    const session = await db.prepare(`
      SELECT username, kick_user_id, expires_at
      FROM kick_viewer_sessions
      WHERE session_id = ?
    `).bind(sessionId).first()

    if (!session || !session.username ||
        session.kick_user_id == null ||
        !(Number(session.expires_at) > Date.now())) {
      return reply({
        success: false,
        error: 'Session expired'
      }, 401)
    }

    let body

    try {
      body = await request.json()
    } catch {
      return reply({
        success: false,
        error: 'Invalid request'
      }, 400)
    }

    const vehicleId = body?.vehicleId
    const requestId = body?.requestId

    if (typeof vehicleId !== 'string' ||
        !/^[a-z0-9-]{1,80}$/.test(vehicleId) ||
        typeof requestId !== 'string' ||
        !/^[a-zA-Z0-9-]{16,80}$/.test(requestId)) {
      return reply({
        success: false,
        error: 'Invalid sale request'
      }, 400)
    }

    const username = session.username
    const token = crypto.randomUUID()

    const [sale, credit, receipt] = await db.batch([

      db.prepare(`
        INSERT OR IGNORE INTO wank_sales (
          garage_id,
          request_id,
          sale_token,
          username,
          kick_user_id,
          player_username,
          vehicle_id,
          payout
        )
        SELECT
          g.id, ?, ?, ?, ?,
          COALESCE(
            (
              SELECT p.username
              FROM players p
              WHERE p.username = ? COLLATE NOCASE
              ORDER BY (p.username = ?) DESC, p.username
              LIMIT 1
            ), ?
          ),
          g.vehicle_id,
          g.value
        FROM player_garage g
        WHERE g.username = ? COLLATE NOCASE
          AND g.vehicle_id = ?
          AND g.value > 0
          AND NOT EXISTS (
            SELECT 1 FROM wank_sales s
            WHERE s.garage_id = g.id
          )
          AND EXISTS (
            SELECT 1 FROM player_garage other
            WHERE other.username = g.username COLLATE NOCASE
              AND other.vehicle_id = g.vehicle_id
              AND other.id != g.id
              AND NOT EXISTS (
                SELECT 1 FROM wank_sales s
                WHERE s.garage_id = other.id
              )
          )
        ORDER BY g.id DESC
        LIMIT 1
      `).bind(
        requestId,
        token,
        username,
        session.kick_user_id,
        username,
        username,
        username,
        username,
        vehicleId
      ),

      db.prepare(`
        INSERT INTO players (
          username, coins, updated_at
        )
        SELECT player_username, payout, CURRENT_TIMESTAMP
        FROM wank_sales
        WHERE sale_token = ?
        ON CONFLICT(username) DO UPDATE SET
          coins = COALESCE(players.coins, 0) + excluded.coins,
          updated_at = CURRENT_TIMESTAMP
      `).bind(token),

      db.prepare(`
        SELECT
          s.garage_id,
          s.vehicle_id,
          s.payout,
          p.coins
        FROM wank_sales s
        JOIN players p
          ON p.username = s.player_username
        WHERE s.request_id = ?
          AND s.kick_user_id = ?
          AND s.username = ? COLLATE NOCASE
      `).bind(
        requestId,
        session.kick_user_id,
        username
      )
    ])

    const result = receipt.results[0]

    if (!result || result.vehicle_id !== vehicleId) {
      return reply({
        success: false,
        error: 'No duplicate vehicle available to sell'
      }, 409)
    }

    return reply({
      success: true,
      vehicleId: result.vehicle_id,
      payout: Number(result.payout),
      coins: Number(result.coins),
      alreadyProcessed: sale.meta.changes === 0
    })

  } catch (error) {
    console.error('WANK sale:', error)

    return reply({
      success: false,
      error: 'Unable to complete vehicle sale'
    }, 500)
  }
}
