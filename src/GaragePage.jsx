import { useEffect, useState, useRef } from 'react'
import './GaragePage.css'
import GarageAchievements from './GarageAchievements.jsx'
import GarageLeaderboard from './GarageLeaderboard.jsx'
import GarageHeat from './GarageHeat.jsx'

const colors = {
  Common: '#aab5c3',
  Uncommon: '#48df84',
  Rare: '#59a6ff',
  Epic: '#b884ff',
  Legendary: '#ffd166',
  Mythical: '#ff526a',
  'Black Market': '#ffca63'
}

const format = n => Number(n).toLocaleString('en-US')

const demo = ['localhost', '127.0.0.1'].includes(
  window.location.hostname
) && new URLSearchParams(window.location.search).get('demo') === '1'

export default function GaragePage() {
  const [catalog, setCatalog] = useState([])
  const [owned, setOwned] = useState([])
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')
  const [coins, setCoins] = useState(0)
  const [heatSnapshot, setHeatSnapshot] = useState(null)
  const [heatStale, setHeatStale] = useState(false)
  const [achievementBusy, setAchievementBusy] = useState(false)
  const [selling, setSelling] = useState(null)
  const [saleMessage, setSaleMessage] = useState('')
  const [retryVehicle, setRetryVehicle] = useState(null)
  const pendingSale = useRef(null)
  const saleBusy = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function loadGarage() {
      try {
        const response = await fetch('/api/wank/catalog', {
          cache: 'no-store'
        })

        if (!response.ok) throw new Error('Catalog unavailable')

        const data = await response.json()
        if (cancelled) return

        setCatalog(data.vehicles)

        if (demo) {
          setUsername('DarkoVision - DEMO')
          setCoins(5000)
          setHeatSnapshot({ heat: 62, wantedLevel: 4, secondsUntilClear: 1240, receivedAt: Date.now(), encountersEnabled: true })
          setOwned([
            { vehicle_id: 'supra-mk4', quantity: 2, totalValue: 1700 },
            { vehicle_id: 'ferrari-f40', quantity: 1, totalValue: 15000 },
            { vehicle_id: 'tourbillon', quantity: 1, totalValue: 30000 },
            { vehicle_id: 'wrx-sti', quantity: 3, totalValue: 1200 }
          ])
          return
        }

        const garage = await fetch('/api/wank/garage', {
          cache: 'no-store'
        })

        if (garage.status === 401) return
        if (!garage.ok) throw new Error('Garage unavailable')

        const result = await garage.json()
        if (cancelled) return

        setUsername(result.username)
        setCoins(Number(result.coins ?? 0))
        setOwned(result.vehicles)
        setHeatSnapshot({ ...result, receivedAt: Date.now() })

      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadGarage()
    return () => { cancelled = true }
  }, [])

  // Poll only heat; do not overwrite balances or garage state during a sale.
  useEffect(() => {
    if (demo || !username) return
    let cancelled = false
    let timer
    const controller = new AbortController()

    async function refreshHeat() {
      try {
        const response = await fetch('/api/wank/garage', {
          cache: 'no-store',
          signal: controller.signal
        })
        if (!response.ok) throw new Error('Heat refresh unavailable')
        const data = await response.json()
        if (data.username !== username || data.heat == null) throw new Error('Heat data unavailable')
        if (!cancelled) {
          setHeatSnapshot({ ...data, receivedAt: Date.now() })
          setHeatStale(false)
        }
      } catch (error) {
        if (!cancelled) setHeatStale(true)
      } finally {
        if (!cancelled) timer = setTimeout(refreshHeat, 10000)
      }
    }

    timer = setTimeout(refreshHeat, 10000)
    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [username])

  async function handleSell(v, record) {
    if (saleBusy.current || achievementBusy) return

    const pending = pendingSale.current

    if (pending && pending.vehicleId !== v.id) return
    if (!pending && Number(record.quantity) <= 1) return

    if (!pending && !window.confirm(
      'Sell one ' + v.name + ' for ' +
      format(v.value) + ' coins?\n\n' +
      'Your last copy will remain in your garage.'
    )) return

    saleBusy.current = true
    setSelling(v.id)
    setSaleMessage('')

    try {
      if (demo) {
        setOwned(previous => previous.map(item =>
          item.vehicle_id === v.id
            ? {
                ...item,
                quantity: Number(item.quantity) - 1,
                totalValue: Number(item.totalValue) - v.value
              }
            : item
        ))

        setCoins(previous => previous + v.value)
        setSaleMessage(
          'Sold ' + v.name + ' for ' +
          format(v.value) + ' coins! (Demo)'
        )

        return
      }

      const sale = pending || {
        vehicleId: v.id,
        requestId: crypto.randomUUID()
      }

      pendingSale.current = sale

      const response = await fetch('/api/wank/sell', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(sale)
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        if ([400, 401, 403, 409].includes(response.status)) {
          pendingSale.current = null
          setRetryVehicle(null)
          setSaleMessage(result.error || 'Sale rejected')
          return
        }

        throw new Error(result.error || 'Sale unavailable')
      }

      const refresh = await fetch('/api/wank/garage', {
        cache: 'no-store'
      })

      if (!refresh.ok) {
        throw new Error('Garage refresh failed')
      }

      const updated = await refresh.json()

      setOwned(updated.vehicles)
      setCoins(Number(updated.coins ?? result.coins))

      pendingSale.current = null
      setRetryVehicle(null)

      setSaleMessage(
        'Sold ' + v.name + ' for ' +
        format(result.payout) + ' coins!'
      )

    } catch (error) {
      setRetryVehicle(v.id)
      setSaleMessage(
        'Unable to confirm sale. Retry the same sale safely.'
      )
    } finally {
      saleBusy.current = false
      setSelling(null)
    }
  }

  const ownership = Object.fromEntries(
    owned.map(v => [v.vehicle_id, v])
  )

  const totalCars = owned.reduce(
    (sum, v) => sum + Number(v.quantity), 0
  )

  const totalValue = owned.reduce(
    (sum, v) => sum + Number(v.totalValue), 0
  )

  const collected = catalog.filter(
    v => ownership[v.id]
  ).length

  const progress = catalog.length
    ? Math.round(collected / catalog.length * 100)
    : 0

  const discoveredBlackMarket = owned
    .filter(v => v.rarity === 'Black Market')
    .map(v => ({
      id: v.vehicle_id,
      name: v.vehicle_name,
      rarity: v.rarity,
      value: Number(v.value)
    }))

  const visible = [...catalog, ...discoveredBlackMarket].filter(v =>
    filter === 'All' ||
    (filter === 'Owned' && ownership[v.id]) ||
    (filter === 'Missing' && !ownership[v.id]) ||
    v.rarity === filter
  )

  return (
    <main className="garage-page">
      <div className="garage-top">
        <a href="/">Back to Fishing Pond</a>
        <span>DARKOVISION // STREET SCANNER</span>
      </div>

      <h1>MY GARAGE</h1>
      <p className="garage-subtitle">
        Scan. Collect. Build your automotive empire.
      </p>

      {demo && (
        <div className="garage-demo">DEVELOPER DEMO MODE</div>
      )}

      {loading ? (
        <p>Loading your garage...</p>
      ) : error ? (
        <p>{error}</p>
      ) : !username ? (
        <div className="garage-login">
          <h2>Connect your Kick account</h2>
          <p>Sign in from the fishing pond to view your garage.</p>
          <a href="/">Return to Darko.wtf</a>
        </div>
      ) : (
        <>
          {!demo && !heatStale && heatSnapshot?.canManageWank === true && (
            <a href="/wank-admin" style={{display:'inline-block', padding:'10px 16px', borderRadius:8, background:'#53fc86', color:'#081510', fontWeight:800, textDecoration:'none'}}>
              ⚙ Admin Panel
            </a>
          )}
          <p className="garage-owner">GARAGE OWNER: {username}</p>

          <div className="garage-wallet">
            <span>AVAILABLE COINS</span>
            <strong>{format(coins)}</strong>
          </div>

          <GarageHeat snapshot={heatSnapshot} stale={heatStale} demo={demo} />

          {saleMessage && (
            <div className="garage-sale-message" role="status">
              {saleMessage}
            </div>
          )}

          <div className="garage-stats">
            <div>
              <small>VEHICLES OWNED</small>
              <strong>{format(totalCars)}</strong>
            </div>
            <div>
              <small>COLLECTION</small>
              <strong>{collected}/{catalog.length}</strong>
            </div>
            <div>
              <small>GARAGE VALUE</small>
              <strong>{format(totalValue)}</strong>
              <small>COINS</small>
            </div>
          </div>

          <div className="garage-progress">
            <p>COLLECTION COMPLETION - {progress}%</p>
            <div className="garage-track">
              <div style={{ width: progress + '%' }} />
            </div>
          </div>


          <GarageAchievements
            demo={demo}
            collected={collected}
            onCoinsChange={setCoins}
            onBusyChange={setAchievementBusy}
            disabled={selling !== null || retryVehicle !== null}
          />

          <div className="garage-filters">
            {['All', 'Owned', 'Missing', ...Object.keys(colors)].map(f => (
              <button
                key={f}
                className={filter === f ? 'selected' : ''}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="garage-grid">
            {visible.map(v => {
              const record = ownership[v.id]
              return (
                <article
                  key={v.id}
                  className={'garage-card' + (record ? '' : ' locked')}
                  style={{ '--rarity': colors[v.rarity] }}
                >
                  <div className="garage-rarity">{v.rarity}</div>
                  <div className="garage-car">
                    <img
                      src={'/overlays/wank-cars/' + v.id + '.webp'}
                      alt={record ? v.name : 'Undiscovered vehicle'}
                    />
                    {!record && <span>?</span>}
                  </div>
                  <h2>{record ? v.name : 'Undiscovered vehicle'}</h2>
                  <p>
                    {record
                      ? 'Owned: ' + record.quantity
                      : 'Not yet collected'}
                  </p>
                  <div className="garage-card-value">
                    {record
                      ? format(v.value) + ' coins'
                      : 'LOCKED'}
                  </div>
                  {record && (Number(record.quantity) > 1 ||
                    retryVehicle === v.id) && (
                    <button
                      className="garage-sell"
                      disabled={achievementBusy || selling !== null ||
                        (retryVehicle !== null && retryVehicle !== v.id)}
                      onClick={() => handleSell(v, record)}
                    >
                      {selling === v.id
                        ? 'SELLING...'
                        : retryVehicle === v.id
                          ? 'RETRY SALE'
                          : 'SELL DUPLICATE +' +
                            format(v.value) + ' COINS'}
                    </button>
                  )}

                  {record && Number(record.quantity) === 1 &&
                    retryVehicle !== v.id && (
                    <div className="garage-protected">
                      COLLECTION COPY - PROTECTED
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          {visible.length === 0 && (
            <p>No vehicles match this filter.</p>
          )}
        </>
      )}

      <GarageLeaderboard
        username={demo ? '' : username}
        collectionSize={catalog.length}
        refreshKey={demo ? 0 : totalCars}
      />

      {demo && (
        <p className="garage-rank-footer">
          Leaderboard displays real local database rankings.
        </p>
      )}

    </main>
  )
}
