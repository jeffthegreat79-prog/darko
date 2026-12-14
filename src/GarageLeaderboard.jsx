import { useEffect, useState } from 'react'

const format = n => Number(n).toLocaleString('en-US')

export default function GarageLeaderboard({
  username,
  collectionSize,
  refreshKey
}) {
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadLeaderboard() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch('/api/wank/leaderboard', {
          cache: 'no-store'
        })

        if (!response.ok) {
          throw new Error('Leaderboard unavailable')
        }

        const data = await response.json()

        if (!cancelled) {
          setPlayers(data.leaderboard)
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadLeaderboard()
    return () => { cancelled = true }
  }, [refreshKey, reload])

  return (
    <section className="garage-leaderboard">
      <div className="garage-leaderboard-header">
        <div>
          <h2>GARAGE LEADERBOARD</h2>
          <p>THE STREETS' MOST VALUABLE COLLECTIONS</p>
        </div>

        <button onClick={() => setReload(n => n + 1)}>
          REFRESH
        </button>
      </div>

      {loading ? (
        <p>Loading rankings...</p>
      ) : error ? (
        <p>{error}</p>
      ) : players.length === 0 ? (
        <p>No garages ranked yet. Be the first!</p>
      ) : (
        <div className="garage-table-wrap">
          <table className="garage-rank-table">
            <thead>
              <tr>
                <th>RANK</th>
                <th>PLAYER</th>
                <th>VEHICLES</th>
                <th>COLLECTION</th>
                <th>GARAGE VALUE</th>
              </tr>
            </thead>

            <tbody>
              {players.map(p => {
                const isMe = username &&
                  p.username.toLowerCase() === username.toLowerCase()

                return (
                  <tr
                    key={p.username}
                    data-rank={p.rank}
                    className={isMe ? 'garage-my-rank' : ''}
                  >
                    <td>
                      {p.rank === 1 ? '🥇' :
                       p.rank === 2 ? '🥈' :
                       p.rank === 3 ? '🥉' :
                       '#' + p.rank}
                    </td>

                    <td>
                      {p.username}
                      {isMe && <span className="garage-you"> YOU</span>}
                    </td>

                    <td>{format(p.totalVehicles)}</td>

                    <td>
                      {p.uniqueVehicles}/{collectionSize || '—'}
                    </td>

                    <td className="garage-rank-value">
                      {format(p.garageValue)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="garage-rank-footer">
        TOP 25 PLAYERS // RANKED BY CURRENT GARAGE VALUE
      </p>
    </section>
  )
}
