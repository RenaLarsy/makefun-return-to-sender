// render.js — every screen as DOM: title, the duel table (both hands, HP
// bars, live intent/preview banner, return trays, route chain, big RETURN
// STAMP seals + owned relics), relic draft, card draft, win/loss.

import { RIVALS, SUITS, effectText } from './cards.js';
import { faceEffect, otherEffect } from './engine.js';
import { relicById, stampPips } from './return-stamps-relics.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
));

// One card. Bright face = effect for the holder; dark strip = what the other
// side gets when it flips to them. A dark card is a returned card.
export function cardHtml(inst, opts = {}) {
  const { def } = inst;
  const suit = SUITS[def.suit];
  const eff = faceEffect(inst);
  const other = otherEffect(inst);
  const dark = inst.face === 'b';
  const cls = ['card', dark ? 'card-dark' : '', opts.small ? 'card-small' : '',
    opts.playable ? 'card-playable' : '', opts.dim ? 'card-dim' : '',
    opts.hero ? 'card-hero' : '', opts.selected ? 'card-selected' : '']
    .filter(Boolean).join(' ');
  const strip = def.seal
    ? '🔏 SEALED · NO RETURN'
    : `↩ THEY GET&nbsp; <b>${esc(effectText(other).split(' ').slice(0, 2).join(''))}</b>`;
  return `
  <div class="${cls}" style="--suit:${suit.color};--soft:${suit.soft}"
       ${opts.index !== undefined ? `data-play="${opts.index}" data-hover="${opts.index}" role="button" tabindex="0"` : ''}>
    <div class="card-top">
      <span class="cost" title="energy cost">${def.cost}</span>
      <span class="suit">${suit.shape} ${suit.name}</span>
      ${opts.key ? `<span class="keyhint">${opts.key}</span>` : ''}
    </div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-effect"><span class="eff-icon">${esc(effectText(eff).split(' ')[0])}</span><span class="eff-num">${eff.amt}</span></div>
    <div class="card-word">${esc(effectText(eff).split(' ').slice(2).join(' '))}${dark ? ' · returned!' : ''}</div>
    <div class="return-strip">${strip}</div>
  </div>`;
}

function hpBar(side, label) {
  const pct = Math.max(0, Math.min(100, (side.hp / side.maxHp) * 100));
  const statuses = [
    side.shield > 0 ? `🛡 ${side.shield}` : '',
    side.venom > 0 ? `☠ ${side.venom}` : '',
    side.thorns > 0 ? `✦ ${side.thorns}` : '',
  ].filter(Boolean).join(' · ');
  return `
  <div class="hpwrap">
    <div class="hp-label"><b>${esc(label)}</b><span class="hp-num">❤ ${Math.max(0, side.hp)} / ${side.maxHp}</span>${statuses ? `<span class="status">${statuses}</span>` : ''}</div>
    <div class="hpbar"><div class="hpfill${pct <= 30 ? ' hp-low' : ''}" style="width:${pct}%"></div></div>
  </div>`;
}

function trayHtml(run, side, who, sideKey) {
  const slots = Array.from({ length: sideKey === 'player' && run.relics.includes('iron-tray') ? 4 : 3 }, (_, i) => {
    const inst = side.tray[i];
    return inst
      ? `<div class="tray-slot filled" title="${esc(inst.def.name)}">${esc(effectText(faceEffect(inst)))}</div>`
      : '<div class="tray-slot">·</div>';
  }).join('');
  return `<div class="tray"><span class="tray-label">↩ ${who} return tray</span><div class="tray-slots">${slots}</div></div>`;
}

