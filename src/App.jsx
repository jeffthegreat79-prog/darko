import { hasOverlayKey, overlayHeaders } from './overlayAuth.js'
import { useEffect, useRef, useState } from 'react'
import './App.css'
import {
  playSound,
  isSoundEnabled,
  setSoundEnabled,
} from './soundEffects'
const fishTable = [
  {
  name: 'Bluegill',
  rarity: 'Common',
  value: 12,
  chance: 25,
  minWeight: 0.2,
  maxWeight: 2.5,
  icon: '🐟',
},
  {
    name: 'Yellow Perch',
    rarity: 'Common',
    value: 16,
    chance: 25,
    minWeight: 0.2,
    maxWeight: 3.5,
    icon: '🐟',
},
  {
    name: 'German Brown Trout',
    rarity: 'Uncommon',
    value: 95,
    chance: 8,
    minWeight: 0.6,
    maxWeight: 4.0,
    icon: '🐠',
},
  {
    name: 'Rainbow Trout',
    rarity: 'Uncommon',
    value: 35,
    chance: 16,
    minWeight: 0.6,
    maxWeight: 4.0,
    icon: '🐠',
},
  {
    name: 'Smallmouth Bass',
    rarity: 'Uncommon',
    value: 35,
    chance: 16,
    minWeight: 0.6,
    maxWeight: 4.0,
    icon: '🐠',
},
{
  name: 'Rock Bass',
  rarity: 'Uncommon',
  value: 30,
  chance: 18,
  minWeight: 0.4,
  maxWeight: 3.0,
  icon: '🐟',
},
{
  name: 'Brook Trout',
  rarity: 'Uncommon',
  value: 40,
  chance: 14,
  minWeight: 0.5,
  maxWeight: 6.5,
  icon: '🐟',
},
{
  name: 'Walleye',
  rarity: 'Rare',
  value: 65,
  chance: 10,
  minWeight: 1.0,
  maxWeight: 15.0,
  icon: '🐟',
},
{
  name: 'Striped Bass',
  rarity: 'Rare',
  value: 85,
  chance: 8,
  minWeight: 2.0,
  maxWeight: 50.0,
  icon: '🐟',
},
{
  name: 'Northern Pike',
  rarity: 'Rare',
  value: 95,
  chance: 7,
  minWeight: 2.0,
  maxWeight: 35.0,
  icon: '🐟',
},
{
  name: 'Steelhead Trout',
  rarity: 'Rare',
  value: 110,
  chance: 6,
  minWeight: 3.0,
  maxWeight: 30.0,
  icon: '🐟',
},
{
  name: 'Coho Salmon',
  rarity: 'Rare',
  value: 125,
  chance: 5,
  minWeight: 3.0,
  maxWeight: 35.0,
  icon: '🐟',
},
{
  name: 'Blue Catfish',
  rarity: 'Epic',
  value: 160,
  chance: 4,
  minWeight: 5.0,
  maxWeight: 100.0,
  icon: '🐟',
},
{
  name: 'Tarpon',
  rarity: 'Epic',
  value: 200,
  chance: 3,
  minWeight: 10.0,
  maxWeight: 200.0,
  icon: '🐟',
},
{
  name: 'Alligator Gar',
  rarity: 'Legendary',
  value: 275,
  chance: 2,
  minWeight: 15.0,
  maxWeight: 250.0,
  icon: '🐟',
},
{
  name: 'Sturgeon',
  rarity: 'Legendary',
  value: 350,
  chance: 1.5,
  minWeight: 20.0,
  maxWeight: 500.0,
  icon: '🐟',
},
  {
    name: 'Largemouth Bass',
    rarity: 'Rare',
    value: 85,
    chance: 10,
    minWeight: 2.0,
    maxWeight: 10.0,
    icon: '🐟',
},
  {
    name: 'King Salmon',
    rarity: 'Epic',
    value: 175,
    chance: 6,
    minWeight: 3.0,
    maxWeight: 15.0,
    icon: '🐠',
  },
  {
    name: 'Golden Koi',
    rarity: 'Legendary',
    value: 500,
    chance: 2.5,
    minWeight: 0.6,
    maxWeight: 4.0,
    icon: '✨',
  },
  {
    name: 'Abyssal Leviathan',
    rarity: 'Mythical',
    value: 2500,
    chance: 0.5,
    minWeight: 0.2,
    maxWeight: 2.5,
    icon: '\u{1F41F}',
  },
  {
   name: 'Baby shark',
   rarity: 'Legendary',
   value: 40,
   chance: 6,
   minWeight: .5,
   maxWeight: 5.0,
   icon: '🦈',
},
 {
    name: 'Channel Catfish',
    rarity: 'Epic',
    value: 75,
    chance: 10,
    minWeight: 1.5,
    maxWeight: 10,
    icon: '\u{1F41F}',
  },
  {
    name: 'Tiger Musky',
    rarity: 'Rare',
    value: 100,
    chance: 5,
    minWeight: 5.0,
    maxWeight: 10.0,
    icon: '🦈',
    },
   {
    name: 'Crappie',
    rarity: 'Uncommon',
    value: 25,
    chance: 15,
    minWeight: .4,
    maxWeight: 1.5,
    icon: '🐠',
 },
   {
    name: 'Abyssal Leviathan',
    rarity: 'Mythical',
    value: 2500,
    chance: 0.5,
    minWeight: 0.2,
    maxWeight: 2.5,
    icon: '\u{1F41F}',
  },
  {
  name: 'Old broken fishing rod',
  type: 'junk',
  value: 8,
  chance: 4,
  minWeight: .7,
  maxWeight: .8,
  icon: '🎣',
},
{
  name: 'Old Subaru Wiring Harness',
  type: 'junk',
  value: 25,
  chance: 4,
  minWeight: 2.0,
  maxWeight: 7.5,
  icon: '🔌',
},
{
  name: 'Styrofoam cup',
  type: 'junk',
  value: 3,
  chance: 6,
  minWeight: 0.1,
  maxWeight: 0.2,
  icon: '🥤',
},
{
  name: 'Graded pristine PokÃ©mon Card',
  type: 'treasure',
  rarity: 'Legendary',
  value: 100,
  chance: 2,
  minWeight: 0.01,
  maxWeight: 0.05,
  icon: '🃏',
},
{
  name: 'Old Vape',
  type: 'junk',
  value: 3,
  chance: 6,
  minWeight: 0.1,
  maxWeight: 0.4,
  icon: '🪫',
},
{
  name: 'Rusty Taurus 9mm',
  type: 'treasure',
  rarity: 'Legendary',
  value: 500,
  chance: .5,
  minWeight: 2.0,
  maxWeight: 2.5,
  icon: '🔫'
}
];
const rods = [
  {
    name:
"Grandpa's Old Rod"
,
    cost: 0,
    bonus: 0,
    weightCap: 0.7,
  },
  {
    name: 'Fiberglass Rod',
    cost: 150,
    bonus: 3,
    weightCap: 0.85,
  },
  {
    name: 'Carbon Rod',
    cost: 500,
    bonus: 7,
    weightCap: 1,
  },
  {
    name: 'Legendary Rod',
    cost: 1500,
    bonus: 12,
    weightCap: 1.1,
  },
]
;
const baits = [
  {
    name: 'Worm',
    cost: 10,
    bonus: 0,
    rareBonus: 0,
    icon: '🪱',
  },
  {
    name: 'Minnow',
    cost: 40,
    bonus: 2,
    rareBonus: 3,
    icon: '🐟',
  },
  {
    name: 'Cricket',
    cost: 75,
    bonus: 4,
    rareBonus: 6,
    icon: '🦗',
  },
  {
    name: 'Golden Lure',
    cost: 200,
    bonus: 8,
    rareBonus: 12,
    icon: '✨',
  },
]
const defaultPlayer = {
  coins: 0,
  catches: 0,
  inventory: [],
  biggestCatch: null,
  ownedRods: [],
  ownedBaits: [],
  rod: null,
  bait: null,
  speciesRecords: {},
}

