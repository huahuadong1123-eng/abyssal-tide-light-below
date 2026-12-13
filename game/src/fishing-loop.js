// FishingLoop: the game state machine and main loop. Plain scripts, loaded
// in order by index.html, so the game also runs from file:// offline.
// Cast into the light -> a lit fish comes to the bait -> strike on the bite
// ring -> hold/release against LineTension -> the fish enters the hold ->
// sell it for shells or offer it to widen the light. Reach the goal value
// before the tide timer runs out.

// Three bays, rising goals. The light you fed carries into the next bay;
// the ledger starts fresh against a bigger goal in darker, stronger water.
const LEVELS = [
  { name: 'Dawn Bay', goal: 800, seconds: 180, strengthMul: 1,
    palette: {} },
  { name: 'Kelp Deep', goal: 1400, seconds: 210, strengthMul: 1.15,
    palette: { sky0: '#1d3a5f', sky1: '#c96a5e', sky2: '#f2a65a',
      sea0: '#2e8f86', sea1: '#17617a', sea2: '#0d3358', sea3: '#051631' } },
  { name: 'Crown Abyss', goal: 2200, seconds: 240, strengthMul: 1.3,
    palette: { sky0: '#141c3f', sky1: '#7a4a7c', sky2: '#e8836b',
      sea0: '#2a6f9e', sea1: '#144a7a', sea2: '#0a2650', sea3: '#030d24' } },
];
const ITEM_TYPES = [
  { type: 'bomb', label: 'BOMB' },
  { type: 'crew', label: 'SAILOR' },
  { type: 'clock', label: '+20s' },
];

const canvas = document.getElementById('sea');
const renderer = new CanvasRenderer(canvas);
const sound = new SoundBoard();
const el = (id) => document.getElementById(id);

