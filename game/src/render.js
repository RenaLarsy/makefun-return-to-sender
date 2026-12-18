// render.js — draws every screen as DOM: title, the duel table (hands, HP bars,
// intent banner, return trays, route-chain meter), the draft, and win/loss.

import { RIVALS, SUITS, cardById, effectText } from './cards.js';
import { faceEffect, otherEffect } from './engine.js';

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
    opts.playable ? 'card-playable' : '', opts.dim ? 'card-dim' : '', opts.hero ? 'card-hero' : '']
    .filter(Boolean).join(' ');
  const stripLabel = def.seal
    ? '🔏 SEALED · NO RETURN'
    : `↩ THEY GET&nbsp; <b>${esc(effectText(other).split(' ').slice(0, 2).join(''))}</b>`;
  return `
  <div class="${cls}" style="--suit:${suit.color};--soft:${suit.soft}"
       ${opts.index !== undefined ? `data-play="${opts.index}" role="button" tabindex="0"` : ''}>
    <div class="card-top">
      <span class="cost" title="energy cost">${def.cost}</span>
      <span class="suit">${suit.shape} ${suit.name}</span>
      ${opts.key ? `<span class="keyhint">${opts.key}</span>` : ''}
    </div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-effect"><span class="eff-icon">${esc(effectText(eff).split(' ')[0])}</span><span class="eff-num">${eff.amt}</span></div>
    <div class="card-word">${esc(effectText(eff).split(' ').slice(2).join(' '))}${dark ? ' · returned!' : ''}</div>
    <div class="return-strip">${stripLabel}</div>
  </div>`;
}

function hpBar(side, label) {
  const pct = Math.max(0, Math.min(100, (side.hp / side.maxHp) * 100));
  const low = pct <= 30 ? ' hp-low' : '';
  const statuses = [
    side.shield > 0 ? `🛡 ${side.shield}` : '',
    side.venom > 0 ? `☠ ${side.venom}` : '',
    side.thorns > 0 ? `✦ ${side.thorns}` : '',
  ].filter(Boolean).join(' · ');
  return `
  <div class="hpwrap">
    <div class="hp-label"><b>${esc(label)}</b><span class="hp-num">❤ ${Math.max(0, side.hp)} / ${side.maxHp}</span>${statuses ? `<span class="status">${statuses}</span>` : ''}</div>
    <div class="hpbar"><div class="hpfill${low}" style="width:${pct}%"></div></div>
  </div>`;
}

function trayHtml(side, who) {
  const slots = [0, 1, 2].map((i) => {
    const inst = side.tray[i];
    return inst
      ? `<div class="tray-slot filled" title="${esc(inst.def.name)}">${esc(effectText(faceEffect(inst)))}</div>`
      : '<div class="tray-slot">·</div>';
  }).join('');
  return `<div class="tray"><span class="tray-label">↩ ${who} return tray</span><div class="tray-slots">${slots}</div></div>`;
}

// The centre-stage hero: a card mid-flip, both faces, who gets what.
export function heroFlipHtml(def) {
  const front = { def, face: 'f' };
  const back = { def, face: 'b' };
  return `
  <div class="hero-flip">
    <div class="hero-side"><div class="hero-caption you">YOU PLAY ${def.front.amt}</div>${cardHtml(front, { hero: true })}</div>
    <div class="hero-arrow">➜<span>flips into<br>their hand!</span></div>
    <div class="hero-side"><div class="hero-caption them">THEY GET ${def.back.amt}</div>${cardHtml(back, { hero: true })}</div>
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
      <div>🃏 <b>Play</b> with mouse or keys <b>1–7</b>. Energy ⚡ refills each turn.</div>
      <div>↩ Played cards land in the <b>return tray</b> (3 slots — overflow is discarded!).</div>
      <div>●▲■◆ Chain the same <b>suit</b> for +2 damage per link. 🔏 <b>Seal</b> cards never return.</div>
      <div>👀 Your rival's next card is <b>face-up</b> — read it, counter it. <b>Space</b> ends turn, <b>M</b> mutes.</div>
    </div>
    <div class="ladder">${ladder}</div>
    <button class="big-btn" data-action="start">▶ START DUEL — beat all 3 rivals</button>
    <div class="seed-line">seed ${run.seed} · draft a new card + heal ❤8 after each win</div>
  </section>`;
}

