// main.js — input and glue: mouse clicks, keyboard 1-7 / Space / Enter,
// seeded & daily runs, floating combat text, and ?shot= states that pose
// the real game for its screenshots (same code paths, fixed hands).

import { newRun, startDuel, playCard, endPlayerTurn, pickDraft, inst } from "./state.js";
import { render } from "./render.js";
import { sfx } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
const today = new Date().toISOString().slice(0, 10);
let seed = params.get("seed") || `route-${Math.floor(Math.random() * 89999 + 10000)}`;
let run = newRun(seed);
const ui = { floats: [] };
let floatTimer = null;

function draw() { render(root, run, ui); }

function showFloats(events) {
  ui.floats = events.slice(0, 3);
  clearTimeout(floatTimer);
  floatTimer = setTimeout(() => { ui.floats = []; draw(); }, 1200);
  for (const e of events) {
    if (e.kind === "dmg") sfx.hit();
    else if (e.kind === "return") sfx.returnCard();
    else if (e.kind === "seal") sfx.seal();
    else if (e.kind === "chain") sfx.chain();
    else if (e.kind === "heal") sfx.heal();
    else if (e.kind === "block") sfx.block();
  }
}

function afterAction(events) {
  if (run.screen === "won") sfx.win();
  if (run.screen === "lost") sfx.lose();
  if (events?.length) showFloats(events);
  draw();
}

function startRun(newSeed) {
  if (newSeed) seed = newSeed;
  run = newRun(seed);
  startDuel(run);
  sfx.draw();
  draw();
}

function playFromHand(uid) {
  const d = run.duel;
  if (!d || d.phase !== "player" || run.screen !== "duel") return;
  const cardInst = d.you.hand.find(c => c.uid === uid);
  if (!cardInst || cardInst.card.cost > d.energy) { sfx.hurt(); return; }
  sfx.play();
  afterAction(playCard(run, "you", cardInst));
}

function endTurn() {
  const d = run.duel;
  if (!d || d.phase !== "player" || run.screen !== "duel") return;
  const foeEvents = [];
  endPlayerTurn(run, (card, events) => foeEvents.push(...events));
  sfx.draw();
  afterAction(foeEvents.length ? foeEvents : [{ kind: "return", text: "↩ your returns land…" }]);
}

root.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "start" || action === "restart") startRun();
  else if (action === "daily") startRun(`daily-${today}`);
  else if (action === "mute") { el.textContent = sfx.toggleMute() ? "🔇 Muted" : "🔊 Sound"; }
  else if (action === "play") playFromHand(Number(el.dataset.uid));
  else if (action === "end") endTurn();
  else if (action === "draft") { pickDraft(run, run.draft[Number(el.dataset.uid)]); sfx.chain(); draw(); }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") { sfx.toggleMute(); return; }
  if (run.screen === "title" || run.screen === "won" || run.screen === "lost") {
    if (e.key === "Enter") startRun();
    if (e.key === "d" || e.key === "D") startRun(`daily-${today}`);
    return;
  }
  if (run.screen === "draft") {
    const i = Number(e.key) - 1;
    if (run.draft[i]) { pickDraft(run, run.draft[i]); sfx.chain(); draw(); }
    return;
  }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); endTurn(); return; }
  const i = Number(e.key) - 1;
  const cardInst = run.duel?.you.hand[i];
  if (cardInst) playFromHand(cardInst.uid);
});

// ---- screenshot poses: real states, fixed hands, no fake UI ----
function poseHand(who, specs) {
  who.hand = specs.map(([id, face]) => inst(id, face || "front"));
}
function poseShot(kind) {
  run = newRun(params.get("seed") || "route-4242");
  if (kind === "title") { draw(); return; }
  if (kind === "play") {
    run.rivalIdx = 1; run.wins = 1; run.player.hp = 27;
    run.player.deckIds.push("boomerang");
    startDuel(run);
    const d = run.duel;
    d.turn = 4; d.energy = 2; d.chainSuit = "peak"; d.chainLen = 2;
    d.suitsThisTurn = new Set(["peak", "bubble"]);
    d.you.hp = 27; d.you.block = 6; d.foe.hp = 21; d.foe.block = 4; d.foe.venom = 2;
    poseHand(d.you, [["haymaker"],["wrap"],["boomerang","back"],["seal"],["reroute"]]);
    poseHand(d.foe, [["mirror"],["venom"],["thump"],["parry"]]);
    d.foe.incoming = [inst("jab", "back"), inst("peek", "back")];
    d.you.incoming = [inst("double", "back")];
    run.log = ["⚔ You played Paper Jab — it flipped into Captain Kite's tray.",
               "↩ His Double Delivery returns to YOU next turn.",
               "👁 He intends ⚔ 7 + thorns. Shield, seal, or race him?"];
    draw(); return;
  }
  if (kind === "draft") {
    run.rivalIdx = 0; run.wins = 1; run.player.hp = 25;
    run.screen = "draft"; run.draft = ["boomerang", "blackseal", "avalanche"];
    draw(); return;
  }
  // win / lose letters with honest-looking run stats
  run.rivalIdx = kind === "win" ? 2 : 1;
  run.wins = kind === "win" ? 3 : 1;
  run.turns = kind === "win" ? 17 : 11;
  run.cardsPlayed = kind === "win" ? 41 : 26;
  run.biggestHit = 19;
  run.player.deckIds.push("boomerang", "avalanche");
  run.screen = kind === "win" ? "won" : "lost";
  draw();
}

const shot = params.get("shot");
if (shot) { document.body.classList.add("shot"); poseShot(shot); } else draw();
