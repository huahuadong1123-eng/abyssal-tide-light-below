# abyssal-tide-light-below

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/huahuadong1123-eng/abyssal-tide-light-below/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/huahuadong1123-eng/abyssal-tide-light-below/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**ABYSSAL TIDE: THE LIGHT BELOW — the lighthouse beam is the bait.**

One bay at dawn, cut open like an aquarium: a lighthouse on the cliff, a small boat on the surface, and a golden cone of tide-light sweeping down through 500 metres of water. Fish show their colours only inside the light. Outside it everything is the same question-mark shadow — sprat, turtle, rock or Crownfish, you cannot tell until the beam reveals it. Catches inside the beam pay +25% (plus 6% for the first five beam levels, 3% to Lv15, then 8% per yield level to Lv20) and lit fish rush the bait — and beyond the cone a giant crowned legend drifts with one amber eye open, watching your line.

Cast into the light. Strike on the bite ring. Read the tension as the fish surges: amber, ease off; red, do not haul hard. Then the choice that drives every run — sell the catch for shells, or offer it to the lamp and watch the light reach deeper, wider, richer water on the very next cast. Six fish from Ember Sprat to the Crownfish at 500m — sharing sparser water with turtles, seahorses, shrimp and crabs, heavy rocks and jellyfish in the way, and a mystery sack that pays like a gamble. Weight drags the reel Gold-Miner style, a bomb can blast heavy junk off the line for +8 seconds, and the 20-level tide-light widens to Lv15, then Lv16-20 raise yield. Two-minute levels where reaching the goal starts an overage chase, and a ledger that never goes backwards.

## Play

Open `game/index.html` in a desktop browser — it runs offline with no build step. The lighthouse beam patrols on its own frequency — time your cast as it sweeps past, click or SPACE strikes on the bite, hold to reel and release in a surge. Offering feeds the light by quality (common +1, uncommon +2, rare +3, Crownfish +4). Five two-minute levels — Dawn Bay (500), Kelp Deep (800), Moonfin Reach (1100), Lantern Deep (1500), Crown Abyss (2000). Clearing the fifth level ends with congratulations, no shop. Reaching the goal does not end the level: keep fishing for overage until the timer settles: shells accumulate — carried-in plus sold makes your pool, clearing pays the goal out of it (catch 1,100 against a 500 goal, 600 carries on), and shop spending deducts from what carries. Pickups go into your pack and never auto-fire: 1 strong sailor (14s burst: 3.4x hauling, tension breaks past 100 without snapping — just hold), 2 bomb, 3 lucky clover (richer catches, chance to double), 4 straight-line hook (hauls the first fish on its line with no tension fight, or comes back empty). After each of the first four levels Old Bram's harbour shop sells all four, icons and all, plus permanent Strength (+15% reel speed per point) and Endurance (+12 tension cap and a longer tension bar per point) — he has a line for every purchase. The clock starts on your first cast. Selling compounds: every 400 shells sold in a run raises the next bay's market rate +10% (cap +50%), and the first five light levels pay +6% each, so selling and feeding both grow. Failing a bay keeps half your banked shells (at least 120 on Level 1), and shop prices are 80/100/130/160 with attributes at 120 + 90 per level. S sells the hold, R restarts.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

The rare-catch sell/offer popup appears only on the first level. Pickups only surface inside the beam and vanish when the sweep leaves them. Below 400m, big rare/legendary fish are 20% more likely. A sinking hook slips past animals, but a reef rock or mystery sack cuts the drop short and is hooked on the spot.
