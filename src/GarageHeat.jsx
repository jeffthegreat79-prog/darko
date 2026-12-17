import { useEffect, useState } from 'react'
import './GarageHeat.css'

const clamp = (value, max) => Math.min(max, Math.max(0, value))
const labels = ['All clear', 'Low profile', 'Police alert', 'Elevated police activity', 'High alert', 'Maximum wanted level']

export default function GarageHeat({ snapshot, stale = false, demo = false }) {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    setNow(Date.now())
    if (demo) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [snapshot, demo])

  if (!snapshot || snapshot.heat == null || !Number.isFinite(Number(snapshot.heat))) {
    return <section className="wank-heat"><h2>WANTED LEVEL</h2><p>Heat data unavailable.</p></section>
  }

  const heat = clamp(Number(snapshot.heat), 100)
  const wanted = snapshot.wantedLevel != null && Number.isFinite(Number(snapshot.wantedLevel))
    ? Math.round(clamp(Number(snapshot.wantedLevel), 5))
    : Math.ceil(heat / 20)
  const enabled = snapshot.encountersEnabled !== false && snapshot.encountersEnabled !== 0
  const elapsed = demo ? 0 : Math.max(0, Math.floor((now - snapshot.receivedAt) / 1000))
  const clearSeconds = snapshot.secondsUntilClear != null && Number.isFinite(Number(snapshot.secondsUntilClear))
    ? Math.max(0, Math.ceil(Number(snapshot.secondsUntilClear)) - elapsed)
    : null
  const clearText = clearSeconds === null ? null : `${Math.floor(clearSeconds / 60)}m ${String(clearSeconds % 60).padStart(2, '0')}s`

  return (
    <section className="wank-heat" data-level={wanted} aria-label="Street heat and wanted level">
      <div className="wank-heat-heading">
        <h2>WANTED LEVEL</h2>
        <span>{demo ? 'DEMO' : stale ? 'UPDATE UNAVAILABLE' : !enabled ? 'ENCOUNTERS OFF' : 'STREET SCANNER'}</span>
      </div>
      <div className="wank-heat-stars" role="img" aria-label={`${wanted} out of 5 wanted stars`}>
        {[1, 2, 3, 4, 5].map(n => <span key={n} aria-hidden="true" className={n <= wanted ? 'lit' : ''}>★</span>)}
      </div>
      <div className="wank-heat-label"><span>STREET HEAT</span><strong>{Math.round(heat)} / 100</strong></div>
      <div className="wank-heat-track" role="progressbar" aria-label="Street heat" aria-valuemin={0} aria-valuemax={100} aria-valuenow={heat}>
        <div style={{ width: `${heat}%` }} />
      </div>
      <div className="wank-heat-status"><strong>{labels[wanted]}</strong>
        {heat > 0 && clearText !== null && !stale && <span>Est. clear in {clearText}</span>}
      </div>
      <p>{!enabled ? 'Police and gang encounters are disabled.' : 'Scanning raises your heat. Stay off the streets to cool down.'}</p>
      {stale && <p>Showing last known heat. Reconnecting automatically.</p>}
    </section>
  )
}
