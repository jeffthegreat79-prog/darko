import { getRandomFish, createCatch } from '../../lib/fishing.js'


function getCookie(request, name) {
  const cookieHeader = request.headers.get('Cookie') || ''
  const cookies = cookieHeader.split(';').map(cookie => cookie.trim())

  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.split('=')

    if (key === name) {
      return valueParts.join('=')
    }
  }

  return null
}
const websiteRods = [
  {
    name:
"Grandpa's Old Rod"
,
    bonus: 0,
    weightCap: 0.7,
  },
  {
    name: 'Fiberglass Rod',
    bonus: 3,
    weightCap: 0.85,
  },
  {
    name: 'Carbon Rod',
    bonus: 7,
    weightCap: 1,
  },
  {
    name: 'Legendary Rod',
    bonus: 12,
    weightCap: 1.1,
  },
]

const websiteBaits = [
  {
    name: 'Worm',
    bonus: 0,
    rareBonus: 0,
  },
  {
    name: 'Minnow',
    bonus: 2,
    rareBonus: 3,
  },
  {
    name: 'Cricket',
    bonus: 4,
    rareBonus: 6,
  },
  {
    name: 'Golden Lure',
    bonus: 8,
    rareBonus: 12,
  },
]

function calculateWebsiteCatch(rod, bait) {
  const fish = getRandomFish(bait?.rareBonus ?? 0)

  const result = createCatch(fish, {
    weightCap: rod?.weightCap ?? 0.7,
    legendaryRod: rod?.name === 'Legendary Rod',
  })

  return {
    name: result.name,
    rarity: result.rarity ?? 'Common',
    type: result.type ?? 'fish',
    icon: result.icon,
    weight: result.weight,
    coins: result.coins,
    isTrophy: result.isTrophy,
  }
}

async function saveWebsiteCatch(env, session, websiteCatch, equippedBait) {
  const now = Math.floor(Date.now() / 1000)
  const castToken = crypto.randomUUID()
  const baitName = equippedBait?.name ?? null
  const username = session.username
  const kickUserId = session.kick_user_id

  const recordWeight =
    websiteCatch.type === 'fish' ? websiteCatch.weight : 0

  const recordSpecies =
    websiteCatch.type === 'fish' ? websiteCatch.name : ''

  const db = env.FISH_DB

  // Reserve the cast if cooldown and bait checks pass.
  const reserveCast = db.prepare(`
    INSERT INTO website_cast_cooldowns (
      kick_user_id, last_cast_at, last_cast_token
    )
    SELECT ?, ?, ?
    WHERE (
      ? IS NULL OR EXISTS (
        SELECT 1 FROM player_items
        WHERE username = ? COLLATE NOCASE
          AND item_type = 'bait'
          AND item_name = ?
          AND quantity > 0
      )
    )
    ON CONFLICT(kick_user_id) DO UPDATE SET
      last_cast_at = excluded.last_cast_at,
      last_cast_token = excluded.last_cast_token
    WHERE website_cast_cooldowns.last_cast_at <= ?
  `).bind(
    kickUserId, now, castToken,
    baitName, username, baitName,
    now - 180
  )

  const statements = [reserveCast]

  // Deduct bait only for a successfully reserved cast.
  if (baitName) {
    statements.push(
      db.prepare(`
        UPDATE player_items
        SET quantity = quantity - 1
        WHERE username = ? COLLATE NOCASE
          AND item_type = 'bait'
          AND item_name = ?
          AND quantity > 0
          AND EXISTS (
            SELECT 1 FROM website_cast_cooldowns
            WHERE kick_user_id = ?
              AND last_cast_token = ?
          )
      `).bind(username, baitName, kickUserId, castToken)
    )
  }

  // Award coins only if the preceding operation succeeded.
  const awardCoins = db.prepare(`
    INSERT INTO players (
      username, coins, catches,
      biggest_weight, biggest_species
    )
    SELECT ?, ?, 1, ?, ?
    WHERE EXISTS (
      SELECT 1 FROM website_cast_cooldowns
      WHERE kick_user_id = ?
        AND last_cast_token = ?
    )
    AND changes() = 1

    ON CONFLICT(username) DO UPDATE SET
      coins = players.coins + excluded.coins,
      catches = players.catches + 1,
      biggest_weight = CASE
        WHEN excluded.biggest_weight > players.biggest_weight
        THEN excluded.biggest_weight
        ELSE players.biggest_weight
      END,
      biggest_species = CASE
        WHEN excluded.biggest_weight > players.biggest_weight
        THEN excluded.biggest_species
        ELSE players.biggest_species
      END,
      updated_at = CURRENT_TIMESTAMP
  `).bind(
    username,
    websiteCatch.coins,
    recordWeight,
    recordSpecies,
    kickUserId,
    castToken
  )

  statements.push(awardCoins)

  const results = await db.batch(statements)

const reserved =
  Number(results[0]?.meta?.changes ?? 0) === 1

const baitDeducted = !baitName ||
  Number(results[1]?.meta?.changes ?? 0) === 1

const payout =
  results[results.length - 1]

const coinsAwarded =
  Number(payout?.meta?.changes ?? 0) === 1

if (reserved && (!baitDeducted || !coinsAwarded)) {
  console.error('Website fishing transaction incomplete', {
    reserved,
    baitDeducted,
    coinsAwarded,
  })
}

return reserved && baitDeducted && coinsAwarded

}


