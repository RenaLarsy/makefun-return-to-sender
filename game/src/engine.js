// engine.js — the duel rules, no rendering here.
// A played card resolves its face-up effect, then flips into the other
// side's return tray showing its other face (seals never return). At the
// start of a turn the tray empties into that side's hand. Same-suit plays
// chain for bonus damage; cards flipped back to the player stamp seals
// toward a relic draft. The rival's next play is always face-up intent.

import { CARDS, RIVALS, STARTER_DECK, cardById, effectText } from './cards.js';
import { STAMPS_PER_RELIC, hasRelic, offerRelics } from './return-stamps-relics.js';

const HAND_MAX = 7;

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

export const dailySeed = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

export const trayMax = (run, sideKey) =>
  3 + (sideKey === 'player' && hasRelic(run, 'iron-tray') ? 1 : 0);

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeSide(name, hp, deckIds, rng) {
  return {
    name, hp, maxHp: hp, shield: 0, venom: 0, thorns: 0, energy: 3,
    hand: [], tray: [], discard: [],
    deck: shuffle(deckIds.map((id) => ({ def: cardById(id), face: 'f' })), rng),
  };
}

export function newRun(seed) {
  return {
    seed, rng: mulberry32(seed), screen: 'title', rivalIdx: 0,
    collection: [...STARTER_DECK], playerHp: 40, playerMaxHp: 40,
    duel: null, draft: [], relicOffer: [], relics: [], stamps: 0,
    wins: 0, log: [], selected: 0, previewOn: false, muted: false,
  };
}

export function startDuel(run) {
  const rival = RIVALS[run.rivalIdx];
  const player = makeSide('You', run.playerHp, run.collection, run.rng);
  player.maxHp = run.playerMaxHp;
  if (hasRelic(run, 'brass-posthorn')) player.energy = 4;
  if (hasRelic(run, 'padded-envelope')) player.shield = 8;
  const enemy = makeSide(rival.name, rival.hp, rival.deck, run.rng);
  run.duel = {
    rival, player, enemy, turn: 1, phase: 'player',
    chainSuit: null, chain: 0, intent: null, lastPlayed: null, over: null,
  };
  run.screen = 'duel';
  run.selected = 0;
  run.log = [`${rival.name} — ${rival.title}. ${rival.taunt}`];
  drawTo(run, player, 5);
  drawTo(run, enemy, 4);
  chooseIntent(run);
  return run.duel;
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

function drawTo(run, side, target) {
  while (side.hand.length < Math.min(target, HAND_MAX) && drawOne(run, side)) { /* fill */ }
}

export const faceEffect = (inst) => (inst.face === 'f' ? inst.def.front : inst.def.back);
export const otherEffect = (inst) => (inst.face === 'f' ? inst.def.back : inst.def.front);

function hurt(run, target, amt, source) {
  const through = amt - Math.min(target.shield, amt);
  target.shield -= amt - through;
  target.hp -= through;
  if (through > 0 && target.thorns > 0 && source?.hp > 0) {
    source.hp -= target.thorns;
    run.log.push(`✦ Thorns sting ${source.name} for ${target.thorns}.`);
  }
  return through;
}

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
      while (drew < amt && drawOne(run, actor)) drew++;
      return `✉ ${actor.name} draws ${drew}.`;
    }
    case 'energy': actor.energy += amt; return `⚡ ${actor.name} gains ${amt} energy.`;
    default: return '';
  }
}

// Relics quietly strengthen some of the player's effects.
function boostedEffect(run, sideKey, inst) {
  const eff = { ...faceEffect(inst) };
  if (sideKey !== 'player') return eff;
  if (inst.def.seal && hasRelic(run, 'wax-crown')) eff.amt += 3;
  if (eff.kind === 'venom' && hasRelic(run, 'venom-ink')) eff.amt += 2;
  return eff;
}

