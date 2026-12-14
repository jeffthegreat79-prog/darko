import {
  getRandomFish,
  createCatch,
  RODS,
  BAITS as FISHING_BAITS,
} from '../../lib/fishing.js'
import { processDinkoPlay } from '../../lib/dinko.js'
import { sendKickChatMessage } from '../fish/catch.js'
import { performVehicleScan } from '../../lib/wank-game.js'
import { verifyWankEvent } from '../../lib/kick-security.js'
const BAITS = {
  worm: { name: 'Worm', replyName: 'Worms', cost: 10 },
  worms: { name: 'Worm', replyName: 'Worms', cost: 10 },

  minnow: { name: 'Minnow', replyName: 'Minnows', cost: 40 },
  minnows: { name: 'Minnow', replyName: 'Minnows', cost: 40 },

  cricket: { name: 'Cricket', replyName: 'Crickets', cost: 75 },
  crickets: { name: 'Cricket', replyName: 'Crickets', cost: 75 },

  'golden lure': {
    name: 'Golden Lure',
    replyName: 'Golden Lures',
    cost: 200,
  },
  'golden lures': {
    name: 'Golden Lure',
    replyName: 'Golden Lures',
    cost: 200,
  },
  goldenlure: {
    name: 'Golden Lure',
    replyName: 'Golden Lures',
    cost: 200,
  },
  goldenlures: {
    name: 'Golden Lure',
    replyName: 'Golden Lures',
    cost: 200,
  },
}
async function buildServerCatch(env, username) {
  const loadout = await env.FISH_DB
    .prepare(`
      SELECT equipped_rod, equipped_bait
      FROM player_loadout
      WHERE LOWER(username) = LOWER(?)
    `)
    .bind(username)
    .first()


const rodName =
  loadout?.equipped_rod || "Grandpa's Old Rod"

const baitName =
  loadout?.equipped_bait || null

const rod =
  RODS[rodName] || RODS["Grandpa's Old Rod"]


  let baitQuantity = 0

  if (baitName) {
    const baitItem = await env.FISH_DB
      .prepare(`
        SELECT quantity
        FROM player_items
        WHERE LOWER(username) = LOWER(?)
          AND item_type = 'bait'
          AND item_name = ?
      `)
      .bind(username, baitName)
      .first()

    baitQuantity = Number(baitItem?.quantity ?? 0)
  }

  const bait =
    baitName && baitQuantity > 0
      ? FISHING_BAITS[baitName]
      : null

  const rareBonus = bait?.rareBonus ?? 0

  const fish = getRandomFish(rareBonus)

  const catchResult = createCatch(fish, {
    weightCap: rod.weightCap,
    legendaryRod: rod.legendary === true,
  })

 return {
  ...catchResult,
  rodName,
  baitName: bait ? baitName : null,
  baitQuantity,
  specialMessage: fish.specialMessage ?? null,
}
}
export async function onRequestPost(context) {
  const { request, env } = context

  try {
    const rawBody = await request.text()
const body = JSON.parse(rawBody)

    if (request.headers.get('Kick-Event-Type') !== 'chat.message.sent') {
      return new Response('Ignored', { status: 200 })
    }

    const verified = await verifyWankEvent(
      request,
      rawBody,
      body
    )

    if (!verified) {
      console.warn('Rejected unverified Kick chat event')
      return new Response('Forbidden', { status: 403 })
    }

    console.log('Kick webhook received:')
    console.log(JSON.stringify(body, null, 2))

    const message = body.content?.trim().toLowerCase()
    const username = body.sender?.username ?? 'Unknown'
const kickUserId = body.sender?.user_id
const kickMessageId = body.message_id

    console.log('Kick chat message:', body.content)
if (message === '!wank') {

  const result = await performVehicleScan(
    env.FISH_DB,
    username,
    kickMessageId
  )

  if (result.success) {
    const vehicle = result.vehicle

    await sendKickChatMessage(
      env,
      `ðŸŽï¸ ${username} scanned a ${vehicle.rarity} ${vehicle.name} worth ${vehicle.value.toLocaleString('en-US')} coins! Added to garage!`
    )
  } else if (result.reason === 'cooldown') {
    await sendKickChatMessage(
      env,
      `ðŸš¦ ${username}, your scanner is recharging! Try again in ${result.remainingSeconds} seconds.`
    )
  }

  return new Response('OK', { status: 200 })
}
if (message === '!plinko' || message.startsWith('!plinko ')) {
  const parts = message.split(/\s+/)
  const wager = Number(parts[1])

  if (!Number.isSafeInteger(wager) || wager <= 0) {
    await sendKickChatMessage(
      env,
      `ðŸ”´ ${username}, use !plinko followed by a whole-number wager. Example: !plinko 100`
    )

    return new Response('OK', { status: 200 })
  }

  const result = await processDinkoPlay(env, {
    kickMessageId,
    username,
    wager,
  })

  if (!result.success) {
    if (result.reason === 'insufficient_coins') {
      await sendKickChatMessage(
        env,
        `ðŸª™ ${username}, you don't have enough coins for a ${wager}-coin DINKO drop.`
      )
    } else if (result.reason === 'player_not_found') {
      await sendKickChatMessage(
        env,
        `ðŸŽ£ ${username}, catch a fish first so I can create your player account.`
      )
    } else if (result.reason !== 'duplicate') {
      await sendKickChatMessage(
        env,
        `ðŸ”´ ${username}, that DINKO drop couldn't be started.`
      )
    }

    return new Response('OK', { status: 200 })
  }


  console.log(
    `ðŸ”´ DINKO queued for ${username}: ${result.wager} coins â†’ ${result.multiplier}x â†’ ${result.payout} payout`
  )

  return new Response('OK', { status: 200 })
}
    if (message === '!fish') {
      const now = Math.floor(Date.now() / 1000)

const existingCommand = await env.FISH_DB
  .prepare(`
    SELECT id
    FROM fish_commands
    WHERE kick_message_id = ?
    LIMIT 1
  `)
  .bind(kickMessageId)
  .first()

if (existingCommand) {
  console.log(`Duplicate !fish ignored: ${kickMessageId}`)
  return new Response('OK', { status: 200 })
}



const cooldownSeconds = 180
const castToken = crypto.randomUUID()

if (kickUserId == null) {
  console.error('Missing Kick user ID for fishing:', username)
  return new Response('OK', { status: 200 })
}

const reservation = await env.FISH_DB
  .prepare(`
    INSERT INTO website_cast_cooldowns (
      kick_user_id,
      last_cast_at,
      last_cast_token
    )
    VALUES (?, ?, ?)
    ON CONFLICT(kick_user_id) DO UPDATE SET
      last_cast_at = excluded.last_cast_at,
      last_cast_token = excluded.last_cast_token
    WHERE website_cast_cooldowns.last_cast_at <= ?
  `)
  .bind(kickUserId, now, castToken, now - cooldownSeconds)
  .run()

const castReserved =
  Number(reservation.meta?.changes ?? 0) === 1

if (!castReserved) {
  const previousCast = await env.FISH_DB
    .prepare(`
      SELECT last_cast_at
      FROM website_cast_cooldowns
      WHERE kick_user_id = ?
    `)
    .bind(kickUserId)
    .first()

  const remainingSeconds = Math.max(
    1,
    cooldownSeconds - (now - Number(previousCast?.last_cast_at ?? now))
  )

  const remainingMinutes = Math.ceil(remainingSeconds / 60)

  await sendKickChatMessage(
    env,
    `ðŸŽ£ Nothing's biting at the moment, try again in ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`
  )

  return new Response('OK', { status: 200 })
}

      console.log(`ðŸŽ£ FISH COMMAND received from ${username}`)

       // =====================================================
    // DARKOVISION HOODIE GIVEAWAY - TEST MODE
    // 1-in-5 chance per valid !fish command.
    // Once claimed, it automatically shuts itself off.
    // =====================================================

    const hoodieGiveawayId = 'darkovision_hoodie_live_2026_01'

    // Create giveaway table if it does not exist yet.
    await env.FISH_DB
      .prepare(`
        CREATE TABLE IF NOT EXISTS hoodie_giveaways (
          id TEXT PRIMARY KEY,
          active INTEGER NOT NULL DEFAULT 0,
          odds_denominator INTEGER NOT NULL DEFAULT 1000,
          claimed_by TEXT,
          claimed_at INTEGER,
          created_at INTEGER DEFAULT (unixepoch())
        )
      `)
      .run()

    // Create tonight's test giveaway the first time this runs.
    await env.FISH_DB
      .prepare(`
        INSERT OR IGNORE INTO hoodie_giveaways (
          id,
          active,
          odds_denominator
        )
        VALUES (?, 0, 1000)
      `)
      .bind(hoodieGiveawayId)
      .run()

    const hoodieGiveaway = await env.FISH_DB
      .prepare(`
        SELECT
          id,
          active,
          odds_denominator,
          claimed_by
        FROM hoodie_giveaways
        WHERE id = ?
      `)
      .bind(hoodieGiveawayId)
      .first()

    if (
      hoodieGiveaway &&
      Number(hoodieGiveaway.active) === 1 &&
      !hoodieGiveaway.claimed_by
    ) {
      const hoodieOdds = Math.max(
        1,
        Number(hoodieGiveaway.odds_denominator ?? 1000)
      )



const hoodieHit =
  Math.floor(Math.random() * hoodieOdds) === 0;



// Random teaser while the hoodie giveaway is active.
// 1-in-10 chance on a valid cast that does NOT win the hoodie.
if (!hoodieHit && Math.floor(Math.random() * 10) === 0) {
  await sendKickChatMessage(
    env,
    `ðŸŒŠ Something unusual is lurking beneath the surface...`
  )
}
      if (hoodieHit) {

        // Atomic claim: only ONE person can successfully flip this
        // giveaway from active to claimed.
        const hoodieClaim = await env.FISH_DB
          .prepare(`
            UPDATE hoodie_giveaways
            SET
              active = 0,
              claimed_by = ?,
              claimed_at = ?
            WHERE id = ?
              AND active = 1
              AND claimed_by IS NULL
          `)
          .bind(
            username,
            now,
            hoodieGiveawayId
          )
          .run()

        const hoodieWasClaimed =
          Number(hoodieClaim.meta?.changes ?? 0) === 1

        if (hoodieWasClaimed) {
          // Save this !fish command so the normal cooldown still applies.
          await env.FISH_DB
            .prepare(`
              INSERT OR IGNORE INTO fish_commands (
                kick_message_id,
                username,
                command,
                catch_name,
                catch_rarity,
                catch_type,
                catch_weight,
                catch_coins,
                catch_icon,
                catch_is_trophy
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .bind(
              kickMessageId,
              username,
              message,
              'DarkoVision Hoodie',
              'LEGENDARY GIVEAWAY',
              'treasure',
              0,
              0,
              'ðŸ§¥',
              0
            )
            .run()

          await sendKickChatMessage(
            env,
            `ðŸš¨ðŸš¨ðŸš¨ HOLY SHIT!!! ${username} JUST CAUGHT THE DARKOVISION HOODIE!!! ðŸ§¥ðŸ”¥ THE GIVEAWAY HAS BEEN CLAIMED! ðŸš¨ðŸš¨ðŸš¨`
          )

          console.log(
            `ðŸ§¥ HOODIE GIVEAWAY CLAIMED BY ${username}`
          )

          return new Response('OK', {
            status: 200,
            headers: {
              'Content-Type': 'text/plain',
            },
          })
        }
      }
    }

    // Normal fishing continues below if the hoodie was not caught.
    const serverCatch = await buildServerCatch(env, username)
const commandInsert = await env.FISH_DB
  .prepare(`
    INSERT OR IGNORE INTO fish_commands (
      kick_message_id,
      username,
      command,
      catch_name,
      catch_rarity,
      catch_type,
      catch_weight,
      catch_coins,
      catch_icon,
      catch_is_trophy
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  .bind(
    kickMessageId,
    username,
    message,
    serverCatch.name,
    serverCatch.rarity,
    serverCatch.type || 'fish',
    serverCatch.weight,
    serverCatch.coins,
    serverCatch.icon,
    serverCatch.isTrophy ? 1 : 0
  )
  .run()
const commandWasInserted =
  Number(commandInsert.meta?.changes ?? 0) === 1

if (commandWasInserted && serverCatch.baitName) {
  const updatedBait = await env.FISH_DB
    .prepare(`
      UPDATE player_items
      SET quantity = quantity - 1
      WHERE LOWER(username) = LOWER(?)
        AND item_type = 'bait'
        AND item_name = ?
        AND quantity > 0
      RETURNING quantity
    `)
    .bind(username, serverCatch.baitName)
    .first()

  const remainingBait =
    Number(updatedBait?.quantity ?? 0)

  if (updatedBait && remainingBait <= 0) {
    await env.FISH_DB
      .prepare(`
        UPDATE player_loadout
        SET equipped_bait = NULL
        WHERE LOWER(username) = LOWER(?)
          AND equipped_bait = ?
      `)
      .bind(username, serverCatch.baitName)
      .run()
  }
}
console.log(
  `ðŸŽ£ Server rolled ${serverCatch.name} (${serverCatch.weight} lb, ${serverCatch.coins} coins) for ${username}`
)
await env.FISH_DB
  .prepare(`
    INSERT OR IGNORE INTO players (username)
    VALUES (?)
  `)
  .bind(username)
  .run()
  if (commandWasInserted) {
  const processedAt = Math.floor(Date.now() / 1000)

  const eligible = `
    kick_message_id = ?
    AND username = ? COLLATE NOCASE
    AND command = '!fish'
    AND processed_at IS NULL
    AND catch_name IS NOT NULL
    AND catch_weight IS NOT NULL
    AND catch_coins IS NOT NULL
    AND catch_coins >= 0
    AND COALESCE(catch_type, 'fish')
      IN ('fish', 'junk', 'treasure')
  `

  const [, processed] = await env.FISH_DB.batch([

    env.FISH_DB.prepare(`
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
    `).bind(kickMessageId, username),

    env.FISH_DB.prepare(`
      UPDATE fish_commands
      SET processed_at = ?
      WHERE ${eligible}
      RETURNING id
    `).bind(processedAt, kickMessageId, username)

  ])

  const processedCommand = processed.results[0]

  if (processedCommand) {

let catchMessage


if (serverCatch.type === 'junk') {
  catchMessage = `ðŸ—‘ï¸ ${username} fished up a ${serverCatch.weight.toFixed(1)} lb ${serverCatch.name}! [${serverCatch.rarity}] +${serverCatch.coins} coins`
} else if (serverCatch.type === 'treasure') {
  catchMessage = `âœ¨ ${username} found a ${serverCatch.weight.toFixed(1)} lb ${serverCatch.name}! [${serverCatch.rarity}] +${serverCatch.coins} coins`
} else {
  catchMessage = `ðŸŽ£ ${username} caught a ${serverCatch.weight.toFixed(1)} lb ${serverCatch.name}! [${serverCatch.rarity}] +${serverCatch.coins} coins`
}

if (serverCatch.specialMessage) {
  catchMessage += ` ${serverCatch.specialMessage}`
}
   await sendKickChatMessage(
  env,
  catchMessage
)
    console.log(
      `âœ… Server completed catch ${processedCommand.id} for ${username}`
    )
  }
}
      console.log(`ðŸŽ£ Saved !fish command for ${username}`)
    }
if (message.toLowerCase().startsWith('!buybait ')) {
  const baitKey = message
    .slice('!buybait '.length)
    .trim()
    .toLowerCase()

  const bait = BAITS[baitKey]

 if (!bait) {
  await sendKickChatMessage(
    env,
    `ðŸª± ${username}, I don't recognize that bait. Try !balance to see your bait options.`
  )
console.log(`Unknown bait requested by ${username}: ${baitKey}`)
} else {

    // Make sure the player exists.
    await env.FISH_DB
      .prepare(`
        INSERT OR IGNORE INTO players (username)
        VALUES (?)
      `)
      .bind(username)
      .run()

    const player = await env.FISH_DB
      .prepare(`
        SELECT username, coins
        FROM players
        WHERE LOWER(username) = LOWER(?)
      `)
      .bind(username)
      .first()

    if (!player) {
      console.error(`Could not find player ${username}`)
   } else if (Number(player.coins) < bait.cost) {
  await sendKickChatMessage(
    env,
    `âŒ ${username} doesn't have enough coins! ${bait.replyName} cost ${bait.cost} coins. Balance: ${player.coins} coins`
  )

  console.log(
    `${username} does not have enough coins for ${bait.name}`
  )
    } else {
      await env.FISH_DB.batch([
        env.FISH_DB
          .prepare(`
            UPDATE players
            SET coins = coins - ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE username = ?
          `)
          .bind(bait.cost, player.username),

        env.FISH_DB
          .prepare(`
            INSERT INTO player_items
              (username, item_type, item_name, quantity)
            VALUES (?, 'bait', ?, 5)
            ON CONFLICT(username, item_type, item_name)
            DO UPDATE SET quantity = quantity + 5
          `)
          .bind(player.username, bait.name),

env.FISH_DB
  .prepare(`
    INSERT INTO player_loadout (username, equipped_bait)
    VALUES (?, ?)
    ON CONFLICT(username)
    DO UPDATE SET equipped_bait = excluded.equipped_bait
  `)
  .bind(player.username, bait.name),
])

      const updatedPlayer = await env.FISH_DB
        .prepare(`
          SELECT coins
          FROM players
          WHERE username = ?
        `)
        .bind(player.username)
        .first()
        const updatedBait = await env.FISH_DB
  .prepare(`
    SELECT quantity
    FROM player_items
    WHERE username = ?
      AND item_type = 'bait'
      AND item_name = ?
  `)
  .bind(player.username, bait.name)
  .first()
await sendKickChatMessage(
  env,
 `ðŸª± ${username} bought 5 ${bait.replyName} for ${bait.cost} coins and equipped it! Balance: ${updatedPlayer.coins}`
)
      console.log(
        `ðŸª± ${username} bought 5 ${bait.name} for ${bait.cost} coins. Balance: ${updatedPlayer?.coins}`
      )
    }
  }
}

if (message.toLowerCase().startsWith('!buyrod ')) {
  const rodKey = message
    .slice('!buyrod '.length)
    .trim()
    .toLowerCase()

  const rodAliases = {
    "grandpa": {
      name: "Grandpa's Old Rod",
      cost: 0,
    },
    "grandpa's old rod": {
      name: "Grandpa's Old Rod",
      cost: 0,
    },
    "fiberglass": {
      name: "Fiberglass Rod",
      cost: 150,
    },
    "fiberglass rod": {
      name: "Fiberglass Rod",
      cost: 150,
    },
    "carbon": {
      name: "Carbon Rod",
      cost: 500,
    },
    "carbon rod": {
      name: "Carbon Rod",
      cost: 500,
    },
    "legendary": {
      name: "Legendary Rod",
      cost: 1500,
    },
    "legendary rod": {
      name: "Legendary Rod",
      cost: 1500,
    },
  }

  const rod = rodAliases[rodKey]

  if (!rod) {
    await sendKickChatMessage(
      env,
      `ðŸŽ£ ${username}, unknown rod. Try: !buyrod fiberglass, !buyrod carbon, or !buyrod legendary`
    )
  } else {
    // Make sure player exists
    await env.FISH_DB
      .prepare(`
        INSERT OR IGNORE INTO players (username)
        VALUES (?)
      `)
      .bind(username)
      .run()

    const player = await env.FISH_DB
      .prepare(`
        SELECT username, coins
        FROM players
        WHERE LOWER(username) = LOWER(?)
      `)
      .bind(username)
      .first()

    const alreadyOwned = await env.FISH_DB
      .prepare(`
        SELECT 1
        FROM player_items
        WHERE LOWER(username) = LOWER(?)
          AND item_type = 'rod'
          AND LOWER(item_name) = LOWER(?)
      `)
      .bind(username, rod.name)
      .first()

    if (alreadyOwned) {
      await sendKickChatMessage(
        env,
        `ðŸŽ£ ${username}, you already own ${rod.name}. Use !equiprod ${rod.name} to equip it.`
      )
    } else if (Number(player?.coins ?? 0) < rod.cost) {
      await sendKickChatMessage(
        env,
        `âŒ ${username} doesn't have enough coins! ${rod.name} costs ${rod.cost} coins.`
      )
    } else {
      await env.FISH_DB.batch([
        env.FISH_DB
          .prepare(`
            UPDATE players
            SET coins = coins - ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE LOWER(username) = LOWER(?)
          `)
          .bind(rod.cost, username),

        env.FISH_DB
          .prepare(`
            INSERT INTO player_items
              (username, item_type, item_name, quantity)
            VALUES (?, 'rod', ?, 1)
          `)
          .bind(username, rod.name),

        env.FISH_DB
          .prepare(`
            INSERT INTO player_loadout (username, equipped_rod)
            VALUES (?, ?)
            ON CONFLICT(username)
            DO UPDATE SET equipped_rod = excluded.equipped_rod
          `)
          .bind(username, rod.name),
      ])

      const updatedPlayer = await env.FISH_DB
        .prepare(`
          SELECT coins
          FROM players
          WHERE LOWER(username) = LOWER(?)
        `)
        .bind(username)
        .first()

      await sendKickChatMessage(
        env,
        `ðŸŽ£ ${username} bought ${rod.name} for ${rod.cost} coins and equipped it! Balance: ${updatedPlayer?.coins ?? 0}`
      )
    }
  }
}
if (message.toLowerCase() === '!leaderboard') {
  const leaderboard = await env.FISH_DB
    .prepare(`
      SELECT
        username,
        catches,
        biggest_weight,
        biggest_species
      FROM players
      WHERE catches > 0
      ORDER BY catches DESC, biggest_weight DESC
      LIMIT 5
    `)
    .all()

  const players = leaderboard.results ?? []

  if (players.length === 0) {
    await sendKickChatMessage(
      env,
      `ðŸ† No fishing leaderboard entries yet!`
    )
  } else {
    const leaderboardText = players
      .map((player, index) => {
        const biggest =
          player.biggest_species && player.biggest_weight
            ? ` | Best: ${Number(player.biggest_weight).toFixed(1)} lb ${player.biggest_species}`
            : ''

        return `${index + 1}. ${player.username}: ${player.catches} catches${biggest}`
      })
      .join(' | ')

    await sendKickChatMessage(
      env,
      `ðŸ† Fishing Leaderboard | ${leaderboardText}`
    )
  }
}
if (message.toLowerCase() === '!inventory') {
  const inventory = await env.FISH_DB
    .prepare(`
      SELECT item_type, item_name, quantity
      FROM player_items
      WHERE LOWER(username) = LOWER(?)
      ORDER BY item_type, item_name
    `)
    .bind(username)
    .all()

  const items = inventory.results ?? []
const loadout = await env.FISH_DB
  .prepare(`
    SELECT equipped_rod, equipped_bait
    FROM player_loadout
    WHERE LOWER(username) = LOWER(?)
  `)
  .bind(username)
  .first()
  const rods = items
  .filter((item) => item.item_type === 'rod')
  .map((item) =>
    item.item_name === loadout?.equipped_rod
      ? `${item.item_name} âœ…`
      : item.item_name
  )

const baits = items
  .filter((item) => item.item_type === 'bait')
  .map((item) =>
    item.item_name === loadout?.equipped_bait
      ? `${item.item_name}: ${item.quantity} âœ…`
      : `${item.item_name}: ${item.quantity}`
  )

  const rodText =
    rods.length > 0 ? rods.join(', ') : 'None'

  const baitText =
    baits.length > 0 ? baits.join(', ') : 'None'

  await sendKickChatMessage(
    env,
    `ðŸŽ’ ${username}'s Inventory | Rods: ${rodText} | Baits: ${baitText}`
  )
}
if (message.toLowerCase() === '!gear') {
  const loadout = await env.FISH_DB
    .prepare(`
      SELECT equipped_rod, equipped_bait
      FROM player_loadout
      WHERE LOWER(username) = LOWER(?)
    `)
    .bind(username)
    .first()

  const equippedRod =
    loadout?.equipped_rod || 'None equipped'

  const equippedBait =
    loadout?.equipped_bait || 'None equipped'

  let baitQuantity = 0

  if (loadout?.equipped_bait) {
    const baitItem = await env.FISH_DB
      .prepare(`
        SELECT quantity
        FROM player_items
        WHERE LOWER(username) = LOWER(?)
          AND item_type = 'bait'
          AND item_name = ?
      `)
      .bind(username, loadout.equipped_bait)
      .first()

    baitQuantity = Number(baitItem?.quantity) || 0
  }

  await sendKickChatMessage(
  env,
  `ðŸŽ£ ${username}'s Gear | Rod: ${equippedRod} | Bait: ${equippedBait}${loadout?.equipped_bait ? ` (${baitQuantity} left)` : ''}`
)
}
if (message.toLowerCase().startsWith('!equiprod ')) {
  const requestedRod = message.slice('!equiprod '.length).trim()

  const ownedRod = await env.FISH_DB
    .prepare(
      `
      SELECT item_name, quantity
      FROM player_items
      WHERE LOWER(username) = LOWER(?)
        AND item_type = 'rod'
        AND LOWER(item_name) = LOWER(?)
        AND quantity > 0
      `
    )
    .bind(username, requestedRod)
    .first()

  if (!ownedRod) {
    await sendKickChatMessage(
      env,
      `ðŸŽ£ ${username}, you don't own a rod named "${requestedRod}".`
    )
  } else {
    await env.FISH_DB
      .prepare(
        `
        INSERT INTO player_loadout (username, equipped_rod)
        VALUES (?, ?)
        ON CONFLICT(username)
        DO UPDATE SET equipped_rod = excluded.equipped_rod
        `
      )
      .bind(username, ownedRod.item_name)
      .run()

    await sendKickChatMessage(
      env,
      `ðŸŽ£ ${username} equipped ${ownedRod.item_name}! âœ…`
    )
  }
}
if (message.toLowerCase().startsWith('!equipbait ')) {
  const requestedBait = message.slice('!equipbait '.length).trim()

  const ownedBait = await env.FISH_DB
    .prepare(
      `
      SELECT item_name, quantity
      FROM player_items
      WHERE LOWER(username) = LOWER(?)
        AND item_type = 'bait'
        AND LOWER(item_name) = LOWER(?)
        AND quantity > 0
      `
    )
    .bind(username, requestedBait)
    .first()

  if (!ownedBait) {
    await sendKickChatMessage(
      env,
      `ðŸª± ${username}, you don't own any bait named "${requestedBait}".`
    )
  } else {
    await env.FISH_DB
      .prepare(
        `
        INSERT INTO player_loadout (username, equipped_bait)
        VALUES (?, ?)
        ON CONFLICT(username)
        DO UPDATE SET equipped_bait = excluded.equipped_bait
        `
      )
      .bind(username, ownedBait.item_name)
      .run()

    await sendKickChatMessage(
      env,
      `ðŸª± ${username} equipped ${ownedBait.item_name}! You have ${ownedBait.quantity} left. âœ…`
    )
  }
}
if (message === '!balance') {
  await env.FISH_DB
    .prepare(`
      INSERT OR IGNORE INTO players (username)
      VALUES (?)
    `)
    .bind(username)
    .run()

  const player = await env.FISH_DB
    .prepare(`
      SELECT username, coins
      FROM players
      WHERE LOWER(username) = LOWER(?)
    `)
    .bind(username)
    .first()

  const baitResult = await env.FISH_DB
    .prepare(`
      SELECT item_name, quantity
      FROM player_items
      WHERE LOWER(username) = LOWER(?)
        AND item_type = 'bait'
    `)
    .bind(username)
    .all()

  const baitCounts = {
    Worm: 0,
    Minnow: 0,
    Cricket: 0,
    'Golden Lure': 0,
  }

  for (const item of baitResult.results ?? []) {
    if (
      Object.prototype.hasOwnProperty.call(
        baitCounts,
        item.item_name
      )
    ) {
      baitCounts[item.item_name] = Number(item.quantity) || 0
    }
  }

  await sendKickChatMessage(
    env,
    `ðŸ’° ${username}: ${player?.coins ?? 0} coins | ðŸª± Worms: ${baitCounts.Worm} | ðŸŸ Minnows: ${baitCounts.Minnow} | ðŸ¦— Crickets: ${baitCounts.Cricket} | âœ¨ Golden Lures: ${baitCounts['Golden Lure']}`
  )
}
if (message.toLowerCase() === '!fishhelp') {
 await sendKickChatMessage(
  env,
  `ðŸŽ£ Fishing | !fish - Cast | !balance - Coins & bait | !gear - Equipped gear | !inventory - Owned gear`
)

await sendKickChatMessage(
  env,
  `ðŸ›’ Gear | !buyrod fiberglass/carbon/legendary | !equiprod <rod> | !buybait <bait> | !equipbait <bait>`
)
}
    return new Response('OK', {
      status: 200,
    })
  } catch (error) {
    console.error('Kick webhook error:', error)

    return new Response('Bad Request', {
      status: 400,
    })
  }
}

