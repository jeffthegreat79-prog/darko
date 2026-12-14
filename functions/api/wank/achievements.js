const achievements = [
  { milestone: 3, name: 'Rookie Collector', reward: 250 },
  { milestone: 6, name: 'Street Racer', reward: 750 },
  { milestone: 9, name: 'Garage King', reward: 1500 },
  { milestone: 12, name: 'Exotic Collector', reward: 3000 },
  { milestone: 15, name: 'Automotive Elite', reward: 5000 },
  { milestone: 18, name: 'Master Collector', reward: 15000 }
]

const headers = { 'Cache-Control': 'no-store' }

function reply(data, status = 200) {
  return Response.json(data, { status, headers })
}

async function getSession(request, db) {
  const sessionId = (request.headers.get('Cookie') || '')
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith('kick_viewer_session='))
    ?.slice('kick_viewer_session='.length)

  if (!sessionId) return null

  const session = await db.prepare(`
    SELECT username, kick_user_id, expires_at
    FROM kick_viewer_sessions
    WHERE session_id = ?
  `).bind(sessionId).first()

  if (!session || !session.username ||
      session.kick_user_id == null ||
      !(Number(session.expires_at) > Date.now())) {
    return null
  }

  return session
}

export async function onRequestGet({ request, env }) {
  try {
    const db = env.FISH_DB
    const session = await getSession(request, db)

    if (!session) {
      return reply({ success: false, connected: false }, 401)
    }

    const collection = await db.prepare(`
      SELECT COUNT(DISTINCT vehicle_id) AS collected
      FROM player_garage
      WHERE username = ? COLLATE NOCASE
    `).bind(session.username).first()

    const { results } = await db.prepare(`
      SELECT milestone
      FROM wank_achievement_claims
      WHERE username = ? COLLATE NOCASE
         OR kick_user_id = ?
    `).bind(session.username, session.kick_user_id).all()

    const claimed = new Set(
      results.map(row => Number(row.milestone))
    )

    const collected = Number(collection.collected)

    return reply({
      success: true,
      collected,
      achievements: achievements.map(a => ({
        ...a,
        unlocked: collected >= a.milestone,
        claimed: claimed.has(a.milestone),
        claimable: collected >= a.milestone &&
          !claimed.has(a.milestone)
      }))
    })

  } catch (error) {
    console.error('WANK achievements:', error)
    return reply({
      success: false,
      error: 'Unable to load achievements'
    }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (request.headers.get('Origin') !==
        new URL(request.url).origin) {
      return reply({
        success: false,
        error: 'Invalid origin'
      }, 403)
    }

    const db = env.FISH_DB
    const session = await getSession(request, db)

    if (!session) {
      return reply({
        success: false,
        error: 'Connect your Kick account'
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

    const achievement = achievements.find(
      a => a.milestone === body?.milestone
    )

    if (!achievement) {
      return reply({
        success: false,
        error: 'Invalid achievement'
      }, 400)
    }

    const username = session.username
    const token = crypto.randomUUID()

    const [claim, credit] = await db.batch([

      db.prepare(`
        INSERT OR IGNORE INTO wank_achievement_claims (
          username,
          kick_user_id,
          milestone,
          reward,
          claim_token,
          player_username
        )
        SELECT ?, ?, ?, ?, ?,
          COALESCE(
            (
              SELECT username
              FROM players
              WHERE username = ? COLLATE NOCASE
              ORDER BY (username = ?) DESC, username
              LIMIT 1
            ), ?
          )
        WHERE (
          SELECT COUNT(DISTINCT vehicle_id)
          FROM player_garage
          WHERE username = ? COLLATE NOCASE
        ) >= ?
      `).bind(
        username,
        session.kick_user_id,
        achievement.milestone,
        achievement.reward,
        token,
        username,
        username,
        username,
        username,
        achievement.milestone
      ),

      db.prepare(`
        INSERT INTO players (
          username, coins, updated_at
        )
        SELECT
          player_username,
          reward,
          CURRENT_TIMESTAMP
        FROM wank_achievement_claims
        WHERE claim_token = ?
        ON CONFLICT(username) DO UPDATE SET
          coins = COALESCE(players.coins, 0) + excluded.coins,
          updated_at = CURRENT_TIMESTAMP
      `).bind(token)

    ])

    if (claim.meta.changes === 0) {
      return reply({
        success: false,
        error: 'Achievement locked or already claimed'
      }, 409)
    }

    return reply({
      success: true,
      achievement: achievement.name,
      milestone: achievement.milestone,
      reward: achievement.reward
    })

  } catch (error) {
    console.error('WANK achievement claim:', error)

    return reply({
      success: false,
      error: 'Unable to claim achievement'
    }, 500)
  }
}
