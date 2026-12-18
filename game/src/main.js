// main.js — boot, mouse/keyboard input, live hover preview wiring, enemy turn
// sequencing, sound hooks, and deterministic ?shot= poses for screenshots.

import { cardById } from './cards.js';
import {
  dailySeed, endEnemyTurn, endPlayerTurn, enemyStep, finishLoss, makeDraft,
  makeRelicDraft, newRun, playCard, startDuel, takeDraft, takeRelic,
} from './engine.js';
import { previewBanner, previewPlay } from './live-intent-preview.js';
import { RELICS } from './return-stamps-relics.js';
import {
  heroFlipHtml, renderDraft, renderDuel, renderEnd, renderRelicDraft, renderTitle,
} from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let run = newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : dailySeed());
run.muted = false;
run.previewOn = false;
let busy = false;

function centreHtml() {
  const duel = run.duel;
  if (run.previewOn && duel.player.hand[run.selected]) {
    return heroFlipHtml(duel.player.hand[run.selected].def, duel.player.hand[run.selected].face);
  }
  const last = duel.lastPlayed;
  if (last) {
    return `<div class="last-played"><div class="hero-caption ${last.by === 'player' ? 'you' : 'them'}">${last.by === 'player' ? 'YOU PLAYED' : `${duel.rival.name.toUpperCase()} PLAYED`}${last.bonus ? ` · CHAIN +${last.bonus}` : ''}</div>${heroFlipHtml(last.def, last.face)}</div>`;
  }
  return '<div class="centre-hint">Hover a card —<br>see what they get.<br><b>Then watch it come back.</b> ↩</div>';
}

function draw() {
  if (run.screen === 'title') app.innerHTML = renderTitle(run, cardById('heavy-parcel'));
  else if (run.screen === 'duel') {
    const preview = run.previewOn ? previewPlay(run, run.selected) : null;
    app.innerHTML = renderDuel(run, preview ? previewBanner(run, preview) : '', centreHtml());
  } else if (run.screen === 'relic') app.innerHTML = renderRelicDraft(run);
  else if (run.screen === 'draft') app.innerHTML = renderDraft(run);
  else if (run.screen === 'win') app.innerHTML = renderEnd(run, true);
  else if (run.screen === 'lose') app.innerHTML = renderEnd(run, false);
}

// Hover/arrow preview updates banner + centre in place (no full redraw, so
// the hovered card does not flicker or lose the pointer).
function showPreview(index) {
  if (run.screen !== 'duel' || busy || run.duel.phase !== 'player') return;
  if (!run.duel.player.hand[index]) return;
  run.selected = index;
  run.previewOn = true;
  const banner = document.getElementById('intent-banner');
  const centre = document.getElementById('centre');
  if (banner) banner.innerHTML = previewBanner(run, previewPlay(run, index));
  if (centre) centre.innerHTML = centreHtml();
  app.querySelectorAll('[data-hover]').forEach((el) => {
    el.classList.toggle('card-selected', Number(el.dataset.hover) === index);
  });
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
  if (result.stamped) sfx.stamp();
}

function settleDuel() {
  const duel = run.duel;
  if (!duel.over) return false;
  busy = true;
  run.previewOn = false;
  draw();
  setTimeout(() => {
    busy = false;
    if (duel.over === 'lose') { finishLoss(run); sfx.lose(); }
    else if (run.rivalIdx >= 2) { run.wins = 3; run.screen = 'win'; sfx.win(); }
    else if (makeRelicDraft(run)) sfx.relic();
    else { makeDraft(run); sfx.win(); }
    draw();
  }, 1100);
  return true;
}

function playerPlay(index) {
  if (busy || run.screen !== 'duel' || run.duel.phase !== 'player') return;
  run.previewOn = false;
  const result = playCard(run, 'player', index);
  soundFor(result);
  run.selected = Math.max(0, Math.min(run.selected, run.duel.player.hand.length - 1));
  draw();
  settleDuel();
}

function playerEndTurn() {
  if (busy || run.screen !== 'duel' || run.duel.phase !== 'player') return;
  busy = true;
  run.previewOn = false;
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
  run.previewOn = false;
  startDuel(run);
  sfx.draw();
  draw();
}

