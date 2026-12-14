const headers = { 'Cache-Control': 'no-store' }

export async function onRequestGet({ request, env }) {
  try {
    const sessionId = (request.headers.get('Cookie') || '')
      .split(';')
      .map(cookie => cookie.trim())
      .find(cookie => cookie.startsWith('kick_viewer_session='))
      ?.slice('kick_viewer_session='.length)

    if (!sessionId) {
      return Response.json({
        connected: false
      }, { status: 401, headers })
    }

    const session = await env.FISH_DB.prepare(`
      SELECT username, expires_at
      FROM kick_viewer_sessions
      WHERE session_id = ?
    `).bind(sessionId).first()

    if (!session || Number(session.expires_at) <= Date.now()) {
      return Response.json({
        connected: false
      }, { status: 401, headers })
    }

    const player = await env.FISH_DB.prepare(`
      SELECT coins
      FROM players
      WHERE username = ? COLLATE NOCASE
      ORDER BY (username = ?) DESC, username
      LIMIT 1
    `).bind(session.username, session.username).first()

    const { results } = await env.FISH_DB.prepare(`
      SELECT
        vehicle_id,
        COUNT(*) AS quantity,
        SUM(value) AS totalValue
      FROM player_garage
      WHERE username = ? COLLATE NOCASE
      AND NOT EXISTS (
        SELECT 1 FROM wank_sales s
        WHERE s.garage_id = player_garage.id
      )
      GROUP BY vehicle_id
    `).bind(session.username).all()

    return Response.json({
      success: true,
      connected: true,
      username: session.username,
      coins: Number(player?.coins ?? 0),
      vehicles: results
    }, { headers })

  } catch (error) {
    console.error('WANK garage:', error)

    return Response.json({
      success: false,
      error: 'Unable to load garage'
    }, { status: 500, headers })
  }
}