// RETURN STAMPS, huge: three route seals that fill as cards flip back to you.
export function stampsHtml(run) {
  const pips = stampPips(run);
  const seals = '⬤'.repeat(pips.filled) + '○'.repeat(pips.empty);
  const owned = run.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`;
  }).join('');
  return `
  <div class="stamps-box${pips.ready ? ' stamps-ready' : ''}">
    <div class="stamps-label">⬤ RETURN STAMPS ${pips.filled}/3${pips.banked ? ` <small>+${pips.banked} banked</small>` : ''}</div>
    <div class="stamps-seals">${seals}</div>
    <div class="stamps-note">${pips.ready
      ? '★ RELIC DRAFT unlocked between rivals!'
      : 'cards flipped back to you stamp a seal → 3 = draft 1 of 3 relics'}</div>
    ${owned ? `<div class="relic-row">${owned}</div>` : pips.ready ? '<div class="relic-row relic-none">spend 3 seals on one relic below</div>' : '<div class="relic-row relic-none">no route relic yet — earn your first seals</div>'}
  </div>`;
}

export function heroFlipHtml(def, face = 'f') {
  const mine = face === 'f' ? def.front : def.back;
  const theirs = face === 'f' ? def.back : def.front;
  const otherFace = face === 'f' ? 'b' : 'f';
  return `
  <div class="hero-flip">
    <div class="hero-side"><div class="hero-caption you">YOU PLAY ${mine.amt}</div>${cardHtml({ def, face }, { hero: true })}</div>
    <div class="hero-arrow">➜<span>${def.seal ? 'sealed!<br>never returns' : 'flips into<br>their hand!'}</span></div>
    <div class="hero-side"><div class="hero-caption them">${def.seal ? '🔏 NO RETURN' : `THEY GET ${theirs.amt}`}</div>${cardHtml({ def, face: otherFace }, { hero: true })}</div>
  </div>`;
}

export function renderTitle(run, heroDef) {
  const ladder = RIVALS.map((r, i) => `
    <div class="rival-chip" style="--rc:${r.color}">
      <span class="rival-face">${r.face}</span>
      <span><b>${i + 1}. ${esc(r.name)}</b><br><small>${esc(r.title)} · ❤ ${r.hp}</small></span>
    </div>`).join('');
  return `
  <section class="screen title-screen">
    <div class="stamp-badge">✉ SORTING OFFICE DUEL ✉</div>
    <h1 class="game-title">RETURN<br>TO SENDER</h1>
    <p class="tagline">Every card you play <b>flips into your rival's hand</b> —<br>
    its bright face hits for you, its dark face arms <b>them</b>.</p>
    ${heroFlipHtml(heroDef)}
    <div class="howto">
      <div>🃏 <b>Hover / ←→</b> previews YOU PLAY ➜ THEY GET + their new intent. Click or <b>1–7</b> plays.</div>
      <div>⬤ Cards flipped <b>back to you</b> stamp <b>RETURN STAMPS</b> — 3 seals draft a <b>route relic</b>.</div>
      <div>●▲■◆ Chain the same <b>suit</b> for +2 ⚔ per link. 🔏 <b>Seal</b> cards never return.</div>
      <div>↩ Return tray holds 3 — overflow is discarded. <b>Space</b> ends turn, <b>M</b> mutes.</div>
    </div>
    <div class="ladder">${ladder}</div>
    <button class="big-btn" data-action="start">▶ START DUEL — beat all 3 rivals</button>
    <div class="seed-line">seed ${run.seed} · relic + card draft and heal ❤8 between rivals</div>
  </section>`;
}

export function renderDuel(run, previewHtml, centreHtml) {
  const duel = run.duel;
  const { player, enemy, rival } = duel;
  const enemyHand = enemy.hand.map((inst) => cardHtml(inst, { small: true })).join('');
  const intent = duel.intent
    ? `👀 ${esc(rival.name)} will play <b>${esc(effectText(faceEffect(duel.intent)))}</b> — ${esc(duel.intent.def.name)} <small>(hover a card: intent updates live)</small>`
    : '👀 No intent — they are out of plays.';
  const chainPips = [1, 2, 3, 4].map((n) =>
    `<span class="pip${duel.chain >= n ? ' pip-on' : ''}"></span>`).join('');
  const chainSuit = duel.chainSuit ? SUITS[duel.chainSuit] : null;
  const hand = player.hand.map((inst, i) => cardHtml(inst, {
    index: i, key: i + 1, selected: run.previewOn && run.selected === i,
    playable: duel.phase === 'player' && inst.def.cost <= player.energy,
    dim: duel.phase !== 'player' || inst.def.cost > player.energy,
  })).join('');
  const energy = [0, 1, 2, 3, 4].map((n) =>
    `<span class="energy-pip${player.energy > n ? ' on' : ''}">⚡</span>`).join('');
  const log = run.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('');
  return `
  <section class="screen duel-screen">
    <header class="duel-head">
      <div class="duel-title">RETURN TO SENDER</div>
      <div class="duel-meta">Rival ${run.rivalIdx + 1}/3 · Turn ${duel.turn} · seed ${run.seed}</div>
      <button class="mini-btn" data-action="mute">${run.muted ? '🔇 M' : '🔊 M'}</button>
    </header>
    <div class="enemy-row">
      <div class="portrait" style="--rc:${rival.color}"><span class="portrait-face">${rival.face}</span>
        <span class="portrait-name">${esc(rival.name)}</span><small>${esc(rival.title)}</small></div>
      <div class="enemy-main">
        ${hpBar(enemy, rival.name)}
        <div class="enemy-hand">${enemyHand || '<div class="empty-hand">hand empty</div>'}</div>
      </div>
      ${trayHtml(run, enemy, 'their', 'enemy')}
    </div>
    <div class="intent" id="intent-banner">${previewHtml || intent}</div>
    <div class="centre-row">
      <div class="chain-box">
        <div class="chain-label">ROUTE CHAIN ${chainSuit ? `<span style="color:${chainSuit.color}">${chainSuit.shape} ${chainSuit.name}</span>` : ''}</div>
        <div class="chain-pips">${chainPips}</div>
        <div class="chain-note">same suit again = +${run.relics.includes('route-atlas') ? 3 : 2} ⚔ per link</div>
        <div class="log">${log}</div>
      </div>
      <div id="centre">${centreHtml}</div>
      <div class="centre-side">
        ${stampsHtml(run)}
        ${trayHtml(run, player, 'your', 'player')}
      </div>
    </div>
    <div class="player-row">
      ${hpBar(player, 'You — the last honest postie')}
      <div class="energy-box"><span class="energy-label">ENERGY</span>${energy}</div>
      <button class="end-btn" data-action="end" ${duel.phase !== 'player' ? 'disabled' : ''}>END TURN ⏎<small>Space</small></button>
    </div>
    <div class="hand">${hand || '<div class="empty-hand">No cards — end your turn.</div>'}</div>
  </section>`;
}

export function renderRelicDraft(run) {
  const choices = run.relicOffer.map((r, i) => `
    <div class="relic-choice" data-relic="${i}" role="button" tabindex="0">
      <div class="relic-icon">${r.icon}</div>
      <div class="relic-name">${esc(r.name)}</div>
      <div class="relic-text">${esc(r.text)}</div>
      <div class="relic-detail">${esc(r.detail)}</div>
      <div class="keyhint relic-key">${i + 1}</div>
    </div>`).join('');
  return `
  <section class="screen draft-screen">
    <div class="stamp-badge">⬤⬤⬤ THREE RETURN STAMPS BANKED</div>
    <h1 class="screen-title win-title">ROUTE RELIC<br>DRAFT</h1>
    <p class="tagline">${esc(run.duel.rival.name)} delivered! Your returned mail earned this —<br>
    <b>choose 1 of 3 relics</b> for the rest of the run. Then draft a card.</p>
    ${stampsHtml(run)}
    <div class="draft-row">${choices}</div>
    <div class="seed-line">keys 1–3 or click · next rival: ${esc(RIVALS[run.rivalIdx + 1]?.name ?? '—')} · heal ❤8 after the card draft</div>
  </section>`;
}

export function renderDraft(run) {
  const choices = run.draft.map((def, i) =>
    `<div class="draft-choice" data-draft="${i}" role="button" tabindex="0">${cardHtml({ def, face: 'f' }, { hero: true })}</div>`).join('');
  return `
  <section class="screen draft-screen">
    <h1 class="screen-title win-title">✉ DELIVERED!</h1>
    <p class="tagline">${esc(run.duel.rival.name)} is stamped, sorted and sent home.<br>
    You heal ❤8 — now <b>draft 1 card</b> for the next rival. Mind its dark face…</p>
    <div class="draft-row">${choices}</div>
    <div class="seed-line">keys 1–3 or click · next: ${esc(RIVALS[run.rivalIdx + 1]?.name ?? '—')}</div>
  </section>`;
}

export function renderEnd(run, won) {
  const rival = run.duel.rival;
  const ladder = RIVALS.map((r, i) => {
    const beaten = won || i < run.rivalIdx;
    return `<div class="rival-chip${beaten ? ' chip-beaten' : ''}" style="--rc:${r.color}">
      <span class="rival-face">${r.face}</span>
      <span><b>${beaten ? '⬤' : '○'} ${i + 1}. ${esc(r.name)}</b><br><small>${beaten ? 'DELIVERED' : esc(r.title)}</small></span>
    </div>`;
  }).join('');
  const relics = run.relics.length
    ? run.relics.map((id) => `${relicById(id).icon} ${esc(relicById(id).name)}`).join(' · ')
    : 'no relic earned';
  return `
  <section class="screen end-screen ${won ? 'end-win' : 'end-lose'}">
    <div class="stamp-badge">${won ? '🏆 ALL RIVALS DELIVERED' : '📭 UNDELIVERABLE'}</div>
    <h1 class="screen-title ${won ? 'win-title' : 'lose-title'}">${won ? 'RETURNED<br>WITH HONOURS!' : 'RETURN TO<br>SENDER…'}</h1>
    <p class="tagline">${won
      ? `Mabel, Postmaster Venn and The Undeliverable — all stamped and sent home.<br>Final score: ❤ ${Math.max(0, run.duel.player.hp)} left · ⬤ ${run.stamps} stamps banked · ${relics}`
      : `${esc(rival.name)} flips your last card back at you. ${esc(rival.taunt)}<br>You reached rival ${run.rivalIdx + 1} of 3 · ⬤ ${run.stamps} stamps · ${relics}`}</p>
    <div class="ladder">${ladder}</div>
    ${stampsHtml(run)}
    <button class="big-btn" data-action="restart">↩ PLAY AGAIN — new seed</button>
    <div class="seed-line">seed ${run.seed} · wins ${run.wins}/3 · deck ${run.collection.length} cards</div>
  </section>`;
}