export function renderDuel(run) {
  const duel = run.duel;
  const { player, enemy, rival } = duel;
  const enemyHand = enemy.hand.map((inst) => cardHtml(inst, { small: true })).join('');
  const intent = duel.intent
    ? `<div class="intent">👀 ${esc(rival.name)} will play <b>${esc(effectText(faceEffect(duel.intent)))}</b> — ${esc(duel.intent.def.name)}</div>`
    : '<div class="intent">👀 No intent — they are out of plays.</div>';
  const chainPips = [1, 2, 3, 4].map((n) =>
    `<span class="pip${duel.chain >= n ? ' pip-on' : ''}"></span>`).join('');
  const chainSuit = duel.chainSuit ? SUITS[duel.chainSuit] : null;
  const last = duel.lastPlayed;
  const centre = duel.showHero
    ? heroFlipHtml(cardById('heavy-parcel'))
    : last
    ? `<div class="last-played"><div class="hero-caption ${last.by === 'player' ? 'you' : 'them'}">${last.by === 'player' ? 'YOU PLAYED' : `${esc(rival.name.toUpperCase())} PLAYED`}${last.bonus ? ` · CHAIN +${last.bonus}` : ''}</div>${cardHtml({ def: last.def, face: last.face }, { hero: true })}</div>`
    : `<div class="centre-hint">Play a card —<br>then watch it<br><b>come back.</b> ↩</div>`;
  const hand = player.hand.map((inst, i) => cardHtml(inst, {
    index: i, key: i + 1,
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
      ${trayHtml(enemy, 'their')}
    </div>
    ${intent}
    <div class="centre-row">
      <div class="chain-box">
        <div class="chain-label">ROUTE CHAIN ${chainSuit ? `<span style="color:${chainSuit.color}">${chainSuit.shape} ${chainSuit.name}</span>` : ''}</div>
        <div class="chain-pips">${chainPips}</div>
        <div class="chain-note">same suit again = +2 ⚔</div>
        <div class="log">${log}</div>
      </div>
      ${centre}
      <div class="centre-side">
        ${trayHtml(player, 'your')}
        <div class="deck-counts">✉ deck ${player.deck.length} · 🗑 ${player.discard.length}<br>their deck ${enemy.deck.length} · 🗑 ${enemy.discard.length}</div>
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
  return `
  <section class="screen end-screen ${won ? 'end-win' : 'end-lose'}">
    <div class="stamp-badge">${won ? '🏆 ALL RIVALS DELIVERED' : '📭 UNDELIVERABLE'}</div>
    <h1 class="screen-title ${won ? 'win-title' : 'lose-title'}">${won ? 'RETURNED<br>WITH HONOURS!' : 'RETURN TO<br>SENDER…'}</h1>
    <p class="tagline">${won
      ? `Mabel, Postmaster Venn and The Undeliverable — all stamped and sent home.<br>The sorting office is yours. ❤ ${Math.max(0, run.duel.player.hp)} left.`
      : `${esc(rival.name)} flips your last card back at you. ${esc(rival.taunt)}<br>You reached rival ${run.rivalIdx + 1} of 3.`}</p>
    ${heroFlipHtml(run.duel.lastPlayed?.def ?? run.draft[0] ?? { name: 'Heavy Parcel', suit: 'parcel', cost: 2, seal: false, front: { kind: 'dmg', amt: 11 }, back: { kind: 'dmg', amt: 8 } })}
    <button class="big-btn" data-action="restart">↩ PLAY AGAIN — new seed</button>
    <div class="seed-line">seed ${run.seed} · wins ${run.wins} · deck ${run.collection.length} cards</div>
  </section>`;
}