function App() {
  const [player, setPlayer] = useState(() => {
    const savedPlayer = localStorage.getItem('darko-player')

    if (!savedPlayer) {
      return defaultPlayer
    }

    try {
      return {
  ...defaultPlayer,
  ...JSON.parse(savedPlayer),
}
    } catch {
      return defaultPlayer
    }
  })
  const [kickConnected, setKickConnected] = useState(false)

const [kickUserId, setKickUserId] = useState(null);

const [soundOn, setSoundOn] = useState(() => isSoundEnabled())
useEffect(() => {
  async function checkKickViewer() {
    try {
      const response = await fetch('/api/kick/viewer-status', {
        cache: 'no-store',
      })

      if (!response.ok) {
  setKickConnected(false)
  setKickPlayerStats(null)
  return
}

      const data = await response.json()
      const username = data.viewer?.username

      if (!data.connected || !username) {
        setKickConnected(false)
        setKickPlayerStats(null)
        return
      }
setKickUserId(null)
      setKickConnected(true)
      setKickUserId(String(data.viewer.kickUserId))

      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(username)}`,
        { cache: 'no-store' }
      )

      if (playerResponse.ok) {
        const playerData = await playerResponse.json()
        setKickPlayerStats(playerData.player)
      } else {
        console.log(`Kick viewer ${username} has no fishing profile yet.`)

        setKickPlayerStats({
          username,
          coins: 0,
          catches: 0,
          biggest_weight: 0,
          biggest_species: null,
          items: [],
          loadout: {
            equipped_rod: null,
            equipped_bait: null,
          },
        })
      }
    } catch (error) {
      console.error('Failed to check Kick viewer:', error)
      setKickConnected(false)
      setKickPlayerStats(null)
    }
  }

  checkKickViewer()
}, [])
useEffect(() => {
  setSoundEnabled(soundOn)
}, [soundOn])
const audioContextRef = useRef(null)
function playTone({
  frequency = 440,
  endFrequency = frequency,
  duration = 0.15,
  type = 'sine',
  volume = 0.08,
  delay = 0,
}) {
  if (!soundOn) return

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext

  if (!AudioContextClass) return

  if (!audioContextRef.current) {
    audioContextRef.current = new AudioContextClass()
  }

  const audioContext = audioContextRef.current

  if (audioContext.state === 'suspended') {
    audioContext.resume()
  }

  const startTime = audioContext.currentTime + delay
  const endTime = startTime + duration

  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startTime)
  oscillator.frequency.exponentialRampToValueAtTime(
    endFrequency,
    endTime
  )

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(
    volume,
    startTime + 0.01
  )
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime)

  oscillator.connect(gain)
  gain.connect(audioContext.destination)

  oscillator.start(startTime)
  oscillator.stop(endTime)
}

function playGameSound(sound) {
  if (sound === 'cast') {
    playTone({
      frequency: 500,
      endFrequency: 130,
      duration: 0.22,
      type: 'triangle',
      volume: 0.06,
    })
  }

  if (sound === 'bite') {
    playTone({
      frequency: 750,
      endFrequency: 950,
      duration: 0.1,
      type: 'square',
      volume: 0.05,
    })

    playTone({
      frequency: 950,
      endFrequency: 1150,
      duration: 0.1,
      type: 'square',
      volume: 0.05,
      delay: 0.12,
    })
  }

  if (sound === 'catch') {
    playTone({
      frequency: 420,
      endFrequency: 650,
      duration: 0.18,
      type: 'triangle',
      volume: 0.07,
    })

    playTone({
      frequency: 650,
      endFrequency: 900,
      duration: 0.2,
      type: 'triangle',
      volume: 0.07,
      delay: 0.16,
    })
  }

  if (sound === 'trophy') {
    playTone({
      frequency: 520,
      endFrequency: 520,
      duration: 0.22,
      type: 'triangle',
      volume: 0.08,
    })

    playTone({
      frequency: 660,
      endFrequency: 660,
      duration: 0.22,
      type: 'triangle',
      volume: 0.08,
      delay: 0.14,
    })

    playTone({
      frequency: 880,
      endFrequency: 1100,
      duration: 0.4,
      type: 'triangle',
      volume: 0.09,
      delay: 0.28,
    })
  }
}
  const [catchResult, setCatchResult] = useState(null)
const [kickPlayerStats, setKickPlayerStats] = useState(null)
const [kickCatchHistory, setKickCatchHistory] = useState([])
const [isFishing, setIsFishing] = useState(false)

const [fishingPhase, setFishingPhase] = useState('idle')

const [shopOpen, setShopOpen] = useState(false)
const [leaderboardOpen, setLeaderboardOpen] = useState(false)
const [leaderboard, setLeaderboard] = useState([])
const [leaderboardLoading, setLeaderboardLoading] = useState(false)
const lastKickCommandId = useRef(null)
const castLineRef = useRef(null)
const websiteCastPendingRef = useRef(false)
const fishingAnimationBusyRef = useRef(false)
const kickPlayerStatsRef = useRef(null)
  useEffect(() => {
    localStorage.setItem('darko-player', JSON.stringify(player))
  }, [player])
  useEffect(() => {
  const username = kickPlayerStats?.username

  if (!username) {
    setKickCatchHistory([])
    return
  }

  async function loadKickCatchHistory() {
    try {
      const response = await fetch(
        `/api/fish/history?username=${encodeURIComponent(username)}`,
        { cache: 'no-store' }
      )

      if (!response.ok) {
        throw new Error(await response.text())
      }

      const data = await response.json()

      setKickCatchHistory(data.catches ?? [])

      console.log(
        `🎣 Loaded ${data.catches?.length ?? 0} persistent catches for ${username}`
      )
    } catch (error) {
      console.error('Failed to load Kick catch history:', error)
    }
  }

  loadKickCatchHistory()
}, [kickPlayerStats?.username, kickPlayerStats?.catches])
async function loadLeaderboard() {
  setLeaderboardLoading(true)

  try {
    const response = await fetch('/api/leaderboard', {
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(await response.text())
    }

    const data = await response.json()
    setLeaderboard(data.leaderboard ?? [])
  } catch (error) {
    console.error('Failed to load leaderboard:', error)
    setLeaderboard([])
  } finally {
    setLeaderboardLoading(false)
  }
}
async function disconnectKickViewer() {
  try {
    const response = await fetch('/api/kick/viewer-logout', {
      method: 'POST',
      cache: 'no-store',
    })

    if (!response.ok) {
      throw new Error(await response.text())
    }

    setKickConnected(false)
    setKickPlayerStats(null)
    setKickCatchHistory([])
  } catch (error) {
    console.error('Failed to disconnect Kick viewer:', error)
    alert('Failed to disconnect Kick')
  }
}
async function buyRod(rod) {
  if (kickPlayerStats?.username) {
    try {
      const response = await fetch('/api/shop/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: kickPlayerStats.username,
          itemType: 'rod',
          itemName: rod.name,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error ?? 'Failed to buy rod')
        return
      }

      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(kickPlayerStats.username)}`,
        { cache: 'no-store' }
      )

      const playerData = await playerResponse.json()

      if (playerResponse.ok) {
        setKickPlayerStats(playerData.player)
      }

      return
    } catch (error) {
      console.error('Failed to buy rod:', error)
      alert('Failed to buy rod')
      return
    }
  }

  // Local/manual player fallback
  if (player.coins < rod.cost) return

  if ((player.ownedRods ?? []).includes(rod.name)) return

  setPlayer((current) => ({
    ...current,
    coins: current.coins - rod.cost,
    ownedRods: [...(current.ownedRods ?? []), rod.name],
  }))
}
async function equipRod(rod) {
  if (kickPlayerStats?.username) {
    try {
      const response = await fetch('/api/shop/equip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: kickPlayerStats.username,
          itemType: 'rod',
          itemName: rod.name,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error ?? 'Failed to equip rod')
        return
      }

      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(kickPlayerStats.username)}`,
        { cache: 'no-store' }
      )

      const playerData = await playerResponse.json()

      if (playerResponse.ok) {
        setKickPlayerStats(playerData.player)
      }

      return
    } catch (error) {
      console.error('Failed to equip rod:', error)
      alert('Failed to equip rod')
      return
    }
  }

  // Local/manual player fallback
  if (!(player.ownedRods ?? []).includes(rod.name)) return

  setPlayer((current) => ({
    ...current,
    rod: rod.name,
  }))
}
async function buyBait(bait) {
  if (kickPlayerStats?.username) {
    try {
      const response = await fetch('/api/shop/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: kickPlayerStats.username,
          itemType: 'bait',
          itemName: bait.name,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error ?? 'Failed to buy bait')
        return
      }

      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(kickPlayerStats.username)}`,
        { cache: 'no-store' }
      )

      const playerData = await playerResponse.json()

      if (playerResponse.ok) {
        setKickPlayerStats(playerData.player)
      }

      return
    } catch (error) {
      console.error('Failed to buy bait:', error)
      alert('Failed to buy bait')
      return
    }
  }

  // Local/manual player fallback
  if (player.coins < bait.cost) {
    alert('You do not have enough coins!')
    return
  }

  setPlayer((current) => {
    const alreadyOwned = (current.ownedBaits ?? []).includes(bait.name)
    const currentQuantity = current.baitCounts?.[bait.name] ?? 0

    return {
      ...current,
      coins: current.coins - bait.cost,

      ownedBaits: alreadyOwned
        ? current.ownedBaits
        : [...(current.ownedBaits ?? []), bait.name],

      baitCounts: {
        ...(current.baitCounts ?? {}),
        [bait.name]: currentQuantity + 5,
      },
    }
  })
}

