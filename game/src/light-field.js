// LightField: the lighthouse tide-light. Fish inside the cone show their
// colours and will come to bait; outside it they are dark silhouettes.
// Offering a fish to the lamp widens and deepens the cone for the whole run.
class LightField {
  constructor(lampX, lampY) {
    this.lampX = lampX;
    this.lampY = lampY;
    this.level = 0;
    this.maxLevel = 8;
    this.pulse = 0;
    // The beam steers: axisAngle chases targetAngle (mouse aim or A/D keys),
    // clamped so the cone always rakes down through the water column.
    this.axisAngle = 0.94;
    this.targetAngle = 0.94;
  }

  get reach() { return 620 + this.level * 46; }
  get halfAngle() { return 0.33 + this.level * 0.024; }
  steerToward(x, y) {
    const a = Math.atan2(y - this.lampY, x - this.lampX);
    this.targetAngle = Math.max(0.42, Math.min(1.28, a));
  }

  nudge(dir) {
    this.targetAngle = Math.max(0.42, Math.min(1.28, this.targetAngle + dir * 0.09));
  }

  // Returns how many levels were actually added (0 when already widest).
  offer(gain = 1) {
    const added = Math.min(gain, this.maxLevel - this.level);
    if (added <= 0) return 0;
    this.level += added;
    this.pulse = 1;
    return added;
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
    // Smooth sweep: the cone glides after the aim instead of snapping.
    this.axisAngle += (this.targetAngle - this.axisAngle) * Math.min(1, dt * 3.2);
  }
}
