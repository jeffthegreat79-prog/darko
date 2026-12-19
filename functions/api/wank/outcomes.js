const headers = { 'Cache-Control': 'no-store' }

export async function onRequestGet({ request, env }) {
  const db = env.FISH_DB
  const after = new URL(request.url).searchParams.get('after')
  try {
    if (after === null) {
      const row = await db.prepare(`
        SELECT COALESCE(MAX(id), 0) AS latestId
        FROM wank_scan_outcomes
      `).first()
      return Response.json({ latestId: Number(row.latestId) }, { headers })
    }

    if (!/^\d+$/.test(after) || !Number.isSafeInteger(Number(after))) {
      return Response.json({ error: 'Invalid cursor' }, { status: 400, headers })
    }

    const event = await db.prepare(`
      SELECT o.id, o.username, o.outcome, o.heat, o.coins_lost,
             o.garage_id, g.vehicle_id, g.vehicle_name, g.rarity, g.value
      FROM wank_scan_outcomes o
      LEFT JOIN player_garage g ON g.id = o.garage_id
      WHERE o.id > ?
      ORDER BY o.id ASC
      LIMIT 1
    `).bind(Number(after)).first()

    return Response.json({ event: event ?? null }, { headers })
  } catch (error) {
    console.error('WANK outcomes feed:', error)
    return Response.json({ error: 'Unable to load scan outcomes' }, { status: 500, headers })
  }
}