async function equipBait(bait) {
  if (kickPlayerStats?.username) {
    try {
      const response = await fetch('/api/shop/equip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: kickPlayerStats.username,
          itemType: 'bait',
          itemName: bait.name,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error ?? 'Failed to equip bait')
        return
      }

      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(kickPlayerStats.username)}`,
        { cache: 'no-store' }
      )

      const playerData = await playerResponse.json()

      if (playerResponse.ok) {
        setKickPlayerStats(playerData.player)
      }

      return
    } catch (error) {
      console.error('Failed to equip bait:', error)
      alert('Failed to equip bait')
      return
    }
  }

  // Local/manual player fallback
  const quantity = player.baitCounts?.[bait.name] ?? 0

  if (quantity <= 0) return

  setPlayer((current) => ({
    ...current,
    bait: bait.name,
  }))
}
function getRandomFish(rareBonus = 0) {
  const rarityBoostLevel = {
    Common: 0,
    Uncommon: 1,
    Rare: 2,
    Epic: 3,
    Legendary: 4,
    Mythical: 5,
  }

  const weightedFish = fishTable.map((fish) => {
    const boostLevel = rarityBoostLevel[fish.rarity] ?? 0

    const multiplier =
      1 + (rareBonus * boostLevel) / 100

    return {
      fish,
      adjustedChance: fish.chance * multiplier,
    }
  })

  const totalChance = weightedFish.reduce(
    (total, entry) => total + entry.adjustedChance,
    0
  )

  let roll = Math.random() * totalChance

  for (const entry of weightedFish) {
    roll -= entry.adjustedChance

    if (roll <= 0) {
      return entry.fish
    }
  }

  return fishTable[0]
}

async function handleWebsiteCast() {
 if (
  isFishing ||
  fishingAnimationBusyRef.current ||
  websiteCastPendingRef.current
) return

  // Keep local fishing available to guests.
  if (!kickPlayerStats?.username) {
    castLine()
    return
  }

  websiteCastPendingRef.current = true

  try {
    const response = await fetch('/api/fish/website-cast', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()

    if (!response.ok || !data.success || !data.catch) {
      throw new Error(data.error || 'Website cast failed')
    }

    // The backend already saved this catch and its coins.
    // Play the existing animation without saving it again.
    castLine(data.username, null, {
      ...data.catch,
      savedInD1: true,
    })

    // Refresh the connected player's real D1 balance.
    try {
      const playerResponse = await fetch(
        `/api/player?username=${encodeURIComponent(data.username)}`,
        { cache: 'no-store' }
      )

      if (playerResponse.ok) {
        const playerData = await playerResponse.json()

        if (playerData.player) {
          setKickPlayerStats(playerData.player)
        }
      }
    } catch (refreshError) {
      console.error('Balance refresh failed:', refreshError)
    }

  } catch (error) {
    console.error('Website cast failed:', error)
    alert(error.message || 'Unable to fish right now.')
  } finally {
    websiteCastPendingRef.current = false
  }
}

function castLine(
  kickUsername = null,
  kickCommandId = null,
  serverCatch = null
) {
  if (fishingAnimationBusyRef.current) return false
      const equippedBaitName = player.bait

  const baitQuantity = equippedBaitName
    ? player.baitCounts?.[equippedBaitName] ?? 0
    : 0

  if (!serverCatch && equippedBaitName && baitQuantity <= 0) {
    alert('You are out of that bait!')

    setPlayer((current) => ({
      ...current,
      bait: null,
    }))

    return
  }

 if (!serverCatch && equippedBaitName) {
    setPlayer((current) => {
      const currentQuantity =
        current.baitCounts?.[equippedBaitName] ?? 0

      const nextQuantity = Math.max(0, currentQuantity - 1)

      return {
        ...current,

        baitCounts: {
          ...(current.baitCounts ?? {}),
          [equippedBaitName]: nextQuantity,
        },

        bait: nextQuantity === 0
          ? null
          : current.bait,
      }
    })
  }

    fishingAnimationBusyRef.current = true

playSound('cast')

setIsFishing(true)
setCatchResult(null)
setFishingPhase('casting')

    setTimeout(() => {
      setFishingPhase('waiting')
    }, 600)

    setTimeout(() => {
  setFishingPhase('bite')
  playSound('bite')
}, 1800)

    setTimeout(() => {
      const equippedBait = baits.find(
  (bait) => bait.name === equippedBaitName
)

const rareBonus = equippedBait?.rareBonus ?? 0

const caughtFish =
  serverCatch?.name
    ? fishTable.find((fish) => fish.name === serverCatch.name) ??
      {
        name: serverCatch.name,
        rarity: serverCatch.rarity,
        icon: serverCatch.icon,
        type: serverCatch.type || 'fish',
        value: serverCatch.coins,
        minWeight: serverCatch.weight,
        maxWeight: serverCatch.weight,
      }
    : getRandomFish(rareBonus)

playSound('catch')

let weight
let isTrophy
let reward

if (serverCatch?.name) {
  // Kick cast: use the exact result already rolled by the server
  weight = Number(serverCatch.weight)
  isTrophy = Boolean(serverCatch.isTrophy)
  reward = Math.max(1, Number(serverCatch.coins) || 1)
} else {
  // Manual site cast: keep the existing browser calculation
  const equippedRod = rods.find((rod) => rod.name === player.rod)

  const weightCap = equippedRod?.weightCap ?? 0.7

  let rodMaxWeight = caughtFish.maxWeight * weightCap

  if (
    equippedRod?.name === 'Legendary Rod' &&
    Math.random() < 0.15
  ) {
    rodMaxWeight = caughtFish.maxWeight * 1.2
  }

  weight = Number(
    (
      caughtFish.minWeight +
      Math.random() * (rodMaxWeight - caughtFish.minWeight)
    ).toFixed(1)
  )

  const isActualFish = !caughtFish.type || caughtFish.type === 'fish'
const trophyThreshold = caughtFish.maxWeight * 0.95
isTrophy = isActualFish && weight >= trophyThreshold

  const weightRange =
    caughtFish.maxWeight - caughtFish.minWeight

  const weightProgress =
    weightRange > 0
      ? (weight - caughtFish.minWeight) / weightRange
      : 0

  const rewardMultiplier =
    0.5 + weightProgress * 1.5

  reward = Math.max(
    1,
    Math.round(caughtFish.value * rewardMultiplier)
  )
}

const completedCatch = {
  ...caughtFish,
  weight,
  value: reward,
  isTrophy,
  caughtAt: new Date().toISOString(),
  username: typeof kickUsername === 'string' ? kickUsername : null,
  kickCommandId,
}

      setCatchResult(completedCatch)
      setFishingPhase('caught')

if (completedCatch.username && !serverCatch?.savedInD1 && hasOverlayKey()) {

  fetch('/api/fish/catch', {
    method: 'POST',
    headers: overlayHeaders(),
    body: JSON.stringify({
      username: completedCatch.username,
      species: completedCatch.name,
      type: completedCatch.type || 'fish',
      weight: completedCatch.weight,
      coins: completedCatch.value,
      commandId: completedCatch.kickCommandId,
    }),
  })
   .then(async (response) => {
  if (!response.ok) {
    throw new Error(await response.text())
  }

 const loggedInUsername = kickPlayerStats?.username

if (
  loggedInUsername &&
  completedCatch.username &&
  loggedInUsername.toLowerCase() === completedCatch.username.toLowerCase()
) {
  const playerResponse = await fetch(
    `/api/player?username=${encodeURIComponent(loggedInUsername)}`,
    { cache: 'no-store' }
  )

  if (!playerResponse.ok) {
    throw new Error(await playerResponse.text())
  }

  const playerData = await playerResponse.json()
  setKickPlayerStats(playerData.player)
}
})
.catch((error) => {
  console.error('Failed to save or refresh Kick catch:', error)
})
}
if (!completedCatch.username) {
      setPlayer((currentPlayer) => {
  const isBiggestCatch =
    !currentPlayer.biggestCatch ||
    completedCatch.weight > currentPlayer.biggestCatch.weight

  const currentSpeciesRecord =
    currentPlayer.speciesRecords?.[completedCatch.name]

  const isNewSpeciesRecord =
    !currentSpeciesRecord ||
    completedCatch.weight > currentSpeciesRecord.weight

  const updatedSpeciesRecords = {
    ...(currentPlayer.speciesRecords || {}),
  }

  if (isNewSpeciesRecord) {
    updatedSpeciesRecords[completedCatch.name] = completedCatch
  }

  return {
    ...currentPlayer,
    coins: currentPlayer.coins + completedCatch.value,
    catches: currentPlayer.catches + 1,
    inventory: [completedCatch, ...currentPlayer.inventory].slice(0, 25),
    biggestCatch: isBiggestCatch
      ? completedCatch
      : currentPlayer.biggestCatch,
    speciesRecords: updatedSpeciesRecords,
  }
})
}

      fishingAnimationBusyRef.current = false
setIsFishing(false)
}, 2600)

return true
}
useEffect(() => {
  castLineRef.current = castLine
})
useEffect(() => {
  castLineRef.current = castLine
  kickPlayerStatsRef.current = kickPlayerStats
})

useEffect(() => {
  let initialized = false
  let cancelled = false
  let polling = false

  const seenIds = new Set()
  const catchQueue = []

  async function refreshPlayer(username) {
    const currentUsername = kickPlayerStatsRef.current?.username

    if (
      !currentUsername ||
      currentUsername.toLowerCase() !== username.toLowerCase()
    ) return

    try {
      const response = await fetch(
        `/api/player?username=${encodeURIComponent(username)}`,
        { cache: 'no-store' }
      )

      if (!response.ok || cancelled) return

      const data = await response.json()

      if (data.player && !cancelled) {
        setKickPlayerStats(current =>
          current?.username?.toLowerCase() === username.toLowerCase()
            ? data.player
            : current
        )
      }
    } catch (error) {
      console.error('Player refresh failed:', error)
    }
  }

  function playNextCatch() {
    if (
      cancelled ||
      fishingAnimationBusyRef.current ||
      websiteCastPendingRef.current ||
      catchQueue.length === 0
    ) return

    const nextCatch = catchQueue[0]

    const started = castLineRef.current?.(
      nextCatch.username,
      nextCatch.id,
      {
        ...nextCatch,
        coins: Number(nextCatch.value),
        savedInD1: true,
      }
    )

    if (started) {
      catchQueue.shift()

      console.log('Playing Kick catch:', nextCatch.name)

      refreshPlayer(nextCatch.username)
    }
  }

  async function checkKickEvents() {
    if (cancelled || polling) return

    polling = true

    try {
      const response = await fetch('/api/fish/events', {
        cache: 'no-store',
      })

      if (!response.ok || cancelled) return

      const data = await response.json()

      if (cancelled) return

      const catches = (data.catches ?? [])
        .filter(item => item.id && item.name && item.username)
        .sort((a, b) => Number(a.id) - Number(b.id))

      if (!initialized) {
        for (const item of catches) {
          seenIds.add(String(item.id))
        }

        initialized = true
        return
      }

      for (const item of catches) {
        const id = String(item.id)

        if (seenIds.has(id)) continue

        seenIds.add(id)
        catchQueue.push(item)

        console.log('Queued Kick catch:', item.name)
      }
    } catch (error) {
      console.error('Kick fishing events failed:', error)
    } finally {
      polling = false
      playNextCatch()
    }
  }

  checkKickEvents()

  const interval = setInterval(checkKickEvents, 1500)

  return () => {
    cancelled = true
    clearInterval(interval)
  }
}, [])
  function resetProgress() {
    const confirmed = window.confirm(
      'Reset all coins, catches, and inventory?',
    )

    if (!confirmed) return

    setPlayer(defaultPlayer)
    setCatchResult(null)
    setFishingPhase('idle')
    setIsFishing(false)
    localStorage.removeItem('darko-player')
  }

  return (
    <main className="site-shell">
      <div className="ocean-glow ocean-glow-one" />
      <div className="ocean-glow ocean-glow-two" />

      <nav className="navbar">
        <a className="brand" href="/">
          DARKO<span>.WTF</span>
        </a>
</nav>
        <div className="nav-links">
          <a href="#game">Game</a>
          <a href="#inventory">Inventory</a>
          <a href="#features">Features</a>
        </div>

        <div className="nav-actions">
  <button
  className="sound-button"
  type="button"
  onClick={() => setSoundOn((current) => !current)}
  aria-pressed={soundOn}
>
  {soundOn ? '🔊 Sound On' : '🔇 Sound Off'}
</button>

<button
  className={`kick-button ${kickConnected ? 'connected' : ''}`}
  type="button"
  onClick={() => {
    if (kickConnected) {
      disconnectKickViewer()
    } else {
      window.location.href = '/api/kick/viewer-login'
    }
  }}
>
  {kickConnected
    ? `✓ ${kickPlayerStats?.username || 'Kick'} Connected`
    : 'Connect Kick'}
</button>
{kickConnected && kickUserId === '1575632' && (
  <button
    type="button"
    className="kick-button"
    onClick={() => {
      window.location.href = '/hoodie-admin'
    }}
  >
    🧥 Hoodie Giveaway
  </button>
)}
<button
  className="dinko-nav-button"
  type="button"
  onClick={() => {
    window.location.href = '/plinko'
  }}
>
  🎰 Play PLINKO
</button>
<button
  className="dinko-nav-button"
  type="button"
  onClick={() => {
    window.location.href = '/garage'
  }}
>
  My Garage
</button>

</div>

      <section className="hero" id="game">
        <div className="hero-copy">
          <p className="eyebrow">Interactive stream fishing</p>

         
<h1>
  Rippin Lips
  and
  <span> Coffee Sips!</span>
</h1>


          <p className="hero-description">
            Collect rare fish, earn coins, break records, and build your
            fishing legacy with the Darko community.
          </p>

          <div className="player-summary">
            <article>
              <span>Coins</span>
              <strong>🪙 {(kickPlayerStats?.coins ?? player.coins).toLocaleString()}</strong>
            </article>

            <article>
              <span>Total catches</span>
              <strong>{kickPlayerStats?.catches ?? player.catches}</strong>
            </article>

            <article>
              <span>Biggest catch</span>
              <strong>
  {kickPlayerStats?.biggest_weight
    ? `${kickPlayerStats.biggest_species} — ${kickPlayerStats.biggest_weight} lb`
    : player.biggestCatch
      ? `${player.biggestCatch.weight} lb`
      : 'None yet'}
</strong>
            </article>
          </div>
{kickPlayerStats && (
  <div className="kick-player-badge">
    🎣 Fishing as <strong>{kickPlayerStats.username}</strong>
  </div>
)}
          <div className="hero-actions">
            <button
              className="primary-button"
              type="button"
              onClick={handleWebsiteCast}
              disabled={isFishing}
            >
              {isFishing ? 'Waiting for a bite...' : '🎣 Cast a Line'}
            </button>

            <a className="secondary-button" href="#inventory">
              View inventory
            </a>
          </div>

          <div className="catch-display" aria-live="polite">
            {fishingPhase === 'casting' && (
              <p className="fishing-message">Casting your line...</p>
            )}

            {fishingPhase === 'waiting' && (
              <p className="fishing-message">
                The bobber is drifting. Wait for it...
              </p>
            )}

            {fishingPhase === 'bite' && (
              <p className="fishing-message bite-message">
                â— Something took the bait!
              </p>
            )}

            {catchResult && (
              <div
                className={`catch-card catch-reveal ${
  catchResult.type === 'junk'
    ? 'junk'
    : catchResult.type === 'treasure'
      ? 'treasure'
      : catchResult.rarity?.toLowerCase() || 'common'
}-catch`}
              >
                <span className="catch-icon">{catchResult.icon}</span>

               <div>

  <p>
  {catchResult.type === 'junk'
    ? 'You fished up a'
    : catchResult.type === 'treasure'
      ? 'You found a'
      : 'You caught a'}
</p>

 {catchResult.isTrophy && (
  <div
    className="trophy-banner new-record-banner"
    key={`${catchResult.name}-${catchResult.weight}`}
  >
    <span className="trophy-star">â˜…</span>

    <div className="trophy-message">
      <span className="trophy-title">NEW RECORD!</span>

      <span className="trophy-details">
        {catchResult.name} • {catchResult.weight} lb
      </span>
    </div>

    <span className="trophy-star">â˜…</span>
  </div>
)}
{catchResult.username && (
  <p className="kick-catcher">
    {catchResult.type === 'junk' ? '🗑️' : catchResult.type === 'treasure' ? '✨' : '🎣'}{' '}
{catchResult.username}{' '}
{catchResult.type === 'junk'
  ? 'fished up:'
  : catchResult.type === 'treasure'
    ? 'found:'
    : 'caught:'}
  </p>
)}
  <h2>{catchResult.name}</h2>

 <span
  className={`rarity ${
    catchResult.type === 'junk'
      ? 'junk'
      : catchResult.type === 'treasure'
        ? 'treasure'
        : catchResult.rarity?.toLowerCase() || 'common'
  }`}
>
  {catchResult.type === 'junk'
    ? 'JUNK'
    : catchResult.type === 'treasure'
      ? 'TREASURE'
      : catchResult.rarity}
</span>

  <strong>{catchResult.weight} lb</strong>
  <strong>+{catchResult.value} coins</strong>

</div>
              </div>
            )}
          </div>
        </div>

        <div
          className={`hero-art fishing-${fishingPhase}`}
          aria-hidden="true"
        >
          <div className="moon" />
          <div className="fishing-line" />

          <div className="bobber">
            <span />
          </div>

          <div className="splash-ring splash-ring-one" />
          <div className="splash-ring splash-ring-two" />
          <div className="bite-alert">!</div>

          <div className="water water-back" />
          <div className="water water-front" />
         <div className="fish-shadow fish-one"></div>
<div className="fish-shadow fish-two"></div>
        </div>
      </section>

      <section className="inventory-section" id="inventory">
        <div className="inventory-heading">
          <div>
            <p className="eyebrow">Your collection</p>
            <h2>Recent catches</h2>
          </div>

          {player.catches > 0 && (
            <button
              className="reset-button"
              type="button"
              onClick={resetProgress}
            >
              Reset progress
            </button>
          )}
        </div>

        {(kickPlayerStats?.username ? kickCatchHistory : player.inventory).length === 0 ? (
          <div className="empty-inventory">
            <span>🎣</span>
            <h3>Your inventory is empty</h3>
            <p>Cast your first line to begin your collection.</p>
          </div>
        ) : (
          <div className="inventory-grid">
            {(kickPlayerStats?.username ? kickCatchHistory : player.inventory).map((fish, index) => (
              <article
                className="inventory-card"
                key={`${fish.caughtAt}-${index}`}
              >
                <span className="inventory-icon">{fish.icon}</span>

                <div>
                <span
  className={`rarity ${
    fish.type === 'junk'
      ? 'junk'
      : fish.type === 'treasure'
        ? 'treasure'
        : fish.rarity?.toLowerCase() || 'common'
  }`}
>
  {fish.type === 'junk'
    ? 'JUNK'
    : fish.type === 'treasure'
      ? 'TREASURE'
      : fish.rarity || 'Common'}
</span>

                  <h3>{fish.name}</h3>
                  <p>{fish.weight} lb</p>
                  <strong>{fish.value} coins</strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
<section className="records-section">
  <div className="section-heading">
    <p className="eyebrow">Personal bests</p>
    <h2>🏆 Species Records</h2>
    <p>Your heaviest catch for every species.</p>
  </div>

  <div className="records-grid">
   {fishTable
  .filter((fish) => !fish.type || fish.type === 'fish')
  .map((fish) => {
      const record = player.speciesRecords?.[fish.name]

      return (
        <div
  className={`record-card ${record ? 'has-record' : 'not-caught'}`}
  key={fish.name}
>
          <div className="record-fish">
            <span className="record-icon">{fish.icon}</span>

            <div>
              <h3>{fish.name}</h3>
              <p
  className={`record-rarity rarity-${
    fish.type === 'junk'
      ? 'junk'
      : fish.type === 'treasure'
        ? 'treasure'
        : fish.rarity?.toLowerCase() || 'common'
  }`}
>
  {fish.rarity}
</p>
            </div>
          </div>

          <div className="record-result">
  {record && <span className="record-label">Personal Best</span>}

  <strong className="record-weight">
    {record ? `${record.weight} lb` : 'Not caught'}
  </strong>
</div>
        </div>
      )
    })}
  </div>
</section>
      <section className="features" id="features">
        <div className="section-heading">
          <p className="eyebrow">Coming next</p>
          <h2>The Darko fishing world is growing.</h2>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <span>🎣</span>
            <h3>Rods and bait</h3>
            <p>Upgrade your equipment to improve rarity and catch weight.</p>
          </article>

          <article
  className="feature-card"
  onClick={() => setShopOpen(true)}
  style={{ cursor: "pointer" }}
>
            <span>🛒</span>
            <h3>Fishing shop</h3>
            <p>Spend your coins on gear, storage, boats, and new locations.</p>
          </article>

          <article
  className="feature-card"
  onClick={() => {
  setLeaderboardOpen(true)
  loadLeaderboard()
}}
  style={{ cursor: "pointer" }}
>
            <span>🏆</span>
            <h3>Leaderboards</h3>
            <p>Compete for the biggest fish and the largest fortune.</p>
          </article>

          <article className="feature-card">
            <span>💬</span>
            <h3>Kick integration</h3>
            <p>Cast directly from chat while watching the live stream.</p>
          </article>
        </div>

{leaderboardOpen && (
  <div
    className="feature-card"
    style={{
      marginTop: '2rem',
      padding: '1.5rem',
    }}
  >
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '1rem',
      }}
    >
      <div>
        <h3 style={{ margin: 0 }}>🏆 Fishing Leaderboard</h3>
        <p style={{ margin: '0.35rem 0 0' }}>
          Top anglers across Darko.wtf
        </p>
      </div>

      <button
  type="button"
  onClick={() => setLeaderboardOpen(false)}
  style={{
    background: 'transparent',
    color: 'inherit',
    border: '1px solid rgba(255,255,255,0.25)',
    borderRadius: '10px',
    padding: '0.55rem 0.9rem',
    cursor: 'pointer',
    fontWeight: 600,
  }}
>
  ✕ Close
</button>
    </div>

    {leaderboardLoading ? (
      <p>Loading leaderboard...</p>
    ) : leaderboard.length === 0 ? (
      <p>No fishing leaderboard entries yet!</p>
    ) : (
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {leaderboard.map((player, index) => (
          <div
            key={player.username}
            style={{
              padding: '0.85rem 1rem',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '12px',
            }}
          >
            <strong>
              {index === 0
                ? '🥇'
                : index === 1
                  ? '🥈'
                  : index === 2
                    ? '🥉'
                    : `#${index + 1}`}
              {' '}
              {player.username}
            </strong>

            <div style={{ marginTop: '0.35rem' }}>
              🎣 {player.catches} catches
              {' • '}
              🪙 {player.coins} coins
            </div>

            {player.biggest_species && (
              <div style={{ marginTop: '0.25rem' }}>
                Biggest: {Number(player.biggest_weight || 0).toFixed(1)} lb{' '}
                {player.biggest_species}
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
)}


                {shopOpen && (
         <div className="feature-card fishing-shop" style={{ marginTop: '2rem' }}>
            <h3>🎣 Fishing Shop</h3>

            <h4>Fishing Rods</h4>

            {rods.map((rod) => {
  const kickRodItem = kickPlayerStats?.items?.find(
    (item) => item.item_type === 'rod' && item.item_name === rod.name
  )

  const isOwned = kickPlayerStats?.username
    ? Boolean(kickRodItem)
    : (player.ownedRods ?? []).includes(rod.name)

  const isEquipped = kickPlayerStats?.username
    ? kickPlayerStats.loadout?.equipped_rod === rod.name
    : player.rod === rod.name

 return (
  <div key={rod.name} className="shop-item rod-shop-item">
    <div className="shop-item-main">
      <div className="shop-item-info">
        <div className="shop-item-title">
          <span>🎣</span>
          <strong>{rod.name}</strong>
        </div>

        <div className="shop-item-price">
          {rod.cost === 0 ? 'Free' : `${rod.cost} coins`}
        </div>
      </div>

      <div className="shop-item-actions">
        {isEquipped ? (
          <span className="equipped-badge">
            ✓ Equipped
          </span>
        ) : isOwned ? (
          <button onClick={() => equipRod(rod)}>
            Equip
          </button>
        ) : (
          <button onClick={() => buyRod(rod)}>
            {rod.cost === 0 ? 'Claim' : 'Buy'}
          </button>
        )}
      </div>
    </div>
  </div>
)
})}
            <h4 style={{ marginTop: '2rem' }}>🪱 Bait Shop</h4>

            {baits.map((bait) => {
 const kickBaitItem = kickPlayerStats?.items?.find(
  (item) => item.item_type === 'bait' && item.item_name === bait.name
)

const quantity = kickPlayerStats?.username
  ? kickBaitItem?.quantity ?? 0
  : player.baitCounts?.[bait.name] ?? 0

const isEquipped = kickPlayerStats?.username
  ? kickPlayerStats.loadout?.equipped_bait === bait.name
  : player.bait === bait.name
  return (

    <div key={bait.name} className="shop-item bait-shop-item">
     <div className="shop-item-main">
  <div className="shop-item-info">
    <div className="shop-item-title">
      <span>{bait.icon}</span>
      <strong>{bait.name}</strong>
    </div>

    <div className="shop-item-price">
      {bait.cost} coins
      <span> • 5 pieces</span>
    </div>
  </div>

  <div className="shop-item-actions">
    <span className="quantity-pill">
      Qty {quantity}
    </span>

    {isEquipped ? (
      <span className="equipped-badge">
        ✓ Equipped
      </span>
    ) : quantity > 0 ? (
      <button onClick={() => equipBait(bait)}>
        Equip
      </button>
    ) : null}

    <button onClick={() => buyBait(bait)}>
      Buy 5
       </button>
  </div>
</div>
</div>
  )
})}
                    </div>
        )}
      </section>

      <footer>
        <a className="brand" href="/">
          DARKO<span>.WTF</span>
        </a>

        <p>Built for the Darko community.</p>
      </footer>
    </main>
  )
}

export default App

