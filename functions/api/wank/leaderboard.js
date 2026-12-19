export async function onRequestGet({ env }) {
  const headers = { 'Cache-Control': 'no-store' }

  try {
    const { results } = await env.FISH_DB.prepare(`
      SELECT
        MIN(g.username) AS username,
        COUNT(*) AS totalVehicles,
        COUNT(DISTINCT CASE WHEN g.rarity <> 'Black Market' THEN g.vehicle_id END) AS uniqueVehicles,
        SUM(g.value) AS garageValue
      FROM player_garage g
      WHERE NOT EXISTS (
        SELECT 1
        FROM wank_sales s
        WHERE s.garage_id = g.id
      )
      GROUP BY g.username COLLATE NOCASE
      ORDER BY garageValue DESC,
        uniqueVehicles DESC,
        username COLLATE NOCASE ASC
      LIMIT 25
    `).all()

    return Response.json({
      success: true,
      leaderboard: results.map((player, index) => ({
        rank: index + 1,
        ...player
      }))
    }, { headers })

  } catch (error) {
    console.error('WANK leaderboard:', error)

    return Response.json({
      success: false,
      error: 'Unable to load leaderboard'
    }, { status: 500, headers })
  }
}