// Play hand[index] for a side. Returns what happened, for sound + animation.
export function playCard(run, sideKey, index) {
  const duel = run.duel;
  const actor = duel[sideKey];
  const foeKey = sideKey === 'player' ? 'enemy' : 'player';
  const foe = duel[foeKey];
  const inst = actor.hand[index];
  if (!inst || duel.over) return { ok: false, why: 'no-card' };
  if (inst.def.cost > actor.energy) return { ok: false, why: 'energy' };

  actor.energy -= inst.def.cost;
  actor.hand.splice(index, 1);

  // Route chain: repeating a suit adds damage per link.
  duel.chain = duel.chainSuit === inst.def.suit ? duel.chain + 1 : 1;
  duel.chainSuit = inst.def.suit;
  const perLink = sideKey === 'player' && hasRelic(run, 'route-atlas') ? 3 : 2;
  const bonus = (duel.chain - 1) * perLink;

  const eff = boostedEffect(run, sideKey, inst);
  const line = resolveEffect(run, actor, foe, eff, bonus);
  run.log.push(`${actor.name} plays ${inst.def.name}: ${line}${bonus ? ` Route chain ×${duel.chain}!` : ''}`);
  duel.lastPlayed = { def: inst.def, face: inst.face, by: sideKey, bonus };

  let returned = false;
  let stamped = false;
  if (inst.def.seal) {
    actor.discard.push(inst);
    run.log.push(`🔏 ${inst.def.name} is sealed — it never returns.`);
  } else {
    inst.face = inst.face === 'f' ? 'b' : 'f';
    if (foe.tray.length >= trayMax(run, foeKey)) {
      const dropped = foe.tray.shift();
      foe.discard.push(dropped);
      run.log.push(`🗑 ${foe.name}'s return tray overflows — ${dropped.def.name} discarded.`);
    }
    foe.tray.push(inst);
    returned = true;
    run.log.push(`↩ ${inst.def.name} flips to ${foe.name}: ${effectText(faceEffect(inst))}.`);
    if (foeKey === 'player') {
      run.stamps += 1;
      stamped = true;
      run.log.push(run.stamps >= STAMPS_PER_RELIC
        ? '⬤ Return stamp — relic draft unlocked between rivals!'
        : `⬤ Return stamp ${run.stamps}/${STAMPS_PER_RELIC}.`);
    }
  }
  checkOver(run);
  return { ok: true, inst, eff, returned, stamped, bonus };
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
  while (side.tray.length > 0) {
    const inst = side.tray.shift();
    if (side.hand.length < HAND_MAX) side.hand.push(inst);
    else side.discard.push(inst);
  }
  drawTo(run, side, 5);
}

// The rival AI is deliberately readable: best face-up card it can afford,
// lethal first, healing only when hurt. Its pick is shown as intent.
export function scoreForEnemy(run, inst) {
  const { enemy, player } = run.duel;
  const eff = faceEffect(inst);
  let score = eff.amt - inst.def.cost + (inst.def.seal ? 2 : 0);
  if (eff.kind === 'dmg' && eff.amt >= player.hp + player.shield) score += 100;
  if (eff.kind === 'heal' && enemy.hp > enemy.maxHp * 0.7) score -= 6;
  if (eff.kind === 'shield' && enemy.hp < enemy.maxHp * 0.4) score += 4;
  return score;
}

export function chooseIntent(run) {
  const affordable = run.duel.enemy.hand.filter((i) => i.def.cost <= 3);
  affordable.sort((a, b) => scoreForEnemy(run, b) - scoreForEnemy(run, a));
  run.duel.intent = affordable[0] || null;
  return run.duel.intent;
}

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
  return best === -1 ? null : playCard(run, 'enemy', best);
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
  run.selected = 0;
  if (!checkOver(run)) chooseIntent(run);
  return duel.over;
}

// Between rivals: banked stamps draft a relic first, then a card + heal.
export function makeRelicDraft(run) {
  run.relicOffer = offerRelics(run, shuffle);
  if (run.stamps < STAMPS_PER_RELIC || run.relicOffer.length === 0) return false;
  run.screen = 'relic';
  return true;
}

export function takeRelic(run, index) {
  const picked = run.relicOffer[index];
  if (!picked) return null;
  run.stamps -= STAMPS_PER_RELIC;
  run.relics.push(picked.id);
  run.relicOffer = [];
  makeDraft(run);
  return picked;
}

export function makeDraft(run) {
  run.draft = shuffle([...CARDS], run.rng).slice(0, 3);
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
