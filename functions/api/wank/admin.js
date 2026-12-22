const BROADCASTER_ID = '1575632'
const headers = { 'Cache-Control': 'no-store' }

const limits = Object.freeze({
  enabled: 1,
  police_base: 100,
  police_heat_bonus: 100,
  gang_base: 100,
  gang_heat_bonus: 100,
  empty_chance: 100,
  police_fine_percent: 100,
  police_fine_max: 1000000,
  gang_loss_percent: 100,
  gang_loss_max: 1000000,
  common_gain: 100,
  common_max_pct: 100,
  uncommon_gain: 100,
  uncommon_max_pct: 100,
  rare_gain: 100,
  rare_max_pct: 100,
  epic_gain: 100,
  epic_max_pct: 100,
  legendary_gain: 100,
  legendary_max_pct: 100,
  mythical_gain: 100,
  mythical_max_pct: 100,
  black_market_gain: 100,
  black_market_max_pct: 100,
  heat_per_scan: 100,
  decay_per_minute: 100,
})

function reply(data, status = 200) {
  return Response.json(data, { status, headers })
}

async function authenticate(request, env) {
  const sessionId = (request.headers.get('Cookie') || '')
    .split(';')
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith('kick_viewer_session='))
    ?.slice('kick_viewer_session='.length)

  if (!sessionId) return false

  const session = await env.FISH_DB.prepare(`
    SELECT kick_user_id FROM kick_viewer_sessions
    WHERE session_id = ? AND expires_at > ?
  `).bind(sessionId, Date.now()).first()

  return String(session?.kick_user_id) === BROADCASTER_ID
}

function validOrigin(request, env) {
  const url = new URL(request.url)
  const local = ['localhost', '127.0.0.1'].includes(url.hostname)
  const allowed = url.origin === 'https://darko.wtf' ||
    (local && env.WANK_DEV_TEST === '1')
  return allowed && request.headers.get('Origin') === url.origin
}

function readStatements(db) {
  return [
    db.prepare(`SELECT
      e.enabled, e.police_base, e.police_heat_bonus,
      e.gang_base, e.gang_heat_bonus, e.empty_chance,
      e.police_fine_percent, e.police_fine_max,
      e.gang_loss_percent, e.gang_loss_max,
      h.heat_per_scan, h.decay_per_minute, r.*, w.scans_enabled
      FROM wank_encounter_settings e
      JOIN wank_heat_settings h ON h.id = e.id
      JOIN wank_rarity_heat r ON r.id = e.id
      JOIN wank_switch w ON w.id = e.id
      WHERE e.id = 1`),
    db.prepare(`SELECT outcome, COUNT(*) AS count,
      COALESCE(SUM(coins_lost), 0) AS coins_lost
      FROM wank_scan_outcomes GROUP BY outcome`),
  ]
}

function snapshot(results) {
  const [settingsResult, statsResult] = results.slice(-2)
  const settings = settingsResult.results[0]
  if (!settings) throw new Error('WANK settings missing; apply migrations first')
  const stats = { vehicle: 0, police: 0, gang: 0, empty: 0, coinsLost: 0 }
  for (const row of statsResult.results) {
    if (['vehicle', 'police', 'gang', 'empty'].includes(row.outcome)) {
      stats[row.outcome] = Number(row.count)
      stats.coinsLost += Number(row.coins_lost)
    }
  }
  return { success: true, settings, stats }
}

function validate(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    return 'Settings are required'
  }
  for (const [key, max] of Object.entries(limits)) {
    const value = settings[key]
    if (!Number.isSafeInteger(value) || value < 0 || value > max) {
      return `${key} must be a whole number between 0 and ${max}`
    }
  }
  if (settings.police_base + settings.police_heat_bonus +
      settings.gang_base + settings.gang_heat_bonus + settings.empty_chance > 100) {
    return 'Combined encounter chances at maximum heat cannot exceed 100%'
  }
  return null
}

export async function onRequestGet({ request, env }) {
  try {
    if (!(await authenticate(request, env))) {
      return reply({ success: false, error: 'Unauthorized: sign in as DarkoVision' }, 403)
    }
    return reply(snapshot(await env.FISH_DB.batch(readStatements(env.FISH_DB))))
  } catch (error) {
    console.error('WANK admin read:', error)
    return reply({ success: false, error: 'Could not load WANK settings' }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!validOrigin(request, env) || !(await authenticate(request, env))) {
      return reply({ success: false, error: 'Unauthorized or invalid origin' }, 403)
    }
    const body = await request.json().catch(() => null)
    const db = env.FISH_DB
    let writes
    if (body?.action === 'setScans') {
      if (typeof body.active !== 'boolean') return reply({ success: false, error: 'Choose on or off' }, 400)
      writes = [db.prepare('UPDATE wank_switch SET scans_enabled = ? WHERE id = 1').bind(Number(body.active))]
    } else if (body?.action === 'disable') {
      writes = [db.prepare('UPDATE wank_encounter_settings SET enabled = 0 WHERE id = 1')]
    } else if (body?.action === 'save') {
      const s = body.settings
      const error = validate(s)
      if (error) return reply({ success: false, error }, 400)
      writes = [
        db.prepare(`UPDATE wank_encounter_settings SET
          enabled = ?, police_base = ?, police_heat_bonus = ?,
          gang_base = ?, gang_heat_bonus = ?, empty_chance = ?,
          police_fine_percent = ?, police_fine_max = ?,
          gang_loss_percent = ?, gang_loss_max = ? WHERE id = 1`)
          .bind(s.enabled, s.police_base, s.police_heat_bonus,
            s.gang_base, s.gang_heat_bonus, s.empty_chance,
            s.police_fine_percent, s.police_fine_max,
            s.gang_loss_percent, s.gang_loss_max),
        db.prepare(`UPDATE wank_heat_settings SET
          heat_per_scan = ?, decay_per_minute = ? WHERE id = 1`)
          .bind(s.heat_per_scan, s.decay_per_minute),
        db.prepare(`UPDATE wank_rarity_heat SET
          common_gain = ?,
          common_max_pct = ?,
          uncommon_gain = ?,
          uncommon_max_pct = ?,
          rare_gain = ?,
          rare_max_pct = ?,
          epic_gain = ?,
          epic_max_pct = ?,
          legendary_gain = ?,
          legendary_max_pct = ?,
          mythical_gain = ?,
          mythical_max_pct = ?,
          black_market_gain = ?,
          black_market_max_pct = ? WHERE id = 1`)
          .bind(s.common_gain, s.common_max_pct, s.uncommon_gain, s.uncommon_max_pct, s.rare_gain, s.rare_max_pct, s.epic_gain, s.epic_max_pct, s.legendary_gain, s.legendary_max_pct, s.mythical_gain, s.mythical_max_pct, s.black_market_gain, s.black_market_max_pct),
      ]
    } else {
      return reply({ success: false, error: 'Invalid action' }, 400)
    }
    // Both settings rows must be installed before any writes.
    const current = await db.batch(readStatements(db))
    if (!current[0].results[0]) {
      return reply({ success: false, error: 'WANK migrations required' }, 503)
    }
    return reply(snapshot(await db.batch([...writes, ...readStatements(db)])))
  } catch (error) {
    console.error('WANK admin write:', error)
    return reply({ success: false, error: 'Could not update WANK settings' }, 500)
  }
}