function restart() {
  run = newRun((run.seed * 1103515245 + 12345) % 2147483647);
  run.muted = isMuted();
  run.previewOn = false;
  draw();
}

app.addEventListener('mouseover', (event) => {
  const el = event.target.closest('[data-hover]');
  if (el) showPreview(Number(el.dataset.hover));
});

app.addEventListener('click', (event) => {
  const playEl = event.target.closest('[data-play]');
  if (playEl) { playerPlay(Number(playEl.dataset.play)); return; }
  const relicEl = event.target.closest('[data-relic]');
  if (relicEl && run.screen === 'relic') {
    takeRelic(run, Number(relicEl.dataset.relic));
    sfx.relic();
    draw();
    return;
  }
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
  if (run.screen === 'duel' && (key === 'arrowleft' || key === 'arrowright')) {
    event.preventDefault();
    const n = run.duel.player.hand.length;
    if (n) showPreview((run.selected + (key === 'arrowright' ? 1 : n - 1)) % n);
    return;
  }
  if (key === 'enter' && run.screen === 'duel' && run.previewOn) {
    event.preventDefault();
    playerPlay(run.selected);
    return;
  }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (run.screen === 'title') startRun();
    else if (run.screen === 'win' || run.screen === 'lose') restart();
    else if (run.screen === 'duel') playerEndTurn();
    return;
  }
  const n = Number(key);
  if (n >= 1 && n <= 7) {
    if (run.screen === 'relic' && n <= 3) { takeRelic(run, n - 1); sfx.relic(); draw(); }
    else if (run.screen === 'draft' && n <= 3) { takeDraft(run, n - 1); sfx.draw(); draw(); }
    else playerPlay(n - 1);
  }
});

// ---- deterministic screenshot poses (?shot=table|title|relic|win|lose) ----
const inst = (id, face = 'f') => ({ def: cardById(id), face });

function poseTable() {
  run.relics = ['route-atlas'];
  run.stamps = 2;
  startDuel(run);
  const duel = run.duel;
  duel.turn = 4;
  duel.chainSuit = 'parcel';
  duel.chain = 2;
  duel.player.hp = 31; duel.player.shield = 6; duel.player.energy = 3; duel.player.thorns = 4;
  duel.enemy.hp = 22; duel.enemy.venom = 3; duel.enemy.shield = 0;
  duel.player.hand = [
    inst('heavy-parcel'), inst('rubber-stamp'), inst('signed-for'),
    inst('wax-seal'), inst('fragile', 'b'),
  ];
  duel.enemy.hand = [
    inst('first-class'), inst('bubble-wrap', 'b'), inst('poison-pen'), inst('second-class'),
  ];
  duel.intent = duel.enemy.hand[0];
  duel.enemy.tray = [inst('redirection', 'b')];
  duel.player.tray = [inst('care-package', 'b')];
  run.selected = 0;
  run.previewOn = true;
  run.log = [
    '↩ Care Package flips to You: ✚ 7 heal.',
    '⬤ RETURN STAMP 2/3 — 1 more for a relic.',
    '👀 Hovering Heavy Parcel: intent updates live.',
  ];
}

function poseRelic() {
  run.stamps = 3;
  startDuel(run);
  run.duel.enemy.hp = 0;
  run.relicOffer = [RELICS[0], RELICS[3], RELICS[4]];
  run.screen = 'relic';
}

function poseEnd(won) {
  run.relics = ['route-atlas', 'padded-envelope'];
  run.stamps = 1;
  startDuel(run);
  run.rivalIdx = won ? 2 : 1;
  run.wins = won ? 3 : 1;
  run.duel.rival = { ...run.duel.rival, name: won ? 'The Undeliverable' : 'Postmaster Venn' };
  run.duel.player.hp = won ? 17 : 0;
  run.duel.enemy.hp = won ? 0 : 14;
  run.screen = won ? 'win' : 'lose';
}

const shot = params.get('shot');
if (shot === 'table') poseTable();
else if (shot === 'relic') poseRelic();
else if (shot === 'win') poseEnd(true);
else if (shot === 'lose') poseEnd(false);
draw();