class FishingLoop {
  constructor() {
    this.levelIndex = 0;
    this.reset(0);
    this.aim = null;
    this.holding = false;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  get levelDef() { return LEVELS[this.levelIndex]; }

  reset(levelIndex = this.levelIndex, keepLight = false) {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    const carried = keepLight && this.light ? this.light.level : 0;
    this.light = new LightField(VIEW.lampX, VIEW.lampY);
    this.light.level = carried;
    this.ledger = new HaulLedger(this.levelDef.goal);
    this.timeLeft = this.levelDef.seconds;
    this.items = [];
    this.itemTimer = 5;
    this.bombs = 1;
    this.crewTime = 0;
    this.keys = this.keys || {};
    this.phase = 'aim'; // aim | sinking | waiting | bite | fight | modal | over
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
    for (let i = 0; i < 13; i++) this.school.push(this.spawnFish(true));
    this.renderPanel();
    this.setHint(`Level ${this.levelIndex + 1} · ${this.levelDef.name}: move the mouse or A/D to sweep the beam, click in the light to cast.`);
  }

  nextLevel() {
    if (this.levelIndex >= LEVELS.length - 1) { this.reset(0); return; }
    this.reset(this.levelIndex + 1, true);
    this.showBanner(`Level ${this.levelIndex + 1} · ${this.levelDef.name}`,
      `Goal ${formatShells(this.levelDef.goal)} — your light carries over`, 2.2);
  }

  spawnItem() {
    const def = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    this.items.push({ ...def, x: 280 + Math.random() * 640,
      y: yAtDepth(60 + Math.random() * 360), seed: Math.random() * 9 });
  }

  collectItem(item) {
    sound.wake(); sound.pickup();
    this.burst(item.x, item.y, 'rgba(255,233,138,0.95)', 20, 100);
    if (item.type === 'bomb') {
      this.bombs += 1;
      this.showBanner('Bomb aboard', 'Press B to blast fish near your aim into the hold', 1.6);
    } else if (item.type === 'crew') {
      this.crewTime = 20;
      if (this.fight) this.fight.reelBoost = 1.6;
      this.showBanner('Strong sailor!', 'Reeling is faster and steadier for 20 seconds', 1.6);
    } else {
      this.timeLeft += 20;
      this.showBanner('+20 seconds', 'The tide waits for you', 1.4);
    }
    this.renderPanel();
  }

  // Blast the fish you do not want to fight for: school fish near the aim
  // (or the bait) come up stunned into the hold at half value, max three.
  useBomb() {
    if (this.over || this.phase === 'modal') return;
    if (this.bombs <= 0) { this.setHint('No bombs aboard — grab a floating BOMB pickup.'); return; }
    const centre = this.bait || this.aim;
    if (!centre) { this.setHint('Aim at the water first, then press B.'); return; }
    this.bombs -= 1;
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
      this.ledger.addCatch(caught);
      this.school.splice(this.school.indexOf(fish), 1);
      this.school.push(this.spawnFish());
    }
    this.showBanner(near.length ? `Blast! ${near.length} fish stunned` : 'Blast! Nothing in range',
      near.length ? 'Half value, straight into the hold' : 'Aim closer to a school', 1.6);
    this.renderPanel();
    if (this.ledger.goalReached) this.finish(true);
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
      this.fight = new LineTension(this.incoming.species.strength * this.levelDef.strengthMul, this.crewTime > 0 ? 1.6 : 1);
      this.bite = null;
      this.incoming = null;
      this.phase = 'fight';
      this.setHint('Hold mouse / SPACE to reel. Ease off when it SURGES — red means RELEASE!');
    } else if (this.phase === 'waiting') {
      this.setHint('Too soon — wait for the BITE ring.');
    }
  }

  landFish() {
    const caught = rollCatch(this.hookedFish.species, Math.random);
    const entry = this.ledger.addCatch(caught);
    const rare = caught.species.rarity === 'rare' || caught.species.rarity === 'legendary';
    sound.caught(rare);
    this.burst(VIEW.boatX - 40, VIEW.surfaceY - 6, rare ? 'rgba(255,217,77,0.95)' : 'rgba(190,235,255,0.9)', rare ? 30 : 18, 110);
    this.bait = null;
    this.fight = null;
    this.hookedFish = null;
    this.renderPanel();
    if (this.ledger.goalReached) return this.finish(true);
    if (rare) {
      this.phase = 'modal';
      el('modal-title').textContent = `${caught.species.name}!`;
      el('modal-body').textContent =
        `${caught.kg} kg · worth ${formatShells(caught.shells)}. ${caught.species.flavour}`;
      el('modal').classList.add('open');
      const maxed = this.light.level >= this.light.maxLevel;
      el('modal-offer').disabled = maxed;
      el('modal-offer').textContent = maxed ? 'Light already widest'
        : `Offer to the light (+${offerGain(caught.species)} levels)`;
      el('modal-sell').onclick = () => { this.sellFish(entry.id); this.closeModal(); };
      el('modal-offer').onclick = () => { this.offerFish(entry.id); this.closeModal(); };
    } else {
      this.phase = 'aim';
      this.showBanner(`${caught.species.name}`, `${caught.kg} kg · ${formatShells(caught.shells)} — in the hold`, 1.4);
      this.setHint('In the hold. Sell it, offer it to the light, or cast again.');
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
    sound.wake();
    sound.coins();
    this.setHint(`Sold ${fish.species.name} for ${formatShells(fish.shells)}.`);
    this.renderPanel();
  }

  offerFish(id) {
    // A maxed light must never swallow a fish for nothing: keep it in the
    // hold so the player can still sell it.
    if (this.light.level >= this.light.maxLevel) {
      this.setHint('The light is at its widest — sell this fish instead.');
      return;
    }
    const fish = this.ledger.offer(id);
    if (!fish) return;
    sound.wake();
    const added = this.light.offer(offerGain(fish.species));
    sound.offer();
    this.burst(VIEW.lampX, VIEW.lampY, 'rgba(255,217,120,0.95)', 26 + added * 10, 130);
    this.showBanner(`The light deepens +${added}`,
      `${fish.species.name} fed the lamp — tide-light level ${this.light.level}/${this.light.maxLevel}`, 1.8);
    this.setHint('The cone reaches deeper now. Cast into the new light.');
    this.renderPanel();
  }

  sellAll() {
    const { count, total } = this.ledger.sellAll();
    if (!count) { this.setHint('The hold is empty — catch something first.'); return; }
    sound.wake();
    sound.coins();
    this.showBanner(`+${formatShells(total)} banked`, `${count} fish sold — day total ${formatShells(this.ledger.cumulativeValue)} of ${formatShells(this.levelDef.goal)}`, 1.8);
    this.setHint(`Sold ${count} fish for ${formatShells(total)}.`);
    this.renderPanel();
  }

  finish(won) {
    this.over = true;
    this.won = won;
    this.phase = 'over';
    if (won) sound.win();
    el('modal').classList.remove('open');
    this.renderPanel();
    if (won && this.levelIndex < LEVELS.length - 1) {
      this.setHint(`Level ${this.levelIndex + 1} clear! Press N for ${LEVELS[this.levelIndex + 1].name}.`);
    } else {
      this.setHint(won ? 'Every bay lit. Press R to fish again from Dawn Bay.' : 'The tide turned. Press R to retry this level.');
    }
  }

  update(dt, time) {
    // Steer the beam: A/D or arrow keys sweep it, mouse aim pulls it too.
    // Locked during the fight so the line stays the focus.
    if (this.keys && (this.keys.KeyA || this.keys.ArrowLeft)) this.light.nudge(-dt * 7);
    if (this.keys && (this.keys.KeyD || this.keys.ArrowRight)) this.light.nudge(dt * 7);
    if (this.aim && this.phase !== 'fight' && !this.over) this.light.steerToward(this.aim.x, this.aim.y);
    this.light.update(dt);
    if (this.crewTime > 0) {
      this.crewTime = Math.max(0, this.crewTime - dt);
      if (this.crewTime === 0 && this.fight) this.fight.reelBoost = 1;
    }
    if (!this.over) {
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
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finish(this.ledger.goalReached);
      return;
    }
    if (this.phase === 'sinking' && this.bait) {
      this.bait.y += 260 * dt;
      if (this.bait.y >= this.bait.targetY) {
        this.bait.y = this.bait.targetY;
        this.startBite();
      }
    } else if (this.phase === 'waiting' && this.incoming) {
      this.waitTimer += dt;
      const dx = this.bait.x - this.incoming.x;
      const dy = this.bait.y - this.incoming.y;
      const dist = Math.hypot(dx, dy);
      const lit = this.light.contains(this.bait.x, this.bait.y);
      const speed = lit ? 150 : 62;
      if (dist > 14) {
        this.incoming.x += (dx / dist) * speed * dt;
        this.incoming.y += (dy / dist) * speed * dt;
        this.incoming.dir = dx >= 0 ? 1 : -1;
      } else if (this.waitTimer > 0.35) {
        const windowTotal = lit ? 1.15 : 0.8;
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
        this.light.contains(this.incoming.x, this.incoming.y) || this.phase === 'bite', time, this.phase === 'bite');
    }
    renderer.drawItems(this, time);
    renderer.drawAim(this);
    renderer.drawLineAndBait(this, time);
    if (this.hookedFish) {
      drawFish(ctx, this.hookedFish, this.hookedFish.x, this.hookedFish.y, this.hookedFish.dir, true, time, true);
    }
    renderer.drawBiteRing(this, time);
    renderer.drawParticles(this.particles);
    if (this.banner && time < this.banner.until) {
      renderer.drawBanner(this.banner.text, this.banner.sub);
    }
    if (this.over) {
      const last = this.levelIndex >= LEVELS.length - 1;
      renderer.drawBanner(
        this.won ? (last ? 'EVERY BAY IS LIT' : `LEVEL ${this.levelIndex + 1} CLEAR`) : 'THE TIDE TURNS',
        `${this.ledger.catchCount} fish · day total ${formatShells(this.ledger.cumulativeValue)} · goal ${formatShells(this.levelDef.goal)} — ${this.won && !last ? 'press N' : 'press R'}`,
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
    el('day-total').textContent = formatShells(L.cumulativeValue);
    el('goal-line').textContent = `${formatShells(L.cumulativeValue)} of ${formatShells(this.levelDef.goal)} goal`;
    el('goal-bar').style.width = `${Math.min(100, (L.cumulativeValue / this.levelDef.goal) * 100)}%`;
    el('level-line').textContent = `Level ${this.levelIndex + 1}/3 · ${this.levelDef.name}`;
    el('items-line').innerHTML =
      `<button id="bomb-btn" type="button">Bomb ×${this.bombs} (B)</button>` +
      `<span>${this.crewTime > 0 ? `Sailor ${Math.ceil(this.crewTime)}s` : 'Grab floating pickups'}</span>`;
    el('bomb-btn').onclick = () => this.useBomb();
    el('banked').textContent = formatShells(L.shellsBanked);
    el('hold-value').textContent = formatShells(L.holdValue);
    el('light-level').textContent = `Tide-light Lv ${this.light.level}/${this.light.maxLevel}`;
    el('light-note').textContent = this.light.level >= this.light.maxLevel
      ? 'widest light' : 'offer fish to deepen';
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
      li.innerHTML = `<span class="fish-name">${fish.species.name}</span>
        <span class="fish-meta">${fish.kg} kg · ${formatShells(fish.shells)}</span>`;
      const sell = document.createElement('button');
      sell.textContent = 'Sell';
      sell.onclick = () => this.sellFish(fish.id);
      const offer = document.createElement('button');
      offer.textContent = `Offer +${offerGain(fish.species)}`;
      offer.className = 'offer';
      offer.disabled = this.light.level >= this.light.maxLevel;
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
  if (event.code === 'KeyB') game.useBomb();
  if (event.code === 'KeyN' && game.over && game.won) game.nextLevel();
});
window.addEventListener('keyup', (event) => {
  game.keys[event.code] = false;
  if (event.code === 'Space') game.holding = false;
});
el('sell-all').addEventListener('click', () => game.sellAll());
el('restart').addEventListener('click', () => game.reset(game.over && game.won && game.levelIndex >= LEVELS.length - 1 ? 0 : game.levelIndex));
