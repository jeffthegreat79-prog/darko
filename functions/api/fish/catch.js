import { authorizeOverlay } from '../../lib/overlay-auth.js'
export async function sendKickChatMessage(env, content) {
  if (env.WANK_DEV_TEST === '1') {
    console.log('Local chat announcement suppressed:', content)
    return
  }
  try {
    const auth = await env.FISH_DB
      .prepare(`
        SELECT access_token, refresh_token, expires_at
        FROM kick_auth
        WHERE id = 1
      `)
      .first()

    if (!auth?.access_token) {
      console.warn('No Kick access token saved yet')
      return
    }

   if (Number(auth.expires_at) <= Date.now() + 60_000) {
  console.log('Kick access token expired or expiring soon; refreshing...')

  if (!auth.refresh_token) {
    console.warn('No Kick refresh token saved')
    return
  }

  const refreshBody = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: env.KICK_CLIENT_ID,
    client_secret: env.KICK_CLIENT_SECRET,
    refresh_token: auth.refresh_token,
  })

  const refreshResponse = await fetch(
    'https://id.kick.com/oauth/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: refreshBody,
    }
  )

  const refreshData = await refreshResponse.json()

  if (!refreshResponse.ok || !refreshData.access_token) {
    console.error('Kick token refresh failed:', refreshData)
    return
  }

  const expiresAt =
    Date.now() + Number(refreshData.expires_in) * 1000

  const nextRefreshToken =
    refreshData.refresh_token || auth.refresh_token

  await env.FISH_DB
    .prepare(`
      UPDATE kick_auth
      SET access_token = ?,
          refresh_token = ?,
          expires_at = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `)
    .bind(
      refreshData.access_token,
      nextRefreshToken,
      expiresAt
    )
    .run()

  auth.access_token = refreshData.access_token
  auth.refresh_token = nextRefreshToken
  auth.expires_at = expiresAt

  console.log('Kick access token refreshed')
}
const userResponse = await fetch('https://api.kick.com/public/v1/users', {
  headers: {
    Authorization: `Bearer ${auth.access_token}`,
  },
})

const userData = await userResponse.json()

if (!userResponse.ok) {
  console.error('Could not get Kick user:', userData)
  return
}

const broadcasterUserId = userData?.data?.[0]?.user_id

if (!broadcasterUserId) {
  console.error('No Kick broadcaster user ID found')
  return
}
    const response = await fetch('https://api.kick.com/public/v1/chat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${auth.access_token}`,
        'Content-Type': 'application/json',
      },
   body: JSON.stringify({
  content,
  type: 'user',
  broadcaster_user_id: broadcasterUserId,
}),
    })

    if (!response.ok) {
      const errorText = await response.text()

      console.error(
        'Kick chat message failed:',
        response.status,
        errorText
      )
    }
  } catch (error) {
    console.error('Kick chat request error:', error)
  }
}
export async function onRequestPost({ request, env }) {
  const denied = authorizeOverlay(request, env)
  if (denied) return denied

  try {
    const body = await request.json()
    const commandId = Number(body.id ?? body.commandId)
    const username = body.username

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      !Number.isSafeInteger(commandId) ||
      commandId <= 0
    ) {
      return new Response('Invalid catch reference', {
        status: 400
      })
    }

    const db = env.FISH_DB
    const processedAt = Math.floor(Date.now() / 1000)

    const eligible = `
      id = ?
      AND username = ? COLLATE NOCASE
      AND command = '!fish'
      AND claimed_at IS NOT NULL
      AND processed_at IS NULL
      AND catch_name IS NOT NULL
      AND catch_weight IS NOT NULL
      AND catch_coins IS NOT NULL
      AND catch_coins >= 0
      AND COALESCE(catch_type, 'fish')
        IN ('fish', 'junk', 'treasure')
    `

    const [credit, processed] = await db.batch([

      db.prepare(`
        INSERT INTO players (
          username,
          coins,
          catches,
          biggest_weight,
          biggest_species
        )
        SELECT
          username,
          CAST(catch_coins AS INTEGER),
          1,
          CASE
            WHEN COALESCE(catch_type, 'fish') = 'fish'
            THEN catch_weight
            ELSE 0
          END,
          CASE
            WHEN COALESCE(catch_type, 'fish') = 'fish'
            THEN catch_name
            ELSE ''
          END
        FROM fish_commands
        WHERE ${eligible}

        ON CONFLICT(username) DO UPDATE SET
          coins = COALESCE(players.coins, 0)
            + excluded.coins,
          catches = COALESCE(players.catches, 0) + 1,

          biggest_weight =
            CASE
              WHEN excluded.biggest_weight >
                COALESCE(players.biggest_weight, 0)
              THEN excluded.biggest_weight
              ELSE players.biggest_weight
            END,

          biggest_species =
            CASE
              WHEN excluded.biggest_weight >
                COALESCE(players.biggest_weight, 0)
              THEN excluded.biggest_species
              ELSE players.biggest_species
            END,

          updated_at = CURRENT_TIMESTAMP
      `).bind(commandId, username),

      db.prepare(`
        UPDATE fish_commands
        SET processed_at = ?
        WHERE ${eligible}
        RETURNING
          id,
          username,
          catch_name,
          catch_type,
          catch_weight,
          catch_coins
      `).bind(processedAt, commandId, username)

    ])

    const saved = processed.results[0]

    if (!saved) {
      return Response.json({
        success: false,
        duplicate: true,
        commandId
      })
    }

    const species = saved.catch_name
    const weight = Number(saved.catch_weight)
    const coins = Math.floor(Number(saved.catch_coins))
    const catchType = saved.catch_type || 'fish'

    let content

    if (catchType === 'junk') {
      content = `${saved.username} fished up a ${weight.toFixed(1)} lb ${species}! +${coins} coins`
    } else if (catchType === 'treasure') {
      content = `${saved.username} found a ${weight.toFixed(1)} lb ${species}! +${coins} coins`
    } else {
      content = `${saved.username} caught a ${weight.toFixed(1)} lb ${species}! +${coins} coins`
    }

    try {
      await sendKickChatMessage(env, content)
    } catch (error) {
      console.error('Catch announcement failed:', error)
    }

    return Response.json({
      success: true,
      username: saved.username,
      species,
      weight,
      coins,
      type: catchType
    })

  } catch (error) {
    console.error('Fish catch save error:', error)

    return new Response('Failed to save catch', {
      status: 500
    })
  }
}


