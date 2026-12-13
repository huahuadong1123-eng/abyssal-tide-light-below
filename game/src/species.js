// The six fish of the bay. Depth decides what can bite: cast shallow for
// sprats, feed the light and cast deep for the crownfish. Value is shells.
const SPECIES = [
  {
    id: 'ember-sprat', shape: 'slender', name: 'Ember Sprat', rarity: 'common',
    minDepth: 10, maxDepth: 90, minShells: 10, maxShells: 26,
    minKg: 0.2, maxKg: 0.8, size: 26, speed: 46, strength: 0.55,
    body: '#f59a4e', belly: '#ffd9a8', fin: '#d96f2e', mark: 'stripe',
    flavour: 'It carries a coal of dawn in its flank.',
  },
  {
    id: 'tideglass-mackerel', shape: 'sleek', name: 'Tideglass Mackerel', rarity: 'common',
    minDepth: 60, maxDepth: 180, minShells: 24, maxShells: 46,
    minKg: 0.6, maxKg: 1.8, size: 38, speed: 58, strength: 0.8,
    body: '#2fb7a5', belly: '#c9f2e4', fin: '#177e74', mark: 'bars',
    flavour: 'Clear as bottle glass, quick as gossip.',
  },
  {
    id: 'kelp-runner', shape: 'long', name: 'Kelp Runner', rarity: 'common',
    minDepth: 120, maxDepth: 260, minShells: 34, maxShells: 64,
    minKg: 1.1, maxKg: 3.2, size: 52, speed: 52, strength: 1.05,
    body: '#5da85c', belly: '#dff0c2', fin: '#356b3a', mark: 'spots',
    flavour: 'It threads the kelp like a green needle.',
  },
  {
    id: 'moonfin-bream', shape: 'round', name: 'Moonfin Bream', rarity: 'uncommon',
    minDepth: 180, maxDepth: 340, minShells: 48, maxShells: 88,
    minKg: 1.6, maxKg: 4.6, size: 48, speed: 44, strength: 1.25,
    body: '#7fa8d9', belly: '#e8f1ff', fin: '#46689c', mark: 'moon',
    flavour: 'A pale coin the tide keeps turning over.',
  },
  {
    id: 'gilded-lanternfish', shape: 'deep', name: 'Gilded Lanternfish', rarity: 'rare',
    minDepth: 280, maxDepth: 440, minShells: 110, maxShells: 170,
    minKg: 2.4, maxKg: 6.5, size: 56, speed: 40, strength: 1.55,
    body: '#e8b93e', belly: '#fff3c4', fin: '#b57f16', mark: 'lantern',
    flavour: 'Its lantern burns for ships that never came home.',
  },
  {
    id: 'abyssal-crownfish', shape: 'regal', name: 'Abyssal Crownfish', rarity: 'legendary',
    minDepth: 370, maxDepth: 500, minShells: 360, maxShells: 460,
    minKg: 5.0, maxKg: 12.0, size: 74, speed: 36, strength: 1.9,
    body: '#8b5fd6', belly: '#e6d7ff', fin: '#5b359e', mark: 'crown',
    flavour: 'The deep crowned it, and the deep wants it back.',
  },
  // Gold-Miner neighbours: not every silhouette is a fish. Turtles,
  // seahorses, shrimp and crabs share the water; rocks and jellyfish are
  // heavy junk that eats your clock, and a mystery sack is a gamble.
  {
    id: 'reef-turtle', shape: 'turtle', name: 'Reef Turtle', rarity: 'uncommon',
    minDepth: 40, maxDepth: 220, minShells: 70, maxShells: 125,
    minKg: 8, maxKg: 18, size: 62, speed: 24, strength: 1.55,
    body: '#4e9a6a', belly: '#d8e8b0', fin: '#2e6b4a', mark: 'shell',
    flavour: 'Old, slow, and worth the haul.',
  },
  {
    id: 'amber-seahorse', shape: 'seahorse', name: 'Amber Seahorse', rarity: 'uncommon',
    minDepth: 90, maxDepth: 320, minShells: 48, maxShells: 92,
    minKg: 0.3, maxKg: 1.1, size: 42, speed: 30, strength: 0.75,
    body: '#e8a13e', belly: '#ffe3ae', fin: '#b56f16', mark: 'curl',
    flavour: 'A curled question the light answers.',
  },
  {
    id: 'glass-shrimp', shape: 'shrimp', name: 'Glass Shrimp', rarity: 'common',
    minDepth: 20, maxDepth: 240, minShells: 8, maxShells: 22,
    minKg: 0.1, maxKg: 0.5, size: 34, speed: 62, strength: 0.45,
    body: '#f2a0a8', belly: '#ffe0e2', fin: '#c96a72', mark: 'arc',
    flavour: 'Small, quick, barely a mouthful.',
  },
  {
    id: 'lantern-crab', shape: 'crab', name: 'Lantern Crab', rarity: 'common',
    minDepth: 160, maxDepth: 460, minShells: 28, maxShells: 58,
    minKg: 1.2, maxKg: 3.6, size: 50, speed: 28, strength: 1.1,
    body: '#d96a3a', belly: '#ffd0ae', fin: '#9c3f1c', mark: 'claws',
    flavour: 'It walks sideways into the light.',
  },
  {
    id: 'mystery-sack', shape: 'sack', name: 'Mystery Sack', rarity: 'uncommon',
    minDepth: 60, maxDepth: 460, minShells: 15, maxShells: 320,
    minKg: 2, maxKg: 10, size: 48, speed: 18, strength: 1.2,
    body: '#8a6b3a', belly: '#c9a86a', fin: '#5e4722', mark: 'knot',
    flavour: 'Nobody knows. That is the point.',
  },
  {
    id: 'reef-rock', shape: 'rock', name: 'Reef Rock', rarity: 'junk',
    minDepth: 80, maxDepth: 500, minShells: 2, maxShells: 9,
    minKg: 14, maxKg: 34, size: 58, speed: 10, strength: 2.1,
    body: '#6b7280', belly: '#9aa3ad', fin: '#454b54', mark: 'cracks',
    flavour: 'Heavy, worthless, in the way.',
  },
  {
    id: 'moon-jelly', shape: 'jelly', name: 'Moon Jelly', rarity: 'junk',
    minDepth: 30, maxDepth: 380, minShells: 4, maxShells: 16,
    minKg: 3, maxKg: 9, size: 52, speed: 22, strength: 1.0,
    body: '#c9a8e8', belly: '#f0e2ff', fin: '#9678c4', mark: 'tentacles',
    flavour: 'Beautiful. Still junk.',
  },
];

