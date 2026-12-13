// FishingLoop: the game state machine and main loop. Plain scripts, loaded
// in order by index.html, so the game also runs from file:// offline.
// Cast into the light -> a lit fish comes to the bait -> strike on the bite
// ring -> hold/release against LineTension -> the fish enters the hold ->
// sell it for shells or offer it to widen the light. Reach the goal value
// before the tide timer runs out.

// Five bays, simulation-tuned goals: 500/800/1100/1500/2000. The earlier
// 500/1100/1600/2100/3100 curve demanded roughly twice a normal bay's income
// from Level 2 on. The light you fed carries into the next bay; the ledger
// starts fresh against a bigger goal in darker, stronger water.
const LEVELS = [
  { name: 'Dawn Bay', goal: 500, seconds: 120, strengthMul: 1,
    palette: {} },
  { name: 'Kelp Deep', goal: 800, seconds: 120, strengthMul: 1.15,
    palette: { sky0: '#1d3a5f', sky1: '#c96a5e', sky2: '#f2a65a',
      sea0: '#2e8f86', sea1: '#17617a', sea2: '#0d3358', sea3: '#051631' } },
  { name: 'Moonfin Reach', goal: 1100, seconds: 120, strengthMul: 1.3,
    palette: { sky0: '#18284f', sky1: '#8a5570', sky2: '#e89a68',
      sea0: '#2a7f96', sea1: '#155a7c', sea2: '#0b2d56', sea3: '#04142c' } },
  { name: 'Lantern Deep', goal: 1500, seconds: 120, strengthMul: 1.45,
    palette: { sky0: '#151f45', sky1: '#7c4a72', sky2: '#e88a68',
      sea0: '#2a739e', sea1: '#144f7c', sea2: '#0a2852', sea3: '#030f28' } },
  { name: 'Crown Abyss', goal: 2000, seconds: 120, strengthMul: 1.6,
    palette: { sky0: '#141c3f', sky1: '#7a4a7c', sky2: '#e8836b',
      sea0: '#2a6f9e', sea1: '#144a7a', sea2: '#0a2650', sea3: '#030d24' } },
];
const ITEM_TYPES = [
  { type: 'crew', label: 'Strong Sailor', key: '1', price: 80, desc: '14s burst: haul hard, line cannot snap' },
  { type: 'bomb', label: 'Bomb', key: '2', price: 100, desc: 'Stun 3 at aim · blast heavy junk for +8s' },
  { type: 'clover', label: 'Lucky Clover', key: '3', price: 130, desc: '30s richer / double catches' },
  { type: 'hook', label: 'Hook', key: '4', price: 160, desc: 'Straight-line haul, no tension' },
];
const itemDef = (type) => ITEM_TYPES.find((d) => d.type === type);

const ITEM_ICONS = {
  crew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="7.5" r="3.2"/><path d="M12 10.7v6.1M5.5 14.2c1.2 3.2 3.7 4.8 6.5 4.8s5.3-1.6 6.5-4.8M3.8 14.2h3.4M16.8 14.2h3.4M9 5.2c1-1.5 5-1.5 6 0"/></svg>',
  bomb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.5" cy="14.5" r="6.5" fill="currentColor" stroke="none" opacity=".9"/><path d="M14.5 9.5c.8-2.2 2.3-3.4 4.5-3.8M19 2.8l.4 2M21.4 4.6l-1.9.8M17 3.4l1.2 1.6"/><circle cx="8.3" cy="12.2" r="1.4" fill="#0a1c38" stroke="none"/></svg>',
  clover: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="8.2" cy="8.2" r="4"/><circle cx="15.8" cy="8.2" r="4"/><circle cx="8.2" cy="15" r="4"/><circle cx="15.8" cy="15" r="4"/><path d="M12 13c.2 3.4-.8 6-2.8 8.2l1.7.8C12.6 20 13.4 16.8 13.2 13z"/></svg>',
  hook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="15.5" cy="4.5" r="2.2"/><path d="M15.5 6.7v8.1a5.3 5.3 0 1 1-10.6 0V12M5 8.6 4.9 12h3.3"/></svg>',
};


