// engine.js — duel rules: seeded decks, two-faced cards that flip into the other
// hand, the 3-slot return tray, route chains, statuses, AI, and the 3-rival ladder.

import { CARDS, RIVALS, STARTER_DECK, cardById, effectText } from './cards.js';

// Deterministic RNG so ?seed= and the daily seed replay the same duel.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

const TRAY_MAX = 3;
const HAND_MAX = 7;

function makeSide(name, hp, deckIds, rng) {
  const deck = deckIds.map((id) => ({ def: cardById(id), face: 'f' }));
  shuffle(deck, rng);
  return {
    name, hp, maxHp: hp, shield: 0, venom: 0, thorns: 0, energy: 3,
    hand: [], deck, discard: [], tray: [],
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function newRun(seed) {
  return {
    seed, rng: mulberry32(seed), screen: 'title', rivalIdx: 0,
    collection: [...STARTER_DECK], playerHp: 40, playerMaxHp: 40,
    duel: null, draft: [], wins: 0, log: [],
  };
}

export function startDuel(run) {
  const rival = RIVALS[run.rivalIdx];
  const player = makeSide('You', run.playerHp, run.collection, run.rng);
  player.maxHp = run.playerMaxHp;
  const enemy = makeSide(rival.name, rival.hp, rival.deck, run.rng);
  run.duel = {
    rival, player, enemy, turn: 1, phase: 'player',
    chainSuit: null, chain: 0, intent: null, lastPlayed: null, over: null,
  };
  run.screen = 'duel';
  run.log = [`${rival.name} — ${rival.title}. ${rival.taunt}`];
  drawTo(run, player, 5);
  drawTo(run, enemy, 4);
  chooseIntent(run);
  return run.duel;
}

function drawTo(run, side, target) {
  while (side.hand.length < Math.min(target, HAND_MAX)) {
    if (!drawOne(run, side)) break;
  }
}

function drawOne(run, side) {
  if (side.hand.length >= HAND_MAX) return false;
  if (side.deck.length === 0) {
    if (side.discard.length === 0) return false;
    side.deck = shuffle(side.discard.splice(0), run.rng);
    side.deck.forEach((inst) => { inst.face = 'f'; });
  }
  side.hand.push(side.deck.pop());
  return true;
}

export const faceEffect = (inst) => (inst.face === 'f' ? inst.def.front : inst.def.back);
export const otherEffect = (inst) => (inst.face === 'f' ? inst.def.back : inst.def.front);

function hurt(run, target, amt, source) {
  const blocked = Math.min(target.shield, amt);
  target.shield -= blocked;
  const through = amt - blocked;
  target.hp -= through;
  if (through > 0 && target.thorns > 0 && source && source.hp > 0) {
    source.hp -= target.thorns;
    run.log.push(`✦ Thorns sting ${source.name} for ${target.thorns}.`);
  }
  return through;
}

// Resolve one effect for `actor` against `foe`. Returns a log line.
function resolveEffect(run, actor, foe, eff, bonus) {
  const amt = eff.amt + (eff.kind === 'dmg' ? bonus : 0);
  switch (eff.kind) {
    case 'dmg': {
      const through = hurt(run, foe, amt, actor);
      return `⚔ ${amt} damage to ${foe.name}${through < amt ? ` (${amt - through} shielded)` : ''}.`;
    }
    case 'shield': actor.shield += amt; return `🛡 ${actor.name} gains ${amt} shield.`;
    case 'heal': {
      const healed = Math.min(actor.maxHp - actor.hp, amt);
      actor.hp += healed;
      return `✚ ${actor.name} heals ${healed}.`;
    }
    case 'venom': foe.venom += amt; return `☠ ${foe.name} is venomed (${foe.venom}).`;
    case 'thorns': actor.thorns += amt; return `✦ ${actor.name} grows ${amt} thorns.`;
    case 'draw': {
      let drew = 0;
      for (let i = 0; i < amt; i++) if (drawOne(run, actor)) drew++;
      return `✉ ${actor.name} draws ${drew}.`;
    }
    case 'energy': actor.energy += amt; return `⚡ ${actor.name} gains ${amt} energy.`;
    default: return '';
  }
}

// Play hand[index] for `sideKey` ('player' | 'enemy').
// The played card flips into the foe's return tray showing its other face,
// unless it is a SEAL card, which is discarded and never returns.
export function playCard(run, sideKey, index) {
  const duel = run.duel;
  const actor = duel[sideKey];
  const foe = sideKey === 'player' ? duel.enemy : duel.player;
  const inst = actor.hand[index];
  if (!inst || duel.over) return { ok: false, why: 'no-card' };
  if (inst.def.cost > actor.energy) return { ok: false, why: 'energy' };

  actor.energy -= inst.def.cost;
  actor.hand.splice(index, 1);

  // Route chain: same suit back-to-back in one turn adds +2 damage per link.
  if (duel.chainSuit === inst.def.suit) duel.chain += 1;
  else { duel.chainSuit = inst.def.suit; duel.chain = 1; }
  const bonus = Math.max(0, duel.chain - 1) * 2;

  const eff = faceEffect(inst);
  const line = resolveEffect(run, actor, foe, eff, bonus);
  run.log.push(`${actor.name} plays ${inst.def.name}: ${line}${bonus ? ` Route chain ×${duel.chain}!` : ''}`);
  duel.lastPlayed = { def: inst.def, face: inst.face, by: sideKey, bonus };

  let returned = false;
  if (inst.def.seal) {
    actor.discard.push(inst);
    run.log.push(`🔏 ${inst.def.name} is sealed — it never returns.`);
  } else {
    inst.face = inst.face === 'f' ? 'b' : 'f';
    if (foe.tray.length >= TRAY_MAX) {
      const dropped = foe.tray.shift();
      foe.discard.push(dropped);
      run.log.push(`🗑 ${foe.name}'s return tray overflows — ${dropped.def.name} is discarded.`);
    }
    foe.tray.push(inst);
    returned = true;
    run.log.push(`↩ ${inst.def.name} flips to ${foe.name}: ${effectText(faceEffect(inst))}.`);
  }
  checkOver(run);
  return { ok: true, inst, eff, returned, bonus };
}

function checkOver(run) {
  const duel = run.duel;
  if (duel.enemy.hp <= 0) duel.over = 'win';
  else if (duel.player.hp <= 0) duel.over = 'lose';
  return duel.over;
}

function beginTurn(run, side) {
  if (side.venom > 0) {
    side.hp -= side.venom;
    run.log.push(`☠ Venom bites ${side.name} for ${side.venom}.`);
    side.venom = Math.max(0, side.venom - 1);
  }
  side.shield = 0;
  side.energy = 3;
  // Returned mail arrives: tray cards join the hand (overflow is discarded).
  while (side.tray.length > 0) {
    const inst = side.tray.shift();
    if (side.hand.length < HAND_MAX) side.hand.push(inst);
    else { side.discard.push(inst); run.log.push(`🗑 ${side.name}'s hand is full — ${inst.def.name} discarded.`); }
  }
  drawTo(run, side, 5);
}

// The enemy's face-up intent: the card it will lead with next turn.
export function chooseIntent(run) {
  const duel = run.duel;
  const affordable = duel.enemy.hand.filter((i) => i.def.cost <= 3);
  affordable.sort((a, b) => scoreForEnemy(run, b) - scoreForEnemy(run, a));
  duel.intent = affordable[0] || null;
  return duel.intent;
}

function scoreForEnemy(run, inst) {
  const { enemy, player } = run.duel;
  const eff = faceEffect(inst);
  let score = eff.amt;
  if (eff.kind === 'dmg' && eff.amt >= player.hp + player.shield) score += 100;
  if (eff.kind === 'heal' && enemy.hp > enemy.maxHp * 0.7) score -= 6;
  if (eff.kind === 'shield' && enemy.hp < enemy.maxHp * 0.4) score += 4;
  if (inst.def.seal) score += 2; // seals deny the player a return
  score -= inst.def.cost;
  return score;
}

// One AI step: play the single best affordable card, or null when done.
export function enemyStep(run) {
  const duel = run.duel;
  if (duel.over) return null;
  let best = -1;
  let bestScore = -Infinity;
  duel.enemy.hand.forEach((inst, i) => {
    if (inst.def.cost > duel.enemy.energy) return;
    const s = scoreForEnemy(run, inst);
    if (s > bestScore) { bestScore = s; best = i; }
  });
  if (best === -1) return null;
  return playCard(run, 'enemy', best);
}

export function endPlayerTurn(run) {
  const duel = run.duel;
  duel.phase = 'enemy';
  duel.chainSuit = null;
  duel.chain = 0;
  beginTurn(run, duel.enemy);
  return checkOver(run);
}

export function endEnemyTurn(run) {
  const duel = run.duel;
  duel.turn += 1;
  duel.phase = 'player';
  duel.chainSuit = null;
  duel.chain = 0;
  beginTurn(run, duel.player);
  if (!checkOver(run)) chooseIntent(run);
  return duel.over;
}

// After a win: draft 1 of 3 new cards and heal, then face the next rival.
export function makeDraft(run) {
  const pool = shuffle([...CARDS], run.rng);
  run.draft = pool.slice(0, 3);
  run.screen = 'draft';
  return run.draft;
}

export function takeDraft(run, index) {
  const picked = run.draft[index];
  if (picked) run.collection.push(picked.id);
  run.playerHp = Math.min(run.playerMaxHp, run.duel.player.hp + 8);
  run.wins += 1;
  run.rivalIdx += 1;
  if (run.rivalIdx >= RIVALS.length) {
    run.screen = 'win';
    return 'champion';
  }
  startDuel(run);
  return 'next';
}

export function finishLoss(run) {
  run.screen = 'lose';
}
