// LightField: the lighthouse tide-light. Fish inside the cone show their
// colours and will come to bait; outside it they are dark silhouettes.
// Offering a fish to the lamp widens and deepens the cone for the whole run.
export class LightField {
  constructor(lampX, lampY) {
    this.lampX = lampX;
    this.lampY = lampY;
    this.level = 0;
    this.maxLevel = 8;
    this.pulse = 0;
  }

  get reach() { return 620 + this.level * 46; }
  get halfAngle() { return 0.33 + this.level * 0.024; }
  get axisAngle() { return 0.94; } // radians below horizontal, down-right

  offer() {
    if (this.level >= this.maxLevel) return false;
    this.level += 1;
    this.pulse = 1;
    return true;
  }

  contains(x, y) {
    const dx = x - this.lampX;
    const dy = y - this.lampY;
    const dist = Math.hypot(dx, dy);
    if (dist > this.reach) return false;
    let diff = Math.atan2(dy, dx) - this.axisAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) <= this.halfAngle;
  }

  conePoints() {
    const a1 = this.axisAngle - this.halfAngle;
    const a2 = this.axisAngle + this.halfAngle;
    return [
      [this.lampX, this.lampY],
      [this.lampX + Math.cos(a1) * this.reach, this.lampY + Math.sin(a1) * this.reach],
      [this.lampX + Math.cos(a2) * this.reach, this.lampY + Math.sin(a2) * this.reach],
    ];
  }

  update(dt) {
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 0.7);
  }
}
