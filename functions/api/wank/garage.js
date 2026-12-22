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
      SELECT username, kick_user_id, expires_at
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
        MAX(vehicle_name) AS vehicle_name,
        MAX(rarity) AS rarity,
        MAX(value) AS value,
        SUM(value) AS totalValue
      FROM player_garage
      WHERE username = ? COLLATE NOCASE
      AND NOT EXISTS (
        SELECT 1 FROM wank_sales s
        WHERE s.garage_id = player_garage.id
      )
      GROUP BY vehicle_id
    `).bind(session.username).all()


const heatData = await env.FISH_DB.prepare(`
  SELECT
    COALESCE(h.heat, 0) AS stored_heat,
    COALESCE(h.updated_at, ?) AS updated_at,
    s.heat_per_scan,
    s.decay_per_minute,
    e.enabled,
    e.police_base,
    e.police_heat_bonus,
    e.gang_base,
    e.gang_heat_bonus,
    e.empty_chance
  FROM wank_heat_settings s
  CROSS JOIN wank_encounter_settings e
  LEFT JOIN wank_heat h
    ON h.username = ? COLLATE NOCASE
  WHERE s.id = 1 AND e.id = 1
`).bind(Date.now(), session.username).first()

if (!heatData) {
  throw new Error('WANK settings missing')
}

const elapsedMinutes = Math.max(
  0,
  (Date.now() - Number(heatData.updated_at)) / 60000
)

const decay = Number(heatData.decay_per_minute)
const heatPerScan = Number(heatData.heat_per_scan)

const currentHeat = Math.min(
  100,
  Math.max(
    0,
    Number(heatData.stored_heat) -
    elapsedMinutes * decay
  )
)

const nextScanHeat = Math.min(
  100,
  currentHeat + heatPerScan
)

const encountersEnabled =
  Number(heatData.enabled) === 1

const policeRisk = encountersEnabled
  ? Number(heatData.police_base) +
    Number(heatData.police_heat_bonus) * nextScanHeat / 100
  : 0

const gangRisk = encountersEnabled
  ? Number(heatData.gang_base) +
    Number(heatData.gang_heat_bonus) * nextScanHeat / 100
  : 0

return Response.json({
  success: true,
  connected: true,
  canManageWank: String(session.kick_user_id) === '1575632',
  username: session.username,
  coins: Number(player?.coins ?? 0),
  vehicles: results,

  heat: currentHeat,
  wantedLevel: Math.ceil(currentHeat / 20),
  heatPerScan,
  decayPerMinute: decay,
  encountersEnabled,
  policeRisk,
  gangRisk,
  emptyRisk: encountersEnabled
    ? Number(heatData.empty_chance)
    : 0,
  secondsUntilClear: currentHeat === 0
    ? 0
    : decay > 0
      ? Math.ceil(currentHeat / decay * 60)
      : null,
  heatCheckedAt: Date.now()
}, { headers })


  } catch (error) {
    console.error('WANK garage:', error)

    return Response.json({
      success: false,
      error: 'Unable to load garage'
    }, { status: 500, headers })
  }
}