// lightLevel is the tide-light level when the bait lands inside the cone:
// a stronger light draws richer fish to the bait, so rare weights grow with
// every offering. Outside the light the caller passes 0 and shadows stay poor.
function speciesAtDepth(depth, roll, lightLevel = 0) {
  const pool = SPECIES.filter((s) => depth >= s.minDepth - 30 && depth <= s.maxDepth + 30);
  const list = pool.length ? pool : [SPECIES[0]];
  const weights = list.map((s) => {
    const mid = (s.minDepth + s.maxDepth) / 2;
    const closeness = Math.max(0.15, 1 - Math.abs(depth - mid) / 260);
    const base = s.rarity === 'legendary' ? 0.35 : s.rarity === 'rare' ? 0.7
      : s.rarity === 'junk' ? 0.55 : s.id === 'mystery-sack' ? 0.32
      : s.rarity === 'uncommon' ? 0.9 : 1;
    const drawn = ['uncommon','rare','legendary'].includes(s.rarity) ? 1 + Math.min(lightLevel, 15) * 0.07 : 1; // junk/common never drawn by light
    // Below 400m the big fish gather: rare/legendary weights rise 20%.
    const deepBig = depth > 400 && (s.rarity === 'rare' || s.rarity === 'legendary') ? 1.2 : 1;
    return closeness * base * drawn * deepBig;
  });
  let pick = roll * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return list[i];
  }
  return list[list.length - 1];
}

// Offering feeds the lamp by quality, not by head-count: a common sprat
// adds one level, an uncommon two, a rare lanternfish three, and the
// legendary Crownfish four — so a great catch is a real decision.
const OFFER_GAIN = { junk: 0, common: 1, uncommon: 2, rare: 3, legendary: 4 };
function offerGain(species) { return OFFER_GAIN[species.rarity] ?? 1; } // junk is 0, not 1

function rollCatch(species, roll) {
  const shells = Math.round(species.minShells + roll() * (species.maxShells - species.minShells));
  const kg = species.minKg + roll() * (species.maxKg - species.minKg);
  return { species, shells, kg: Math.round(kg * 10) / 10 };
}
