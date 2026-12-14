export async function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  const after = url.searchParams.get('after')

  const headers = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*'
}

  if (after === null) {
    const latest = await env.FISH_DB
      .prepare(`
        SELECT COALESCE(MAX(id), 0) AS latestId
        FROM player_garage
      `)
      .first()

    return Response.json(latest, { headers })
  }

  const lastId = Number(after)

  if (!Number.isSafeInteger(lastId) || lastId < 0) {
    return Response.json(
      { error: 'Invalid vehicle ID' },
      { status: 400, headers }
    )
  }

  const vehicle = await env.FISH_DB
    .prepare(`
      SELECT *
      FROM player_garage
      WHERE id > ?
      ORDER BY id ASC
      LIMIT 1
    `)
    .bind(lastId)
    .first()

  return Response.json({ vehicle }, { headers })
}