export async function onRequestPost({ request, env }) {
  try {
    // Reject requests originating from other websites.
    const origin = request.headers.get('Origin')
    const requestOrigin = new URL(request.url).origin

    if (origin && origin !== requestOrigin) {
      return Response.json(
        { success: false, error: 'Invalid origin' },
        { status: 403 }
      )
    }

    // Identify the viewer through their Kick session.
    const sessionId = getCookie(request, 'kick_viewer_session')

    if (!sessionId) {
      return Response.json(
        { success: false, error: 'Connect Kick to fish' },
        { status: 401 }
      )
    }

    const session = await env.FISH_DB
      .prepare(`
        SELECT kick_user_id, username, expires_at
        FROM kick_viewer_sessions
        WHERE session_id = ?
      `)
      .bind(sessionId)
      .first()

    if (
      !session ||
      Number(session.expires_at) <= Date.now()
    ) {
      return Response.json(
        { success: false, error: 'Kick session expired' },
        { status: 401 }
      )
    }

    // Load the player's equipped gear from D1.
    const loadout = await env.FISH_DB
      .prepare(`
        SELECT equipped_rod, equipped_bait
        FROM player_loadout
        WHERE username = ? COLLATE NOCASE
      `)
      .bind(session.username)
      .first()

    const equippedRod =
      websiteRods.find(
        (rod) => rod.name === loadout?.equipped_rod
      ) ?? websiteRods[0]

    const equippedBait =
      websiteBaits.find(
        (bait) => bait.name === loadout?.equipped_bait
      ) ?? null

    // Make sure the equipped rod is owned.
    if (equippedRod.name !== websiteRods[0].name) {
      const ownedRod = await env.FISH_DB
        .prepare(`
          SELECT quantity
          FROM player_items
          WHERE username = ? COLLATE NOCASE
            AND item_type = 'rod'
            AND item_name = ?
        `)
        .bind(session.username, equippedRod.name)
        .first()

      if (Number(ownedRod?.quantity ?? 0) < 1) {
        return Response.json(
          { success: false, error: 'Equipped rod not owned' },
          { status: 400 }
        )
      }
    }

    // Reject invalid equipped bait.
    if (loadout?.equipped_bait && !equippedBait) {
      return Response.json(
        { success: false, error: 'Invalid equipped bait' },
        { status: 400 }
      )
    }

    // Check available bait quantity.
    if (equippedBait) {
      const baitInventory = await env.FISH_DB
        .prepare(`
          SELECT quantity
          FROM player_items
          WHERE username = ? COLLATE NOCASE
            AND item_type = 'bait'
            AND item_name = ?
        `)
        .bind(session.username, equippedBait.name)
        .first()

      if (Number(baitInventory?.quantity ?? 0) < 1) {
        return Response.json(
          { success: false, error: 'You are out of bait!' },
          { status: 400 }
        )
      }
    }

    // Authentication complete.
    // Fishing rewards will be added next.

    // Generate a catch using verified equipment.
    const websiteCatch = calculateWebsiteCatch(
      equippedRod,
      equippedBait
    )


    // Save the catch, enforce cooldown, and award coins.
    const saved = await saveWebsiteCatch(
      env,
      session,
      websiteCatch,
      equippedBait
    )

    if (!saved) {
      return Response.json(
        {
          success: false,
          error: 'Cast unavailable. You may be on cooldown or out of bait.'
        },
        { status: 429 }
      )
    }

    return Response.json({
      success: true,
      connected: true,
      username: session.username,
      catch: websiteCatch,
      coinsAwarded: websiteCatch.coins
    })



  } catch (error) {
    console.error('Website fishing error:', error)

    return Response.json(
      { success: false, error: 'Website fishing failed' },
      { status: 500 }
    )
  }
}
