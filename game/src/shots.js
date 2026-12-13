// Screenshot poses (?shot=cover|bite|catch|ledger): real game states,
// set up deterministically so each frame shows a different promise —
// the fight, the strike, the catch card, and the day's ledger.
import { speciesById } from './config.js';
import { depthToY, toast } from './world.js';

function stockHarbor(w, log, ledger, coins, dayValue, caught) {
  w.log = log; w.ledger = ledger; w.coins = coins;
  w.dayValue = dayValue; w.caught = caught; w.totalKg = 18.4;
  w.best = { name: 'Golden Koi', value: 148, lenCm: 61 };
  w.casts = 14; w.hooked = 11; w.lost = 3;
}
const LEDGER = [
  { name: 'Golden Koi', value: 148, lenCm: 61, kg: 4.1, rarity: 4 },
  { name: 'Coral Trout', value: 57, lenCm: 54, kg: 3.2, rarity: 3 },
  { name: 'Sunset Bream', value: 24, lenCm: 37, kg: 1.4, rarity: 2 },
  { name: 'Harbor Perch', value: 11, lenCm: 27, kg: 0.7, rarity: 1 },
];
const LOG = { minnow: 4, perch: 3, bream: 2, carp: 1, mackerel: 2, trout: 1, koi: 1 };

export function applyShot(w, name) {
  w.t = 12.4;
  if (name === 'cover') {
    // Dusk at the Lantern Rocks, a Prism Marlin on the line, tension high.
    w.elapsed = 150; w.dayLeft = 90; w.spotIdx = 3; w.baitIdx = 2;
    w.gear = { rod: 1, line: 1, reel: 1 };
    stockHarbor(w, LOG, LEDGER, 236, 412, 9);
    const sp = speciesById('marlin');
    w.mode = 'fight'; w.holding = true; w.lean = -1; w.castDist = 38;
    w.fight = { sp, lenCm: 214, kg: 49.5, value: 612, frac: 0.82,
      x: 668, y: depthToY(0.42), len: 196, dir: 1, phase: 2.1,
      dist: 24, tension: 68, stamina: 0.46, runT: 2, running: 0.8,
      telegraph: 0, runDir: 1, overT: 0, slackT: 0, age: 9, reelClickT: 0 };
    w.bobber = { x: 630, y: 302, dip: 1 };
    w.hook = { x: 762, y: depthToY(0.42), depth: 0.42 };
    toast(w, 'Hooked! Prism Marlin', 'Hold to reel · ease off when it runs · ← → lean against the pull');
  } else if (name === 'bite') {
    // Night, glow lure down deep, a Lantern Eel has just plunged the bobber.
    w.elapsed = 205; w.dayLeft = 35; w.spotIdx = 3; w.baitIdx = 2;
    w.gear = { rod: 1, line: 0, reel: 1 };
    stockHarbor(w, { ...LOG, eel: 1 }, LEDGER, 188, 356, 8);
    const sp = speciesById('eel');
    w.mode = 'wait'; w.waitStage = 'bite'; w.biteLeft = 0.7; w.castDist = 31;
    w.aim = { x: 690, y: depthToY(0.8) };
    w.bobber = { x: 690, y: 302, dip: 1 };
    w.hook = { x: 690, y: depthToY(0.8), depth: 0.8 };
    w.target = { sp, lenCm: 82, kg: 2.3, value: 71, frac: 0.76, dir: -1, phase: 1.2,
      x: 756, y: depthToY(0.8), len: 132, interest: 1 };
  } else if (name === 'catch') {
    // Dawn in Reed Cove: the Golden Koi card, log filling up.
    w.elapsed = 26; w.dayLeft = 214; w.spotIdx = 1; w.baitIdx = 1;
    w.gear = { rod: 0, line: 1, reel: 0 };
    stockHarbor(w, LOG, LEDGER, 301, 240, 7);
    const sp = speciesById('koi');
    w.mode = 'caught';
    w.card = { sp, lenCm: 61, kg: 4.1, value: 148, isNew: true, t: 0.8, len: 118 };
  } else if (name === 'ledger') {
    // Day's end summary over the night harbor, shop and log alongside.
    w.elapsed = 238; w.dayLeft = 2; w.spotIdx = 0; w.baitIdx = 1;
    w.gear = { rod: 2, line: 1, reel: 2 };
    stockHarbor(w, { ...LOG, eel: 1, lantern: 1 }, LEDGER, 524, 689, 13);
    w.totalKg = 31.7;
    w.mode = 'dayend';
  }
  return w;
}
