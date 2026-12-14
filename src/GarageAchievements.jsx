import { useEffect, useState, useRef } from 'react'

const milestones = [
  { milestone: 3, name: 'Rookie Collector', reward: 250 },
  { milestone: 6, name: 'Street Racer', reward: 750 },
  { milestone: 9, name: 'Garage King', reward: 1500 },
  { milestone: 12, name: 'Exotic Collector', reward: 3000 },
  { milestone: 15, name: 'Automotive Elite', reward: 5000 },
  { milestone: 18, name: 'Master Collector', reward: 15000 }
]

const styles = {
  3:  { color: '#aab5c3', icon: '🥉' },
  6:  { color: '#48df84', icon: '🏁' },
  9:  { color: '#59a6ff', icon: '👑' },
  12: { color: '#b884ff', icon: '💎' },
  15: { color: '#ffd166', icon: '🌟' },
  18: { color: '#ff526a', icon: '🏆' }
}

const format = n => Number(n).toLocaleString('en-US')

async function getAchievements() {
  const response = await fetch('/api/wank/achievements', {
    cache: 'no-store'
  })

  if (!response.ok) {
    throw new Error('Achievements unavailable')
  }

  return response.json()
}

export default function GarageAchievements({
  demo,
  collected,
  onCoinsChange,
  onBusyChange,
  disabled
}) {
  const [items, setItems] = useState([])
  const [demoClaims, setDemoClaims] = useState([])
  const [loading, setLoading] = useState(!demo)
  const [claiming, setClaiming] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const busy = useRef(false)

  useEffect(() => {
    if (demo) return

    let cancelled = false

    getAchievements()
      .then(data => {
        if (!cancelled) setItems(data.achievements)
      })
      .catch(err => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [demo, collected])

  const achievements = demo
    ? milestones.map(a => ({
        ...a,
        unlocked: collected >= a.milestone,
        claimed: demoClaims.includes(a.milestone),
        claimable: collected >= a.milestone &&
          !demoClaims.includes(a.milestone)
      }))
    : items

  async function claimReward(a) {
    if (busy.current || disabled || !a.claimable) return

    busy.current = true
    onBusyChange(true)
    setClaiming(a.milestone)
    setMessage('')

    try {
      if (demo) {
        setDemoClaims(previous => [
          ...previous, a.milestone
        ])

        onCoinsChange(previous => previous + a.reward)

        setMessage(
          a.name + ' unlocked! +' +
          format(a.reward) + ' coins (Demo)'
        )

        return
      }

      let resultMessage

      try {
        const response = await fetch('/api/wank/achievements', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            milestone: a.milestone
          })
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          resultMessage = result.error || 'Claim rejected'
        } else {
          setItems(previous => previous.map(item =>
            item.milestone === a.milestone
              ? { ...item, claimed: true, claimable: false }
              : item
          ))

          resultMessage =
            result.achievement + ' unlocked! +' +
            format(result.reward) + ' coins!'
        }
      } catch {
        resultMessage = 'Unable to confirm reward.'
      }

      try {
        const status = await getAchievements()
        setItems(status.achievements)

        const response = await fetch('/api/wank/garage', {
          cache: 'no-store'
        })

        if (!response.ok) {
          throw new Error('Balance unavailable')
        }

        const garage = await response.json()
        onCoinsChange(Number(garage.coins ?? 0))

        setMessage(resultMessage)
      } catch {
        setMessage(
          resultMessage + ' Refresh the page to verify your rewards and balance.'
        )
      }

    } finally {
      busy.current = false
      onBusyChange(false)
      setClaiming(null)
    }
  }

  const claimedCount = achievements.filter(
    a => a.claimed
  ).length

  return (
    <section className="garage-achievements">
      <div className="garage-achievement-header">
        <h2>COLLECTION ACHIEVEMENTS</h2>
        <span>{claimedCount}/6 REWARDS CLAIMED</span>
      </div>

      <p className="garage-achievement-subtitle">
        BUILD YOUR COLLECTION. EARN YOUR REWARDS.
      </p>

      {message && (
        <div className="garage-sale-message" role="status">
          {message}
        </div>
      )}

      {loading ? (
        <p>Loading achievements...</p>
      ) : error ? (
        <p>{error}</p>
      ) : (
        <div className="garage-achievement-grid">
          {achievements.map(a => {
            const style = styles[a.milestone]
            const progress = Math.min(
              100, collected / a.milestone * 100
            )

            return (
              <article
                key={a.milestone}
                className={
                  'garage-achievement-card' +
                  (a.unlocked ? ' unlocked' : '')
                }
                style={{ '--achievement': style.color }}
              >
                <div className="garage-achievement-icon">
                  {style.icon}
                </div>

                <h3>{a.name}</h3>

                <p>
                  Discover {a.milestone} unique vehicles
                </p>

                <strong className="garage-achievement-reward">
                  +{format(a.reward)} COINS
                </strong>

                <div className="garage-achievement-track">
                  <div style={{ width: progress + '%' }} />
                </div>

                <small>
                  {Math.min(collected, a.milestone)}
                  /{a.milestone} COLLECTED
                </small>

                {a.claimed ? (
                  <div className="garage-achievement-claimed">
                    ✓ REWARD CLAIMED
                  </div>
                ) : a.claimable ? (
                  <button
                    className="garage-claim-button"
                    disabled={claiming !== null || disabled}
                    onClick={() => claimReward(a)}
                  >
                    {claiming === a.milestone
                      ? 'CLAIMING...'
                      : 'CLAIM REWARD'}
                  </button>
                ) : (
                  <div className="garage-achievement-locked">
                    LOCKED
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <div className="garage-achievement-footer">
        TOTAL AVAILABLE REWARDS: 25,500 COINS
      </div>
    </section>
  )
}