// Hold-card portrait: a small species-coloured icon so each catch is
// recognisable at a glance in the rail, junk included.
function speciesIcon(s) {
  const b=s.body, belly=s.belly, f=s.fin;
  const eye='<circle cx="37" cy="19" r="2.2" fill="#10243f"/><circle cx="37.8" cy="18.2" r=".7" fill="#fff"/>';
  let art='';
  if (s.shape==='turtle') art=`<ellipse cx="23" cy="23" rx="16" ry="11" fill="${b}"/><ellipse cx="23" cy="23" rx="10" ry="7" fill="${belly}"/><path d="M16 17l7 6 7-6M16 29l7-6 7 6" stroke="${f}" stroke-width="2" fill="none"/><circle cx="42" cy="20" r="5" fill="${b}"/>${eye}<path d="M10 32l-5 5M34 32l5 5" stroke="${f}" stroke-width="4" stroke-linecap="round"/>`;
  else if (s.shape==='seahorse') art=`<path d="M30 5c7 1 9 8 4 12l-6 5c6 1 8 7 4 11-5 5-14 2-14-4 0-4 4-6 7-4-2 3 1 6 4 4 2-2 0-5-3-6l6-8c-5 1-9-2-9-6 0-3 3-5 7-4z" fill="${b}"/><path d="M24 12l-7-3 3 7M25 22l-8 1 6 5" fill="${f}"/><circle cx="31" cy="10" r="2" fill="#10243f"/>`;
  else if (s.shape==='shrimp') art=`<path d="M8 10c14-6 30 2 31 14 1 9-7 15-15 12-6-2-7-10-2-13" fill="none" stroke="${b}" stroke-width="8" stroke-linecap="round"/><path d="M16 8l3 9M26 9l1 10M35 15l-4 8" stroke="${f}" stroke-width="2.4"/><path d="M8 10L2 4M10 8l-3-6" stroke="${f}" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="13" r="2" fill="#10243f"/>`;
  else if (s.shape==='crab') art=`<ellipse cx="24" cy="25" rx="14" ry="9" fill="${b}"/><ellipse cx="24" cy="27" rx="8" ry="5" fill="${belly}"/><circle cx="7" cy="15" r="6" fill="${b}"/><circle cx="41" cy="15" r="6" fill="${b}"/><path d="M12 31l-8 6M36 31l8 6M14 34l-5 6M34 34l5 6" stroke="${f}" stroke-width="3" stroke-linecap="round"/><circle cx="19" cy="20" r="2.2" fill="#10243f"/><circle cx="29" cy="20" r="2.2" fill="#10243f"/>`;
  else if (s.shape==='sack') art=`<path d="M18 12h12l-3 6c7 3 10 8 9 13-1 7-7 10-12 10S13 38 12 31c-1-5 2-10 9-13z" fill="${b}"/><path d="M18 12c2-5 10-5 12 0M20 19h8" stroke="${f}" stroke-width="3" fill="none" stroke-linecap="round"/><text x="24" y="34" text-anchor="middle" font-size="15" font-weight="800" fill="${belly}">?</text>`;
  else if (s.shape==='rock') art=`<path d="M6 32l6-16 13-8 13 7 5 17z" fill="${b}"/><path d="M12 16l13 8 13-9M25 24l-3 13" stroke="${f}" stroke-width="2.4" fill="none"/><path d="M14 28l7-3M31 30l6-2" stroke="${belly}" stroke-width="2.4" stroke-linecap="round"/>`;
  else if (s.shape==='jelly') art=`<path d="M9 24c0-10 7-17 15-17s15 7 15 17c-5-3-10-3-15 0-5-3-10-3-15 0z" fill="${b}"/><path d="M14 26c-2 5 2 7 0 12M24 27c-2 5 2 7 0 12M34 26c-2 5 2 7 0 12" stroke="${f}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="19" cy="17" r="2" fill="#10243f"/><circle cx="29" cy="17" r="2" fill="#10243f"/>`;
  else {
    const tall={slender:8,sleek:9,long:7,round:12,deep:13,regal:12}[s.shape]||10;
    const marks={stripe:`<path d="M14 13c4 6 4 12 0 18" stroke="${f}" stroke-width="3.4" fill="none"/>`,
      bars:`<path d="M16 12v20M23 11v22M30 12v20" stroke="${f}" stroke-width="3"/>`,
      spots:`<circle cx="17" cy="18" r="2.4" fill="${f}"/><circle cx="25" cy="26" r="2.4" fill="${f}"/><circle cx="30" cy="16" r="2" fill="${f}"/>`,
      moon:`<path d="M28 12a9 9 0 1 0 0 20 11 11 0 1 1 0-20z" fill="${belly}"/>`,
      lantern:`<path d="M36 12c3-5 8-6 10-3" stroke="${f}" stroke-width="2.4" fill="none"/><circle cx="46" cy="10" r="3.4" fill="#ffe98a"/>`,
      crown:`<path d="M27 7l3-5 4 5 4-6 3 8H28z" fill="#ffd94d"/>`}[s.mark]||'';
    art=`<path d="M10 22L2 ${22-tall}v${tall*2}z" fill="${f}"/><ellipse cx="27" cy="22" rx="19" ry="${tall}" fill="${b}"/><ellipse cx="29" cy="${22+tall*.38}" rx="14" ry="${tall*.48}" fill="${belly}" opacity=".85"/><path d="M22 ${22-tall+2}l6-6 4 7z" fill="${f}"/>${marks}${eye}`;
  }
  return `<svg viewBox="0 0 48 44" role="img" aria-label="${s.name}">${art}</svg>`;
}


