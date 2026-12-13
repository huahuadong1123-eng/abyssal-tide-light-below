// HaulLedger: one money flow, no double counting. A caught fish enters the
// hold first; it is never auto-sold. Selling one fish banks its shells.
// Offering one fish consumes exactly that fish to feed the light. Sell-all
// sells only fish still in the hold. The day's total value is the cumulative
// value of everything caught and never falls when a fish is sold or offered.
export class HaulLedger {
  constructor(goalShells) {
    this.goalShells = goalShells;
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

  get goalReached() {
    return this.cumulativeValue >= this.goalShells;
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

export function formatShells(n) {
  return `${n.toLocaleString('en-US')} shells`;
}
