// HaulLedger: one money flow, no double counting. A caught fish enters the
// hold first; it is never auto-sold. Selling one fish banks its shells.
// Offering one fish consumes exactly that fish to feed the light — its
// value never becomes shells, so sell-vs-offer stays a real choice.
// Shells accumulate across levels: the pool is what you carried in plus
// banked plus hold value. Clearing a level pays its goal out of the pool;
// whatever is left carries into the next bay, minus shop spending.
class HaulLedger {
  constructor(goalShells, carryIn = 0) {
    this.goalShells = goalShells;
    this.carryIn = carryIn;
    this.hold = [];
    this.nextId = 1;
    this.catchCount = 0;
    this.cumulativeValue = 0;
    this.shellsBanked = 0;
    this.offeredCount = 0;
    this.latest = null;
  }

  addCatch(catch_) {
    const entry = { id: this.nextId++, ...catch_ };
    this.hold.push(entry);
    this.catchCount += 1;
    this.cumulativeValue += entry.shells;
    this.latest = entry;
    return entry;
  }

  get holdValue() {
    return this.hold.reduce((sum, f) => sum + f.shells, 0);
  }

  // Spendable pool: carried-in shells + banked + hold. Offered fish are
  // excluded — they bought light, not money.
  get poolValue() {
    return this.carryIn + this.shellsBanked + this.holdValue;
  }

  get goalReached() {
    return this.poolValue >= this.goalShells;
  }

  sell(id) {
    const i = this.hold.findIndex((f) => f.id === id);
    if (i < 0) return null;
    const [fish] = this.hold.splice(i, 1);
    this.shellsBanked += fish.shells;
    return fish;
  }

  offer(id) {
    const i = this.hold.findIndex((f) => f.id === id);
    if (i < 0) return null;
    const [fish] = this.hold.splice(i, 1);
    this.offeredCount += 1;
    return fish;
  }

  sellAll() {
    const total = this.holdValue;
    this.shellsBanked += total;
    const count = this.hold.length;
    this.hold = [];
    return { count, total };
  }
}

function formatShells(n) {
  return `${n.toLocaleString('en-US')} shells`;
}
