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
      : s.rarity === 'uncommon' ? 0.9 : 1;
    const drawn = s.rarity === 'common' ? 1 : 1 + lightLevel * 0.14;
    return closeness * base * drawn;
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
const OFFER_GAIN = { common: 1, uncommon: 2, rare: 3, legendary: 4 };
function offerGain(species) { return OFFER_GAIN[species.rarity] || 1; }

function rollCatch(species, roll) {
  const shells = Math.round(species.minShells + roll() * (species.maxShells - species.minShells));
  const kg = species.minKg + roll() * (species.maxKg - species.minKg);
  return { species, shells, kg: Math.round(kg * 10) / 10 };
}
