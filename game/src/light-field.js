// LightField: the lighthouse tide-light. Fish inside the cone show their
// colours and will come to bait; outside it they are dark silhouettes.
// Offering a fish to the lamp widens and deepens the cone for the whole run.
class LightField {
  constructor(lampX, lampY) {
    this.lampX = lampX;
    this.lampY = lampY;
    this.level = 0;
    this.maxLevel = 20;
    this.beamMaxLevel = 15; // beam stops growing here; Lv16-20 raise yield
    this.pulse = 0;
    // The beam patrols by itself like a lighthouse watch-light: a fixed
    // sinusoidal sweep with its own frequency, never following the mouse.
    // The player times the cast to where the light is going.
    this.patrolCentre = 0.85;
    this.patrolAmplitude = 0.43;
    this.patrolFrequency = 0.42; // radians/sec: one full sweep ~15 seconds
    this.patrolPhase = 0;
    this.axisAngle = this.patrolCentre;
  }

  get beamLevel() { return Math.min(this.level, this.beamMaxLevel); }
  get yieldLevel() { return Math.max(0, this.level - this.beamMaxLevel); }
  get reach() { return 620 + this.beamLevel * 42; } // slower growth, full reach at Lv15
  get halfAngle() { return 0.33 + this.beamLevel * 0.021; } // widens to Lv15, then yield only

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

  update(dt, time = 0) {
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 0.7);
    this.axisAngle = this.patrolCentre
      + Math.sin(time * this.patrolFrequency + this.patrolPhase) * this.patrolAmplitude;
  }
}
