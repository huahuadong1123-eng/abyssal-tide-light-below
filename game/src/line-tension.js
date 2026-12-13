// LineTension: the fight on the line. Hold to reel: progress rises, but so
// does tension, and the fish surges in bursts you must read. Release to let
// tension fall while the fish takes line back. Snap at full tension; a long
// slack line lets the fish shake free.
class LineTension {
  constructor(strength, reelBoost = 1, weightKg = 1, powerMul = 1, tensionCap = 100) {
    this.strength = strength;
    this.reelBoost = reelBoost; // >1 while the strong sailor hauls with you
    this.powerMul = powerMul; // shop Strength points: haul faster every cast
    this.tensionCap = tensionCap; // shop Endurance points: longer tension bar
    // Gold-Miner weight: heavy catches haul slowly, light ones zip in.
    this.weightKg = weightKg;
    this.weightDrag = 1 + Math.max(0, weightKg - 1) * 0.055;
    this.tension = 18;
    this.progress = 0;
    this.peakProgress = 0; // ratchet: resting never gives back the whole fight
    this.slackTime = 0;
    this.time = 0;
    this.surge = 0;
    this.nextSurge = 1.2;
    this.state = 'fighting'; // fighting | landed | snapped | escaped
  }

  update(dt, reeling) {
    if (this.state !== 'fighting') return this.state;
    this.time += dt;
    this.nextSurge -= dt;
    if (this.nextSurge <= 0) {
      this.surge = 0.7 + Math.random() * 0.8;
      this.nextSurge = 1.1 + Math.random() * 1.6;
    }
    if (this.surge > 0) this.surge = Math.max(0, this.surge - dt);
    const surgePower = this.surge > 0 ? 7 * this.strength : 0;

    const sailor = this.reelBoost >= 3; // strong-sailor burst: hold and haul
    if (reeling) {
      this.progress += dt * 0.30 * this.reelBoost * this.powerMul / (Math.sqrt(this.strength) * Math.sqrt(this.weightDrag));
      this.tension += dt * (9 + 7.5 * this.strength + surgePower) / Math.sqrt(this.reelBoost) * (sailor ? 0.75 : 1);
      this.slackTime = 0;
    } else {
      this.progress -= dt * 0.014 * this.strength;
      this.tension -= dt * 58;
      if (this.tension < 6) this.slackTime += dt;
      else this.slackTime = 0;
    }
    this.peakProgress = Math.max(this.peakProgress, this.progress);
    this.progress = Math.max(this.peakProgress - 0.22, Math.min(1, this.progress));
    this.tension = Math.max(0, Math.min(sailor ? this.tensionCap + 35 : this.tensionCap + 12, this.tension)); // sailor breaks the tension ceiling

    if (this.tension >= this.tensionCap && !sailor) this.state = 'snapped'; // never snaps mid-burst
    // 2.4s: a full surge (0.7-1.5s) plus reaction time must not shake it free.
    else if (this.slackTime > 2.4) this.state = 'escaped';
    else if (this.progress >= 1) this.state = 'landed';
    return this.state;
  }

  get colour() {
    if (this.reelBoost >= 3 && this.tension > this.tensionCap) return '#ffd94d'; // only past the cap, golden
    if (this.tension > this.tensionCap - 22) return '#ff4b3e';
    // A surge is an amber warning even at low tension, so the line, the
    // bar fill and the SURGING label never disagree (no green + SURGING).
    if (this.tension > this.tensionCap * 0.52 || this.surge > 0) return '#ffb02e';
    return '#37e08b';
  }

  get danger() { return this.tension > this.tensionCap - 22 && this.reelBoost < 3; }
}
