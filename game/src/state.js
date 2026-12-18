// state.js — the duel engine: turns, the boomerang return tray, Route chains,
// readable opponent intent, the three-rival ladder and between-duel drafts.
// Pure logic, no DOM: render.js draws whatever this file decides.

import { byId, STARTER_DECK, DRAFT_POOL, backDanger } from "./cards.js";

// Small seeded RNG so ?seed= and the daily duel are the same for everyone.
export function makeRng(seedText) {
  let h = 2166136261;
  for (const ch of String(seedText)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RIVALS = [
  { name: "MABEL THE SORTER", title: "Fastest hands in the sorting hall",
    hp: 22, face: "🧕", color: "#1d7fd1", rule: "Draws an extra card each turn.",
    deck: ["jab","jab","wrap","peek","snack","parry","reroute","bulk","double","gift"] },
  { name: "CAPTAIN KITE", title: "Delivers by storm, collects by force",
    hp: 29, face: "🧔", color: "#e63946", rule: "Starts each turn with 4 block. Loves Haymakers.",
    deck: ["haymaker","jab","mirror","shredder","dome","venom","thump","express","wrap","double"] },
  { name: "THE NIGHT POSTMASTER", title: "Every letter you sent, he kept",
    hp: 38, face: "🦉", color: "#7b3fd4", rule: "Seals one of your returns each turn. Venom in the ink.",
    deck: ["anvil","venom","venom","dome","prismhit","feast","seal","haymaker","forgery","mirror"] },
];

let uid = 1;
export const inst = (id, face = "front", from = "you") =>
  ({ uid: uid++, id, face, from, get card() { return byId[this.id]; } });

function shuffled(ids, rng, from) {
  const pile = ids.map(id => inst(id, "front", from));
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

export function newRun(seedText) {
  const rng = makeRng(seedText);
  return {
    seed: seedText, rng, screen: "title", rivalIdx: 0,
    player: { hp: 38, maxHp: 38, deckIds: [...STARTER_DECK] },
    wins: 0, turns: 0, cardsPlayed: 0, biggestHit: 0, log: [],
    duel: null, draft: null,
  };
}

export function startDuel(run) {
  const rival = RIVALS[run.rivalIdx];
  const duel = {
    rival, turn: 1, phase: "player", energy: 3, chainSuit: null, chainLen: 0,
    suitsThisTurn: new Set(), fullRouteDone: false, lastPlayed: null, banner: "",
    you:  side(run.player.hp, run.player.maxHp, shuffled(run.player.deckIds, run.rng, "you")),
    foe:  side(rival.hp, rival.hp, shuffled(rival.deck, run.rng, "foe")),
  };
  run.duel = duel;
  run.screen = "duel";
  drawCards(run, duel.you, 5);
  drawCards(run, duel.foe, 5);
  log(run, `📬 Duel ${run.rivalIdx + 1}: ${rival.name}. ${rival.rule}`);
  log(run, "↩ Every card you play FLIPS and returns to their hand. Choose what to lend them.");
  return duel;
}

function side(hp, maxHp, drawPile) {
  return { hp, maxHp, block: 0, venom: 0, thorns: 0,
           hand: [], drawPile, discard: [], incoming: [] };
}

export function log(run, text) {
  run.log.unshift(text);
  run.log = run.log.slice(0, 6);
}

export function drawCards(run, who, n) {
  for (let i = 0; i < n; i++) {
    if (!who.drawPile.length) {
      if (!who.discard.length) return;
      who.drawPile = who.discard.splice(0);
      for (let k = who.drawPile.length - 1; k > 0; k--) {
        const j = Math.floor(run.rng() * (k + 1));
        [who.drawPile[k], who.drawPile[j]] = [who.drawPile[j], who.drawPile[k]];
      }
      log(run, "♻ Discard shuffled back into the mailbag.");
    }
    if (who.hand.length < 8) who.hand.push(who.drawPile.pop());
  }
}

// Resolve one played card. `actor` is "you" | "foe". Returns event words for
// the floating combat text. The card then flips into the other tray —
// unless it carries SEAL, or the tray is already full (3).
export function playCard(run, actor, cardInst) {
  const d = run.duel;
  const me = actor === "you" ? d.you : d.foe;
  const them = actor === "you" ? d.foe : d.you;
  const card = cardInst.card;
  const fx = cardInst.face === "front" ? card.front : card.back;
  const events = [];

  me.hand = me.hand.filter(c => c.uid !== cardInst.uid);
  if (actor === "you") { d.energy -= card.cost; run.cardsPlayed++; }

  // Route chain: same suit back-to-back grows the numbers.
  let bonus = 0;
  if (actor === "you") {
    if (d.chainSuit === card.suit) { d.chainLen++; bonus = d.chainLen >= 3 ? 4 : 2; }
    else { d.chainSuit = card.suit; d.chainLen = 1; }
    d.suitsThisTurn.add(card.suit);
    if (bonus) events.push({ kind: "chain", text: `ROUTE CHAIN ×${d.chainLen} +${bonus}` });
    if (d.suitsThisTurn.size >= 3 && !d.fullRouteDone) {
      d.fullRouteDone = true; d.energy += 1; drawCards(run, d.you, 1);
      events.push({ kind: "chain", text: "FULL ROUTE! +1 ✦, draw 1" });
    }
  }

  if (fx.shred && them.block) {
    const cut = Math.min(them.block, fx.shred);
    them.block -= cut; events.push({ kind: "shred", text: `✂ −${cut} block` });
  }
  if (fx.dmg) {
    const raw = fx.dmg + bonus;
    const through = Math.max(0, raw - them.block);
    them.block = Math.max(0, them.block - raw);
    them.hp -= through;
    if (actor === "you") run.biggestHit = Math.max(run.biggestHit, through);
    events.push({ kind: "dmg", text: through ? `−${through} HP` : "BLOCKED" });
    if (them.thorns && through > 0) {
      me.hp -= them.thorns;
      events.push({ kind: "dmg", text: `✿ thorns −${them.thorns}` });
      them.thorns = 0;
    }
  }
  if (fx.block) { me.block += fx.block + bonus; events.push({ kind: "block", text: `🛡 +${fx.block + bonus}` }); }
  if (fx.heal) {
    const healed = Math.min(me.maxHp - me.hp, fx.heal + bonus);
    me.hp += healed; events.push({ kind: "heal", text: `✚ +${healed}` });
  }
  if (fx.venom) { them.venom += fx.venom; events.push({ kind: "venom", text: `☠ venom ${them.venom}` }); }
  if (fx.thorns) { me.thorns += fx.thorns; events.push({ kind: "block", text: `✿ thorns ${me.thorns}` }); }
  if (fx.draw) { drawCards(run, me, fx.draw); events.push({ kind: "draw", text: `🂠 +${fx.draw}` }); }
  if (fx.energy && actor === "you") { d.energy += fx.energy; events.push({ kind: "energy", text: `✦ +${fx.energy}` }); }

  // THE BOOMERANG: flip the card and post it to the other duellist.
  cardInst.face = cardInst.face === "front" ? "back" : "front";
  if (fx.seal) {
    me.discard.push(cardInst);
    events.push({ kind: "seal", text: "🔒 SEALED — never returns" });
    log(run, `🔒 ${card.name} sealed away. It will not come back.`);
  } else if (them.incoming.length >= 3) {
    me.discard.push(cardInst);
    events.push({ kind: "seal", text: "Tray full — card discarded" });
  } else {
    them.incoming.push(cardInst);
    events.push({ kind: "return", text: `↩ returns to ${actor === "you" ? "them" : "YOU"}` });
  }
  d.lastPlayed = { actor, name: card.name, suit: card.suit };
  log(run, `${actor === "you" ? "You" : d.rival.name.split(" ")[0]} played ${card.name}.`);
  checkEnd(run);
  return events;
}

export function checkEnd(run) {
  const d = run.duel;
  if (!d || run.screen !== "duel") return false;
  if (d.foe.hp <= 0) {
    run.wins++;
    run.player.hp = Math.max(1, d.you.hp);
    if (run.rivalIdx >= RIVALS.length - 1) { run.screen = "won"; }
    else {
      run.screen = "draft";
      const pool = [...DRAFT_POOL];
      run.draft = [0, 1, 2].map(() =>
        pool.splice(Math.floor(run.rng() * pool.length), 1)[0]);
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12);
    }
    return true;
  }
  if (d.you.hp <= 0) { run.screen = "lost"; return true; }
  return false;
}

// Score a foe card the way the foe does: lethal first, then damage into an
// unshielded player, healing when hurt, block when your tray looks scary.
function foeScore(run, cardInst) {
  const d = run.duel, card = cardInst.card;
  const fx = cardInst.face === "front" ? card.front : card.back;
  let s = (fx.dmg || 0) * 1.4 + (fx.block || 0) * 0.7 + (fx.draw || 0) * 2 +
          (fx.venom || 0) * 2.2 + (fx.shred || 0) * 0.8 + (fx.thorns || 0);
  if (fx.heal) s += d.foe.hp < d.foe.maxHp * 0.55 ? fx.heal * 1.1 : fx.heal * 0.25;
  if (fx.dmg && fx.dmg > d.you.block + d.you.hp) s += 100;         // lethal
  if (fx.block && d.you.incoming.length) s += 3;                    // respect returns
  return s - card.cost * 0.4;
}

// The foe's plan, shown to the player BEFORE they commit: intent you can read
// and counter is the whole point of the return tray.
export function foeIntent(run) {
  const d = run.duel;
  let energy = 3;
  const plan = [...d.foe.hand].sort((a, b) => foeScore(run, b) - foeScore(run, a));
  const chosen = [];
  for (const c of plan) {
    if (c.card.cost <= energy && foeScore(run, c) > 1) {
      chosen.push(c); energy -= c.card.cost;
    }
  }
  const totals = { dmg: 0, block: 0, heal: 0, venom: 0 };
  for (const c of chosen) {
    const fx = c.face === "front" ? c.card.front : c.card.back;
    totals.dmg += fx.dmg || 0; totals.block += fx.block || 0;
    totals.heal += fx.heal || 0; totals.venom += fx.venom || 0;
  }
  return { chosen, totals };
}

function beginTurn(run, actor) {
  const d = run.duel;
  const me = actor === "you" ? d.you : d.foe;
  me.block = actor === "foe" && run.rivalIdx === 1 ? 4 : 0;
  if (me.venom > 0) {
    me.hp -= me.venom;
    log(run, `☠ Venom bites for ${me.venom}.`);
    me.venom = Math.max(0, me.venom - 1);
    if (checkEnd(run)) return;
  }
  // Returned cards land in hand, face flipped, ready to be played back.
  if (me.incoming.length) {
    log(run, `↩ ${me.incoming.length} returned card(s) land in ${actor === "you" ? "YOUR" : "their"} hand.`);
    me.hand.push(...me.incoming.splice(0));
  }
  drawCards(run, me, actor === "foe" && run.rivalIdx === 0 ? 3 : 2);
  while (me.hand.length > 7) me.discard.push(me.hand.shift());
}

// End the player's turn: foe acts on the intent you were shown, then a fresh
// player turn begins with whatever boomeranged back to you.
export function endPlayerTurn(run, onFoeCard) {
  const d = run.duel;
  d.phase = "foe";
  d.you.discard.push(...d.you.hand.splice(0));
  beginTurn(run, "foe");
  if (run.screen !== "duel") return [];
  // The Night Postmaster seals one of your would-be returns.
  const played = [];
  let energy = 3;
  const plan = foeIntent(run).chosen;
  for (const c of plan) {
    if (run.screen !== "duel") break;
    if (!d.foe.hand.includes(c) || c.card.cost > energy) continue;
    energy -= c.card.cost;
    const events = playCard(run, "foe", c);
    played.push({ card: c, events });
    if (onFoeCard) onFoeCard(c, events);
  }
  if (run.rivalIdx === 2 && d.foe.incoming.length && run.screen === "duel") {
    const sealed = d.foe.incoming.shift();
    d.foe.discard.push(sealed);
    log(run, `🦉 The Postmaster seals your ${sealed.card.name}. It never returns.`);
  }
  d.foe.discard.push(...d.foe.hand.splice(0));
  if (run.screen !== "duel") return played;
  d.turn++; run.turns++;
  d.energy = 3; d.chainSuit = null; d.chainLen = 0;
  d.suitsThisTurn = new Set(); d.fullRouteDone = false;
  d.phase = "player";
  beginTurn(run, "you");
  return played;
}

export function pickDraft(run, cardId) {
  run.player.deckIds.push(cardId);
  run.rivalIdx++;
  log(run, `✉ Drafted ${byId[cardId].name}. Healed 12. Next rival…`);
  startDuel(run);
}

// Danger ribbon helper for render: is lending this card a mistake?
export function lendWarning(cardInst) {
  if (cardInst.face !== "front") return "";
  const danger = backDanger(cardInst.card);
  if (danger >= 11) return "⚠ back bites hard";
  if (danger >= 7) return "↩ back is strong";
  return "";
}
