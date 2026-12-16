export const rarityTable = [
  { rarity: 'Common', chance: 45 },
  { rarity: 'Uncommon', chance: 25 },
  { rarity: 'Rare', chance: 17 },
  { rarity: 'Epic', chance: 9 },
  { rarity: 'Legendary', chance: 3.5 },
  { rarity: 'Mythical', chance: 0.5 },
]

export const vehicleTable = [
  // COMMON
  { id: 'civic-si', name: 'Honda Civic Si', rarity: 'Common', value: 300 },
  { id: 'golf-gti', name: 'Volkswagen Golf GTI', rarity: 'Common', value: 100 },
  { id: 'brz', name: 'Subaru BRZ', rarity: 'Common', value: 150 },

  // UNCOMMON
  { id: 'wrx-sti', name: 'Subaru WRX STI', rarity: 'Uncommon', value: 400 },
  { id: 'mustang-gt', name: 'Ford Mustang GT', rarity: 'Uncommon', value: 300 },
  { id: '350z', name: 'Nissan 350Z', rarity: 'Uncommon', value: 250 },

  // RARE
  { id: 'skyline-r34', name: 'Nissan Skyline R34 GT-R', rarity: 'Rare', value: 1000 },
  { id: 'supra-mk4', name: 'Toyota Supra MK4', rarity: 'Rare', value: 850 },
  { id: 'gtr-r35', name: 'Nissan GT-R R35', rarity: 'Rare', value: 950 },

  // EPIC
  { id: 'gt3-rs', name: 'Porsche 911 GT3 RS', rarity: 'Epic', value: 3000 },
  { id: 'audi-r8', name: 'Audi R8', rarity: 'Epic', value: 2000 },
  { id: 'corvette-zr1', name: 'Chevrolet Corvette ZR1', rarity: 'Epic', value: 2500 },

  // LEGENDARY
  { id: 'aventador-svj', name: 'Lamborghini Aventador SVJ', rarity: 'Legendary', value: 12500 },
  { id: 'ferrari-f40', name: 'Ferrari F40', rarity: 'Legendary', value: 15000 },
  { id: 'mclaren-p1', name: 'McLaren P1', rarity: 'Legendary', value: 10000 },

  // MYTHICAL
  { id: 'tourbillon', name: 'Bugatti Tourbillon', rarity: 'Mythical', value: 30000 },
  { id: 'jesko', name: 'Koenigsegg Jesko', rarity: 'Mythical', value: 27500 },
  { id: 'utopia', name: 'Pagani Utopia', rarity: 'Mythical', value: 25000 },
]

export function scanVehicle() {
  let roll = Math.random() * 100
  let selectedRarity = 'Common'

  for (const tier of rarityTable) {
    if (roll < tier.chance) {
      selectedRarity = tier.rarity
      break
    }

    roll -= tier.chance
  }

  const availableVehicles = vehicleTable.filter(
    vehicle => vehicle.rarity === selectedRarity
  )

  const index = Math.floor(
    Math.random() * availableVehicles.length
  )

  return { ...availableVehicles[index] }
}