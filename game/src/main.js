// main.js — boot, mouse/keyboard input, enemy turn sequencing, sound hooks,
// and the deterministic ?shot= poses used for the entry screenshots.

import { cardById } from './cards.js';
import {
  dailySeed, endEnemyTurn, endPlayerTurn, enemyStep, finishLoss, makeDraft,
  newRun, playCard, startDuel, takeDraft,
} from './engine.js';
import { renderDraft, renderDuel, renderEnd, renderTitle } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let run = newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : dailySeed());
run.muted = false;
let busy = false;

function draw() {
  if (run.screen === 'title') app.innerHTML = renderTitle(run, cardById('heavy-parcel'));
  else if (run.screen === 'duel') app.innerHTML = renderDuel(run);
  else if (run.screen === 'draft') app.innerHTML = renderDraft(run);
  else if (run.screen === 'win') app.innerHTML = renderEnd(run, true);
  else if (run.screen === 'lose') app.innerHTML = renderEnd(run, false);
}

function soundFor(result) {
  if (!result || !result.ok) { sfx.denied(); return; }
  const kind = result.eff.kind;
  if (kind === 'dmg') sfx.hit();
  else if (kind === 'shield' || kind === 'thorns') sfx.shield();
  else if (kind === 'heal') sfx.heal();
  else if (kind === 'venom') sfx.venom();
  else sfx.play();
  if (result.inst.def.seal) sfx.seal();
  else if (result.returned) sfx.flip();
}

function settleDuel() {
  const duel = run.duel;
  if (!duel.over) return false;
  busy = true;
  draw();
  setTimeout(() => {
    busy = false;
    if (duel.over === 'lose') { finishLoss(run); sfx.lose(); }
    else if (run.rivalIdx >= 2) { run.wins = 3; run.screen = 'win'; sfx.win(); }
    else { makeDraft(run); sfx.win(); }
    draw();
  }, 1100);
  return true;
}

function playerPlay(index) {
  if (busy || run.screen !== 'duel' || run.duel.phase !== 'player') return;
  run.duel.showHero = false;
  const result = playCard(run, 'player', index);
  soundFor(result);
  draw();
  settleDuel();
}

function playerEndTurn() {
  if (busy || run.screen !== 'duel' || run.duel.phase !== 'player') return;
  busy = true;
  endPlayerTurn(run);
  draw();
  if (settleDuel()) return;
  const step = () => {
    const result = enemyStep(run);
    if (result) {
      soundFor(result);
      draw();
      if (settleDuel()) return;
      setTimeout(step, 780);
    } else {
      endEnemyTurn(run);
      busy = false;
      sfx.draw();
      draw();
      settleDuel();
    }
  };
  setTimeout(step, 650);
}

function startRun() {
  const seed = run.seed;
  run = newRun(seed);
  run.muted = isMuted();
  startDuel(run);
  sfx.draw();
  draw();
}

function restart() {
  run = newRun((run.seed * 1103515245 + 12345) % 2147483647);
  run.muted = isMuted();
  draw();
}

app.addEventListener('click', (event) => {
  const playEl = event.target.closest('[data-play]');
  if (playEl) { playerPlay(Number(playEl.dataset.play)); return; }
  const draftEl = event.target.closest('[data-draft]');
  if (draftEl && run.screen === 'draft') {
    takeDraft(run, Number(draftEl.dataset.draft));
    sfx.draw();
    draw();
    return;
  }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start') startRun();
  else if (action === 'restart') restart();
  else if (action === 'end') playerEndTurn();
  else if (action === 'mute') { setMuted(!isMuted()); run.muted = isMuted(); draw(); }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); run.muted = isMuted(); draw(); return; }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (run.screen === 'title') startRun();
    else if (run.screen === 'win' || run.screen === 'lose') restart();
    else playerEndTurn();
    return;
  }
  const n = Number(key);
  if (n >= 1 && n <= 7) {
    if (run.screen === 'draft' && n <= 3) {
      takeDraft(run, n - 1);
      sfx.draw();
      draw();
    } else playerPlay(n - 1);
  }
});

// ---- deterministic screenshot poses (?shot=table|title|win|lose) ----
const inst = (id, face = 'f') => ({ def: cardById(id), face });

function poseTable() {
  startDuel(run);
  const duel = run.duel;
  duel.turn = 4;
  duel.chainSuit = 'parcel';
  duel.chain = 2;
  duel.showHero = true;
  duel.player.hp = 31; duel.player.shield = 6; duel.player.energy = 2; duel.player.thorns = 4;
  duel.enemy.hp = 22; duel.enemy.venom = 3; duel.enemy.shield = 0;
  duel.player.hand = [
    inst('rubber-stamp'), inst('signed-for'), inst('fragile', 'b'),
    inst('wax-seal'), inst('night-route'),
  ];
  duel.enemy.hand = [
    inst('first-class'), inst('bubble-wrap', 'b'), inst('poison-pen'), inst('second-class'),
  ];
  duel.intent = duel.enemy.hand[0]; // Mabel will play ⚔ 9 — First Class
  duel.enemy.tray = [inst('heavy-parcel', 'b'), inst('redirection', 'b')];
  duel.player.tray = [inst('care-package', 'b')];
  duel.lastPlayed = { def: cardById('heavy-parcel'), face: 'f', by: 'player', bonus: 2 };
  run.log = [
    'You play Heavy Parcel: ⚔ 13 damage to Mabel. Route chain ×2!',
    '↩ Heavy Parcel flips to Mabel: ⚔ 8 damage.',
    '👀 Counter her First Class — or seal it shut.',
  ];
}

function poseEnd(won) {
  startDuel(run);
  run.rivalIdx = won ? 2 : 1;
  run.wins = won ? 3 : 1;
  run.duel.rival = { ...run.duel.rival, name: won ? 'The Undeliverable' : 'Postmaster Venn' };
  run.duel.player.hp = won ? 17 : 0;
  run.duel.enemy.hp = won ? 0 : 14;
  run.duel.lastPlayed = { def: cardById('heavy-parcel'), face: 'f', by: 'player', bonus: 0 };
  run.screen = won ? 'win' : 'lose';
}

const shot = params.get('shot');
if (shot === 'table') poseTable();
else if (shot === 'win') poseEnd(true);
else if (shot === 'lose') poseEnd(false);
draw();