// Shop attributes: permanent for the run, bought with carried shells.
// Strength hauls faster on every cast; Endurance raises the tension cap
// and literally lengthens the tension bar.
const STAT_TYPES = [
  { type: 'strength', label: 'Strength', desc: '+15% reel speed, every cast', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 18c-2.5-.6-4-2.6-4-5 0-3 2.2-5 5-5 1 0 2 .3 2.8.8L12 6.5C12.6 4.9 14 4 15.7 4c2.4 0 4.3 1.9 4.3 4.3 0 1.2-.5 2.3-1.3 3.1l-.7 6.1c-.2 1.9-1.8 3.5-3.8 3.5H9.5c-1.3 0-2.6-1-3.5-3z"/></svg>' },
  { type: 'endurance', label: 'Endurance', desc: '+12 tension cap, longer bar', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5S4 15.4 4 9.6C4 6.5 6.3 4.5 8.8 4.5c1.4 0 2.6.7 3.2 1.7.6-1 1.8-1.7 3.2-1.7 2.5 0 4.8 2 4.8 5.1 0 5.8-8 10.9-8 10.9z"/></svg>' },
];
const statPrice = (lv) => 120 + lv * 90;
const SHOP_LINES = [
  '“Mind the beam, mind the price — both move when you least expect.”',
  '“A crownfish for the lamp, or shells for my till? Choose like a captain.”',
  '“Heavy junk? Blast it, buy your seconds back. Time is the real catch.”',
  '“Strength hauls, endurance holds. Spend on the arm you trust.”',
];
const SHOP_BUY_LINES = [
  '“Good eye. That one earns its shells back.”',
  '“Sold! The tide provides, I just keep the change.”',
  '“Ha! Now go make the deep regret meeting you.”',
];

const canvas = document.getElementById('sea');
const renderer = new CanvasRenderer(canvas);
const sound = new SoundBoard();
const el = (id) => document.getElementById(id);

class FishingLoop {
  constructor() {
    this.levelIndex = 0;
    this.wallet = 0;
    this.stats = { strength: 0, endurance: 0 };
    this.inventory = { crew: 0, bomb: 1, clover: 0, hook: 0 };
    this.totalSoldRun = 0; // sell-side compound interest, see marketBonusPct
    this.reset(0);
    this.aim = null;
    this.holding = false;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  get levelDef() { return LEVELS[this.levelIndex]; }

  reset(levelIndex = this.levelIndex, keepProgress = false) {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    const carried = keepProgress && this.light ? this.light.level : 0;
    if (!keepProgress) { this.wallet = 0; this.stats = { strength: 0, endurance: 0 }; this.inventory = { crew: 0, bomb: 1, clover: 0, hook: 0 }; this.totalSoldRun = 0; }
    // Selling compounds too: every 400 shells sold across the run raises
    // this bay's market rate by 10%, capped at +50%. Fixed at bay start so
    // hold values and the goal pool never shift mid-level. Feeding the lamp
    // is no longer the only growth path.
    this.marketBonusPct = Math.min(50, Math.floor((this.totalSoldRun || 0) / 400) * 10);
    this.light = new LightField(VIEW.lampX, VIEW.lampY);
    this.light.level = carried;
    this.carryIn = this.wallet; // shells carried into this bay count toward its goal
    this.ledger = new HaulLedger(this.levelDef.goal, this.carryIn);
    this.timeLeft = this.levelDef.seconds;
    this.timerStarted = false; // the clock starts on the first cast, not on load
    this.items = [];
    this.itemTimer = 5;
    this.crewTime = 0;
    this.luckTime = 0;
    this.hookShot = null;
    this.goalAnnounced = false;
    this.settled = false;
    this.keys = this.keys || {};
    this.phase = 'aim'; // aim | sinking | waiting | bite | fight | hook | modal | shop | over
    this.bait = null;
    this.bite = null;
    this.fight = null;
    this.hookedFish = null;
    this.incoming = null;
    this.waitTimer = 0;
    this.banner = null;
    this.particles = [];
    this.over = false;
    this.won = false;
    this.motes = Array.from({ length: 90 }, () => ({
      x: 170 + Math.random() * 800,
      y: VIEW.surfaceY + 16 + Math.random() * 540,
      r: 1 + Math.random() * 2.2,
      seed: Math.random() * 9,
    }));
    this.school = [];
    for (let i = 0; i < 11; i++) this.school.push(this.spawnFish(true)); // 10 +10%: denser school, every shadow still a question
    el('modal').classList.remove('open'); el('shop').classList.remove('open'); el('modal-sell').textContent = 'Sell this fish';
    this.renderPanel();
    this.setHint('Timer starts on your first cast. Wait for the beam, click in the light.');
  }

  nextLevel() {
    if (this.levelIndex >= LEVELS.length - 1) { this.reset(0); return; }
    this.reset(this.levelIndex + 1, true);
    this.showBanner(`Level ${this.levelIndex + 1} · ${this.levelDef.name}`,
      `Goal ${formatShells(this.levelDef.goal)} — ${formatShells(this.carryIn)} carried in, light and muscle too`, 2.2);
  }

  spawnItem() {
    // Pickups only surface inside the beam: sample the cone itself, and
    // update() removes any pickup the sweeping light leaves behind.
    const def = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    for (let tries = 0; tries < 40; tries++) {
      const angle = this.light.axisAngle + (Math.random() * 2 - 1) * this.light.halfAngle * 0.82;
      const dist = this.light.reach * (0.38 + Math.random() * 0.52);
      const x = this.light.lampX + Math.cos(angle) * dist;
      const y = this.light.lampY + Math.sin(angle) * dist;
      if (x < 210 || x > 960 || y < VIEW.surfaceY + 46 || y > VIEW.h - 46) continue;
      if (!this.light.contains(x, y)) continue;
      this.items.push({ ...def, x, y, seed: Math.random() * 9 });
      return;
    }
  }

  collectItem(item) {
    // Pickups go into the pack. Nothing auto-fires: the player chooses
    // the moment with keys 1-4 (or the pack buttons).
    sound.wake(); sound.pickup();
    this.burst(item.x, item.y, 'rgba(255,233,138,0.95)', 20, 100);
    this.inventory[item.type] += 1;
    const def = itemDef(item.type);
    this.showBanner(`${def.label} · In your pack`, 'Press {key} to use it — pickups never auto-fire'.replace('{key}', def.key), 1.6);
    this.renderPanel();
  }

  applyLuck(caught) {
    if (this.luckTime <= 0) return '';
    const doubled = Math.random() < 0.45;
    const before = caught.shells;
    caught.shells = Math.round(before * (doubled ? 2 : 1.25));
    return doubled ? ' ×2' : ' +25%';
  }

  // Lit catches pay +6% for each of the first five beam levels (so a
  // half-fed lamp already pays), +3% per beam level to Lv15, +8% per yield
  // level after. Shadow pays base.
  applyLightBonus(caught, litLevel) {
    if (litLevel === null || litLevel === undefined) return '';
    const pct = 25 + Math.min(litLevel, 5) * 6 + Math.max(0, Math.min(litLevel, 15) - 5) * 3 + Math.max(0, litLevel - 15) * 8; // Lv16-20 are pure yield
    caught.shells = Math.round(caught.shells * (1 + pct / 100));
    return ` +${pct}% light`;
  }

  applyMarketBonus(caught) {
    if (!this.marketBonusPct) return '';
    caught.shells = Math.round(caught.shells * (1 + this.marketBonusPct / 100));
    return ` +${this.marketBonusPct}% market`;
  }

  noteGoal() {
    if (this.goalAnnounced || !this.ledger.goalReached) return false;
    this.goalAnnounced = true;
    this.showBanner('Goal reached — keep fishing for overage!', '{value} of {goal}; settlement waits for the timer'
      .replace('{value}', formatShells(this.ledger.poolValue))
      .replace('{goal}', formatShells(this.levelDef.goal)), 2.2);
    return true;
  }

  useItem(type) {
    if (this.over || this.phase === 'modal' || this.phase === 'shop') return;
    const def = itemDef(type);
    if (!this.inventory[type]) {
      this.setHint('No {name} in your pack — grab a pickup or buy one after the level.'.replace('{name}', def.label));
      return;
    }
    if (type === 'bomb') return this.useBomb();
    if (type === 'hook') return this.useHook();
    this.inventory[type] -= 1;
    sound.wake(); sound.pickup();
    if (type === 'crew') {
      this.crewTime = 14;
      if (this.fight) this.fight.reelBoost = 3.4;
      this.showBanner('Strong sailor aboard!', '14s burst — hold to reel, tension cannot snap the line', 1.6);
    } else if (type === 'clover') {
      this.luckTime = 30;
      this.showBanner('Lucky clover active!', '30s of richer catches, 45% chance to double', 1.6);
    }
    this.renderPanel();
  }

  // Straight-line hook: fires from the rod toward the aim and hauls back
  // the first fish on that line, no tension fight. Miss the line, miss all.
  useHook() {
    if (this.phase !== 'aim') { this.setHint('Aim at the water first, then press 4 to fire the hook.'); return; }
    const aim = this.aim;
    if (!aim || aim.y < VIEW.surfaceY + 10) { this.setHint('Aim at the water first, then press 4 to fire the hook.'); return; }
    this.inventory.hook -= 1;
    sound.wake(); sound.hook();
    const tip = renderer.rodTip(performance.now() / 1000);
    const dx = aim.x - tip.x; const dy = aim.y - tip.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 780;
    this.hookShot = { x: tip.x, y: tip.y, vx: dx / dist * speed, vy: dy / dist * speed, travelled: 0 };
    this.phase = 'hook';
    this.renderPanel();
  }

  updateHook(dt) {
    const shot = this.hookShot;
    if (!shot) return;
    const step = Math.hypot(shot.vx, shot.vy) * dt;
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.travelled += step;
    const hit = this.school.find((f) => Math.hypot(f.x - shot.x, f.y - shot.y) < 30 + f.species.size * 0.28);
    if (hit) {
      const caught = rollCatch(hit.species, Math.random);
      const lightBonus = this.applyLightBonus(caught, this.light.contains(hit.x, hit.y) ? this.light.level : null);
      const luck = this.applyLuck(caught) + lightBonus + this.applyMarketBonus(caught);
      this.ledger.addCatch(caught);
      this.school.splice(this.school.indexOf(hit), 1);
      this.school.push(this.spawnFish());
      sound.caught(caught.species.rarity === 'rare' || caught.species.rarity === 'legendary');
      this.burst(shot.x, shot.y, 'rgba(255,233,138,0.95)', 22, 110);
      this.hookShot = null; this.phase = 'aim';
      if (!this.noteGoal()) this.showBanner('Hooked and hauled!',
        '{name} · {value} — no tension fight'.replace('{name}', caught.species.name)
          .replace('{value}', formatShells(caught.shells) + luck), 1.6);
      this.renderPanel();
    } else if (shot.travelled > 980 || shot.x > VIEW.w + 20 || shot.y > VIEW.h + 20) {
      this.hookShot = null; this.phase = 'aim';
      this.showBanner('The hook came back empty', 'It only takes fish on its straight line', 1.4);
      this.renderPanel();
    }
  }

  buyItem(type) {
    const def = itemDef(type);
    if (this.wallet < def.price) return;
    this.wallet -= def.price;
    this.inventory[type] += 1;
    sound.wake(); sound.coins();
    this.shopLine = SHOP_BUY_LINES[Math.floor(Math.random() * SHOP_BUY_LINES.length)];
    this.openShop();
    this.renderPanel();
  }

  buyStat(type) {
    const price = statPrice(this.stats[type]);
    if (this.wallet < price) return;
    this.wallet -= price;
    this.stats[type] += 1;
    sound.wake(); sound.coins();
    this.shopLine = type === 'strength'
      ? '“Feel that? The rod answers quicker already.”'
      : '“Steady hands, longer line. The deep will test both.”';
    this.openShop();
    this.renderPanel();
  }

  openShop() {
    if (!this.shopLine) this.shopLine = SHOP_LINES[Math.floor(Math.random() * SHOP_LINES.length)];
    el('shop-line').textContent = this.shopLine;
    const pool = this.carryIn + (this.settledBanked || 0);
    el('shop-title').textContent = 'Harbour Shop';
    el('shop-body').textContent = this.won
      ? `${formatShells(this.wallet)} left — shells can carry to the next level.`
      : `${formatShells(this.wallet)} left — buy some help and retry.`;
    const box = el('shop-items');
    box.innerHTML = '';
    for (const def of ITEM_TYPES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span class="shop-icon">${ITEM_ICONS[def.type]}</span><span class="shop-text"><b>${def.label} · ${def.key}</b><span>${def.desc}</span><em>${'{n} shells'.replace('{n}', def.price)} · Pack ×${this.inventory[def.type]}</em></span>`;
      b.disabled = this.wallet < def.price;
      b.onclick = () => this.buyItem(def.type);
      box.append(b);
    }
    for (const def of STAT_TYPES) {
      const price = statPrice(this.stats[def.type]);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'stat-buy';
      b.innerHTML = `<span class="shop-icon">${def.icon}</span><span class="shop-text"><b>${def.label} Lv ${this.stats[def.type]}</b><span>${def.desc}</span><em>${price} shells · permanent</em></span>`;
      b.disabled = this.wallet < price;
      b.onclick = () => this.buyStat(def.type);
      box.append(b);
    }
    const last = this.levelIndex >= LEVELS.length - 1;
    el('shop-continue').textContent = this.won ? (last ? 'Restart run' : 'Next level') : 'Retry level';
    el('shop').classList.add('open');
  }

  leaveShop() {
    this.shopLine = null;
    el('shop').classList.remove('open');
    const last = this.levelIndex >= LEVELS.length - 1;
    if (this.won && !last) this.nextLevel();
    else if (this.won && last) this.reset(0);
    else this.reset(this.levelIndex, true);
  }

  // Blast the fish you do not want to fight for: school fish near the aim
  // (or the bait) come up stunned into the hold at half value, max three.
  useBomb() {
    if (this.over || this.phase === 'modal') return;
    if (this.inventory.bomb <= 0) { this.setHint('No {name} in your pack — grab a pickup or buy one after the level.'.replace('{name}', itemDef('bomb').label)); return; }
    // Gold-Miner dynamite: blast a heavy hooked catch off the line and
    // buy clock back instead of hauling junk for a minute.
    if (this.phase === 'fight' && this.hookedFish) {
      this.inventory.bomb -= 1;
      sound.wake(); sound.boom();
      this.burst(this.hookedFish.x, this.hookedFish.y, 'rgba(255,170,80,0.95)', 42, 190);
      this.timeLeft += 8;
      this.bait = null; this.fight = null; this.hookedFish = null; this.phase = 'aim';
      this.showBanner('Blast! Bought 8 seconds', 'Heavy junk gone — clock +8s', 1.8);
      this.renderPanel();
      return;
    }
    const centre = this.bait || this.aim;
    if (!centre || centre.y < VIEW.surfaceY + 6) { this.setHint('Aim at the water first, then press 2.'); return; } // sky aim never spends a bomb
    this.inventory.bomb -= 1;
    sound.wake(); sound.boom();
    this.burst(centre.x, centre.y, 'rgba(255,170,80,0.95)', 42, 190);
    this.burst(centre.x, centre.y, 'rgba(210,240,255,0.9)', 26, 130);
    const near = this.school
      .filter((f) => Math.hypot(f.x - centre.x, f.y - centre.y) < 150)
      .sort((a, b) => Math.hypot(a.x - centre.x, a.y - centre.y) - Math.hypot(b.x - centre.x, b.y - centre.y))
      .slice(0, 3);
    for (const fish of near) {
      const caught = rollCatch(fish.species, Math.random);
      caught.shells = Math.max(5, Math.round(caught.shells / 2));
      this.applyLightBonus(caught, this.light.contains(fish.x, fish.y) ? this.light.level : null);
      this.applyLuck(caught);
      this.applyMarketBonus(caught);
      this.ledger.addCatch(caught);
      this.school.splice(this.school.indexOf(fish), 1);
      this.school.push(this.spawnFish());
    }
    this.showBanner(near.length ? `Blast! ${near.length} fish stunned` : 'Blast! Nothing in range',
      near.length ? 'Half value, straight into the hold' : 'Aim closer to a school', 1.6);
    this.noteGoal();
    this.renderPanel();
  }

  spawnFish(anywhere = false) {
    const depth = 20 + Math.random() * 460;
    const species = speciesAtDepth(depth, Math.random());
    return {
      species,
      x: anywhere ? 190 + Math.random() * 780 : (Math.random() < 0.5 ? 185 : 985),
      y: yAtDepth(Math.max(species.minDepth, Math.min(species.maxDepth, depth))) + (Math.random() - 0.5) * 36,
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: species.speed * (0.7 + Math.random() * 0.6),
      wobble: Math.random() * 9,
      scale: 0.72 + Math.random() * 0.5,
    };
  }

  setHint(text) { el('hint').textContent = text; }

  showBanner(text, sub, seconds = 1.6) {
    this.banner = { text, sub, until: performance.now() / 1000 + seconds };
  }

  // Splash, sparkle and offering bursts. Pure decoration: capped, gravity
  // fed, and never allowed to touch game state.
  burst(x, y, colour, count = 16, speed = 90) {
    for (let i = 0; i < count && this.particles.length < 220; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 34,
        life: 0.55 + Math.random() * 0.6, age: 0,
        r: 1.6 + Math.random() * 2.6, colour,
      });
    }
  }

  cast(x, y) {
    if (this.phase !== 'aim' || this.over) return;
    if (y < VIEW.surfaceY + 14) return;
    sound.wake();
    sound.splash();
    this.timerStarted = true; // first cast starts the two-minute clock
    this.burst(x, VIEW.surfaceY + 2, 'rgba(210,240,255,0.9)', 14, 70);
    this.bait = { x, y: VIEW.surfaceY + 6, targetX: x, targetY: y };
    this.phase = 'sinking';
    const depth = Math.round(depthAtY(y));
    this.setHint(this.light.contains(x, y)
      ? `Bait sinking to ${depth}m, inside the light…`
      : `Bait at ${depth}m, outside the light — fish there stay shadows.`);
  }

  startBite() {
    const depth = depthAtY(this.bait.y);
    // Bait inside a fed light draws richer fish; bait in shadow does not.
    const litLevel = this.light.contains(this.bait.x, this.bait.y) ? this.light.level : 0;
    const species = speciesAtDepth(depth, Math.random(), litLevel);
    this.incoming = {
      species,
      x: this.bait.x + (Math.random() < 0.5 ? -150 : 150),
      y: this.bait.y + (Math.random() - 0.5) * 40,
      dir: 1,
    };
    this.incoming.dir = this.bait.x >= this.incoming.x ? 1 : -1;
    this.phase = 'waiting';
    this.waitTimer = 0;
  }

  strike() {
    if (this.phase === 'bite') {
      sound.hook();
      this.hookedFish = { species: this.incoming.species, x: this.bait.x, y: this.bait.y, dir: this.incoming.dir };
      this.hookedLitLevel = this.light.contains(this.bait.x, this.bait.y) ? this.light.level : null;
      const haulKg = (this.incoming.species.minKg + this.incoming.species.maxKg) / 2;
      this.fight = new LineTension(this.incoming.species.strength * this.levelDef.strengthMul, this.crewTime > 0 ? 3.4 : 1, haulKg, 1 + this.stats.strength * 0.15, 100 + this.stats.endurance * 12);
      this.bite = null;
      this.incoming = null;
      this.phase = 'fight';
      this.setHint('Hold mouse / SPACE to reel. Ease off when it SURGES — red means do not haul hard!');
    } else if (this.phase === 'waiting') {
      this.setHint('Too soon — wait for the BITE ring.');
    }
  }

  landFish() {
    const caught = rollCatch(this.hookedFish.species, Math.random);
    const luck = this.applyLuck(caught) + this.applyLightBonus(caught, this.hookedLitLevel) + this.applyMarketBonus(caught);
    const entry = this.ledger.addCatch(caught);
    const rare = caught.species.rarity === 'rare' || caught.species.rarity === 'legendary';
    sound.caught(rare);
    this.burst(VIEW.boatX - 40, VIEW.surfaceY - 6, rare ? 'rgba(255,217,77,0.95)' : 'rgba(190,235,255,0.9)', rare ? 30 : 18, 110);
    this.bait = null;
    this.fight = null;
    this.hookedFish = null;
    this.renderPanel();
    if (rare && this.levelIndex === 0) { // the rare-catch choice popup is a first-level tutorial beat only
      this.phase = 'modal';
      el('modal-title').textContent = `${caught.species.name}!`;
      el('modal-body').textContent =
        `${caught.kg} kg · worth ${formatShells(caught.shells)}${luck}. ${caught.species.flavour}`;
      el('modal').classList.add('open');
      const maxed = this.light.level >= this.light.maxLevel;
      el('modal-offer').disabled = maxed;
      el('modal-offer').textContent = maxed ? 'Light already full'
        : `Offer to the light (+${offerGain(caught.species)} levels)`;
      el('modal-sell').onclick = () => { this.sellFish(entry.id); this.closeModal(); };
      el('modal-offer').onclick = () => { this.offerFish(entry.id); this.closeModal(); };
    } else {
      this.phase = 'aim';
      this.showBanner(`${caught.species.name}`, `${caught.kg} kg · ${formatShells(caught.shells)}${luck} — in the hold`, 1.4);
      this.setHint('In the hold. Sell it, offer it to the light, or cast again.');
      this.noteGoal();
    }
  }

  closeModal() {
    el('modal').classList.remove('open');
    if (!this.over) {
      this.phase = 'aim';
      this.setHint('Cast again — the light remembers what you fed it.');
    }
  }

  loseFish(reason) {
    sound.snap();
    this.showBanner(reason === 'snapped' ? 'The line snapped!' : 'It shook free…',
      reason === 'snapped' ? 'Ease off when tension runs red.' : 'Keep some tension on the line.', 1.6);
    this.bait = null;
    this.fight = null;
    this.hookedFish = null;
    this.phase = 'aim';
    this.setHint('Cast again, inside the light.');
  }

  sellFish(id) {
    const fish = this.ledger.sell(id);
    if (!fish) return;
    this.totalSoldRun += fish.shells;
    sound.wake();
    sound.coins();
    this.setHint(`Sold ${fish.species.name} for ${formatShells(fish.shells)}.`);
    this.renderPanel();
  }

  offerFish(id) {
    // A maxed light must never swallow a fish for nothing: keep it in the
    // hold so the player can still sell it.
    if (this.light.level >= this.light.maxLevel) {
      this.setHint('The light is full — sell this fish instead.');
      return;
    }
    const peek = this.ledger.hold.find((f) => f.id === id);
    if (peek && offerGain(peek.species) === 0) { this.setHint('Junk does not feed the light — sell it instead.'); return; }
    const fish = this.ledger.offer(id);
    if (!fish) return;
    sound.wake();
    const added = this.light.offer(offerGain(fish.species));
    sound.offer();
    this.burst(VIEW.lampX, VIEW.lampY, 'rgba(255,217,120,0.95)', 26 + added * 10, 130);
    this.showBanner(`The light deepens +${added}`,
      `${fish.species.name} fed the lamp — tide-light level ${this.light.level}/${this.light.maxLevel}`, 1.8);
    this.setHint(this.light.level > 15 ? 'Beam full — that feeding raised your yield.' : 'The cone reaches wider now. Cast into the new light.');
    this.renderPanel();
  }

  sellAll() {
    const { count, total } = this.ledger.sellAll();
    if (!count) { this.setHint('The hold is empty — catch something first.'); return; }
    this.totalSoldRun += total;
    sound.wake();
    sound.coins();
    this.showBanner(`+${formatShells(total)} credited`, `${count} fish sold`, 1.8);
    this.setHint(`Sold ${count} fish for ${formatShells(total)}.`);
    this.noteGoal();
    this.renderPanel();
  }

  finish(won) {
    // The level always runs the full two minutes: reaching the goal early
    // only starts the overage chase. Settlement auto-sells the hold into
    // the wallet, then the harbour shop opens.
    if (this.settled) return;
    this.settled = true;
    this.over = true;
    this.won = won;
    const finalClear = won && this.levelIndex >= LEVELS.length - 1;
    this.phase = finalClear ? 'over' : 'shop';
    this.hookShot = null;
    this.banner = null;
    const autoSold = this.ledger.sellAll();
    this.totalSoldRun += autoSold.total;
    this.settledBanked = this.ledger.shellsBanked;
    // Accumulating shells: pool = carried in + everything sold this level.
    // Clearing pays the goal out of the pool; the remainder is the wallet
    // that carries on (shop spending then deducts from it). Failing keeps
    // half of what was banked this bay (and at least 120 shells on Level 1)
    // so the shop is never a dead end; the floor is a max, not an addition,
    // so repeated failures cannot farm the same bay.
    const pool = this.carryIn + this.settledBanked;
    this.wallet = won ? pool - this.levelDef.goal
      : Math.max(this.carryIn, Math.floor(this.settledBanked / 2), this.levelIndex === 0 ? 120 : 0);
    this.shopLine = null;
    if (won) sound.win();
    el('modal').classList.remove('open');
    this.renderPanel();
    if (finalClear) {
      // No shop after the fifth bay: congratulations and a fresh run.
      el('shop').classList.remove('open');
      el('modal-title').textContent = 'Congratulations — every bay is lit!';
      el('modal-body').textContent =
        `You cleared all five levels with ${formatShells(this.wallet)} to spare. The Crown Abyss keeps its crown; you keep the light.`;
      el('modal-offer').disabled = true;
      el('modal-offer').textContent = 'Run complete';
      el('modal-sell').textContent = 'Play again';
      el('modal-sell').onclick = () => { el('modal').classList.remove('open'); el('modal-sell').textContent = 'Sell this fish'; this.reset(0); };
      el('modal-offer').onclick = null;
      el('modal').classList.add('open');
      this.setHint('Congratulations — all five levels clear. Play again or press R.');
      return;
    }
    this.openShop();
    this.setHint(won ? 'Level clear — Harbour Shop' : 'Goal missed — Harbour Shop');
  }

  update(dt, time) {
    // The beam patrols on its own frequency; the mouse only aims casts.
    this.light.update(dt, time);
    if (this.crewTime > 0) {
      this.crewTime = Math.max(0, this.crewTime - dt);
      if (this.crewTime === 0 && this.fight) { this.fight.reelBoost = 1; this.fight.tension = Math.min(this.fight.tension, 88); } // expiry fall-back, no instant snap
    }
    if (this.luckTime > 0) this.luckTime = Math.max(0, this.luckTime - dt);
    if (this.phase === 'hook') this.updateHook(dt);
    if (!this.over) {
      // The beam is the only place pickups exist: once the sweep leaves
      // one behind, it vanishes instead of waiting in the dark.
      this.items = this.items.filter((i) => this.light.contains(i.x, i.y));
      this.itemTimer -= dt;
      if (this.itemTimer <= 0 && this.items.length < 2) {
        this.spawnItem();
        this.itemTimer = 16 + Math.random() * 9;
      }
      if (this.bait) {
        const hit = this.items.find((i) => Math.hypot(i.x - this.bait.x, i.y - this.bait.y) < 58);
        if (hit) {
          this.items.splice(this.items.indexOf(hit), 1);
          this.collectItem(hit);
        }
      }
    }
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.y < VIEW.surfaceY ? 260 : -26) * dt; // spray falls, sparks drift up
      p.vx *= 0.985;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const fish of this.school) {
      fish.x += fish.dir * fish.speed * dt;
      fish.y += Math.sin(time * 1.3 + fish.wobble) * 7 * dt;
      if (fish.x < 178) fish.dir = 1;
      if (fish.x > 990) fish.dir = -1;
      fish.y = Math.max(VIEW.surfaceY + 22, Math.min(VIEW.h - 26, fish.y));
    }
    if (this.over) return;
    if (this.timerStarted) this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finish(this.ledger.goalReached);
      return;
    }
    if (this.phase === 'sinking' && this.bait) {
      this.bait.y += 260 * dt;
      // The falling hook slips past animals, but a reef rock or a mystery
      // sack cuts the drop short and is hooked on the spot.
      const blocker = this.school.find((f) =>
        (f.species.id === 'reef-rock' || f.species.id === 'mystery-sack') &&
        Math.hypot(f.x - this.bait.x, f.y - this.bait.y) < 34 + f.species.size * 0.3);
      if (blocker) {
        this.bait.y = blocker.y;
        this.bait.targetY = blocker.y;
        this.school.splice(this.school.indexOf(blocker), 1);
        this.school.push(this.spawnFish());
        this.hookedFish = { species: blocker.species, x: blocker.x, y: blocker.y, dir: blocker.dir };
        this.hookedLitLevel = this.light.contains(this.bait.x, this.bait.y) ? this.light.level : null;
        const haulKg = (blocker.species.minKg + blocker.species.maxKg) / 2;
        this.fight = new LineTension(blocker.species.strength * this.levelDef.strengthMul, this.crewTime > 0 ? 3.4 : 1, haulKg, 1 + this.stats.strength * 0.15, 100 + this.stats.endurance * 12);
        this.phase = 'fight';
        sound.hook();
        this.showBanner(`${blocker.species.name} cut the drop short!`,
          blocker.species.id === 'reef-rock' ? 'The hook snagged rock — haul it or blast it off' : 'The sack snagged the hook — haul your gamble up', 1.8);
        this.setHint('Hold mouse / SPACE to reel. Ease off when it SURGES — red means do not haul hard!');
      } else if (this.bait.y >= this.bait.targetY) {
        this.bait.y = this.bait.targetY;
        this.startBite();
      }
    } else if (this.phase === 'waiting' && this.incoming) {
      this.waitTimer += dt;
      const dx = this.bait.x - this.incoming.x;
      const dy = this.bait.y - this.incoming.y;
      const dist = Math.hypot(dx, dy);
      const lit = this.light.contains(this.bait.x, this.bait.y);
      const speed = lit ? 205 : 62; // beam stirs them: lit fish rush the bait
      if (dist > 14) {
        this.incoming.x += (dx / dist) * speed * dt;
        this.incoming.y += (dy / dist) * speed * dt;
        this.incoming.dir = dx >= 0 ? 1 : -1;
      } else if (this.waitTimer > 0.35) {
        const windowTotal = lit ? 1.35 : 0.8;
        this.bite = { x: this.bait.x, y: this.bait.y, windowLeft: windowTotal, windowTotal };
        this.phase = 'bite';
        sound.bite();
      }
      if (this.waitTimer > 7) {
        this.bait = null;
        this.incoming = null;
        this.phase = 'aim';
        this.setHint('Nothing came. Cast inside the golden light.');
      }
    } else if (this.phase === 'bite' && this.bite) {
      this.bite.windowLeft -= dt;
      if (this.bite.windowLeft <= 0) {
        this.bite = null;
        this.incoming = null;
        this.bait = null;
        this.phase = 'aim';
        this.showBanner('It stole the bait!', 'Strike while the ring is closing.', 1.3);
        this.setHint('Cast again — strike on the BITE ring.');
      }
    } else if (this.phase === 'fight' && this.fight && this.hookedFish) {
      const result = this.fight.update(dt, this.holding);
      const tip = renderer.rodTip(time);
      const startX = this.bait.targetX;
      const startY = this.bait.targetY;
      const p = this.fight.progress;
      const struggle = Math.sin(time * 7) * (this.fight.surge > 0 ? 26 : 10);
      this.hookedFish.x = startX + (tip.x + 30 - startX) * p + struggle * (1 - p);
      this.hookedFish.y = startY + (VIEW.surfaceY + 26 - startY) * p + Math.cos(time * 9) * 6 * (1 - p);
      this.hookedFish.dir = tip.x >= this.hookedFish.x ? 1 : -1;
      this.bait.x = this.hookedFish.x + this.hookedFish.dir * this.hookedFish.species.size * 0.45;
      this.bait.y = this.hookedFish.y;
      if (result === 'landed') this.landFish();
      else if (result === 'snapped' || result === 'escaped') this.loseFish(result);
    }
    el('timer').textContent = this.formatTime();
    el('timer').classList.toggle('low', this.timeLeft <= 30 && !this.over);
  }

  formatTime() {
    const s = Math.ceil(this.timeLeft);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  draw(time) {
    const ctx = renderer.ctx;
    renderer.drawScene(this, time);
    for (const fish of this.school) {
      drawFish(ctx, fish, fish.x, fish.y, fish.dir, this.light.contains(fish.x, fish.y), time);
    }
    if (this.incoming) {
      drawFish(ctx, this.incoming, this.incoming.x, this.incoming.y, this.incoming.dir,
        this.phase === 'bite' || this.light.contains(this.incoming.x, this.incoming.y), time, false); // bite reveals
    }
    renderer.drawItems(this, time);
    renderer.drawAim(this);
    renderer.drawLineAndBait(this, time);
    renderer.drawHookShot(this, time);
    if (this.hookedFish) {
      drawFish(ctx, this.hookedFish, this.hookedFish.x, this.hookedFish.y, this.hookedFish.dir, true, time, true);
    }
    renderer.drawBiteRing(this, time);
    renderer.drawParticles(this.particles);
    if (this.banner && time < this.banner.until) {
      renderer.drawBanner(this.banner.text, this.banner.sub);
    }
    if (this.over && this.phase !== 'shop') {
      const last = this.levelIndex >= LEVELS.length - 1;
      renderer.drawBanner(
        this.won ? (last ? 'EVERY BAY IS LIT' : `LEVEL ${this.levelIndex + 1} CLEAR`) : 'THE TIDE TURNS',
        `${this.ledger.catchCount} fish — ${this.won && !last ? 'press N' : 'press R'}`,
      );
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const time = now / 1000;
    this.update(dt, time);
    this.draw(time);
    requestAnimationFrame((t) => this.frame(t));
  }

  renderPanel() {
    const L = this.ledger;
    el('catch-count').textContent = String(L.catchCount);
    const leftShells = L.poolValue - this.levelDef.goal;
    el('remaining-shells').textContent = leftShells >= 0 ? `${formatShells(leftShells)} left` : `${formatShells(-leftShells)} to go`;
    el('day-haul').textContent = formatShells(L.cumulativeValue); // today's haul value, never goes backwards
    el('goal-bar').style.width = `${Math.min(100, (L.poolValue / this.levelDef.goal) * 100)}%`;
    el('level-line').textContent = `Level ${this.levelIndex + 1}/${LEVELS.length} · ${this.levelDef.name}`;
    el('item-bar').innerHTML = ITEM_TYPES.map((def) => {
      const left = def.type === 'crew' ? this.crewTime : def.type === 'clover' ? this.luckTime : 0;
      const n = this.inventory[def.type];
      return `<button type="button" data-item="${def.type}" title="${def.label} · ${def.desc}" aria-label="${def.label}" class="${n ? '' : 'empty'}${left > 0 ? ' active' : ''}">` +
        ITEM_ICONS[def.type] +
        `<span class="key">${def.key}</span><span class="count">${left > 0 ? Math.ceil(left) + 's' : '×' + n}</span>` +
        `<span class="tag">${def.label}</span></button>`;
    }).join('');
    for (const b of el('item-bar').querySelectorAll('[data-item]')) {
      b.onclick = () => this.useItem(b.dataset.item);
    }
    el('stats-line').textContent = `Strength Lv ${this.stats.strength} · Endurance Lv ${this.stats.endurance}` + (this.marketBonusPct ? ` · Market +${this.marketBonusPct}%` : '');
    el('light-level').textContent = `Tide-light Lv ${this.light.level}/${this.light.maxLevel}`;
    el('light-note').textContent = this.light.level >= this.light.maxLevel
      ? 'full yield' : this.light.level >= 15 ? 'beam full · feed for yield' : 'offer fish to widen';
    el('sell-all').textContent = L.hold.length
      ? `Sell all in hold · ${formatShells(L.holdValue)} (S)` : 'Sell all in hold (S)';
    el('timer').textContent = this.formatTime();
    el('timer').classList.toggle('low', this.timeLeft <= 30 && !this.over);
    const latest = L.latest;
    el('latest').innerHTML = latest
      ? `<strong>${latest.species.name}</strong><span>${latest.kg} kg · ${formatShells(latest.shells)} · ${latest.species.rarity}</span>`
      : '<strong>No catch yet</strong><span>Cast into the light.</span>';
    const list = el('hold-list');
    list.innerHTML = '';
    if (!L.hold.length) {
      list.innerHTML = '<li class="empty">Hold is empty</li>';
    }
    for (const fish of [...L.hold].reverse()) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="fish-icon" aria-hidden="true">${speciesIcon(fish.species)}</span><span class="fish-info"><span class="fish-name">${fish.species.name}</span><span class="fish-meta">${fish.kg} kg · ${formatShells(fish.shells)}</span></span>`;
      const sell = document.createElement('button');
      sell.textContent = 'Sell';
      sell.onclick = () => this.sellFish(fish.id);
      const offer = document.createElement('button');
      offer.textContent = `Offer +${offerGain(fish.species)}`;
      offer.className = 'offer';
      offer.disabled = this.light.level >= this.light.maxLevel || offerGain(fish.species) === 0;
      offer.onclick = () => this.offerFish(fish.id);
      const actions = document.createElement('div');
      actions.className = 'actions';
      actions.append(sell, offer);
      li.append(actions);
      list.append(li);
    }
  }
}

const game = new FishingLoop();

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('mousemove', (event) => { game.aim = canvasPoint(event); });
canvas.addEventListener('mousedown', (event) => {
  sound.wake();
  game.holding = true;
  const p = canvasPoint(event);
  if (game.phase === 'aim') game.cast(p.x, p.y);
  else if (game.phase === 'bite' || game.phase === 'waiting') game.strike();
});
window.addEventListener('mouseup', () => { game.holding = false; });
window.addEventListener('keydown', (event) => {
  game.keys[event.code] = true;
  if (event.code === 'Space') {
    event.preventDefault();
    sound.wake();
    if (!game.holding && (game.phase === 'bite' || game.phase === 'waiting')) game.strike();
    game.holding = true;
  }
  if (event.code === 'KeyR') game.reset(game.over && game.won && game.levelIndex >= LEVELS.length - 1 ? 0 : game.levelIndex);
  if (event.code === 'KeyS') game.sellAll();
  if (event.code === 'KeyB') game.useItem('bomb');
  if (event.code === 'Digit1') game.useItem('crew');
  if (event.code === 'Digit2') game.useItem('bomb');
  if (event.code === 'Digit3') game.useItem('clover');
  if (event.code === 'Digit4') game.useItem('hook');
  if (event.code === 'KeyN' && game.phase === 'shop') game.leaveShop();
});
window.addEventListener('keyup', (event) => {
  game.keys[event.code] = false;
  if (event.code === 'Space') game.holding = false;
});
el('sell-all').addEventListener('click', () => game.sellAll());
el('restart').addEventListener('click', () => game.reset(game.over && game.won && game.levelIndex >= LEVELS.length - 1 ? 0 : game.levelIndex));

el('shop-continue').addEventListener('click', () => game.leaveShop());
