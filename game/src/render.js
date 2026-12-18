// render.js — every screen as DOM, one clean 1280×800 stage.
// Title, duel table (both hands face-up, big life totals, live intent,
// hero flip in the centre, compact seal row), relic draft, card draft,
// win and loss. Bright card = your face; dark card = a returned card.

import { RIVALS, SUITS, effectIcon, effectText, effectWord } from './cards.js';
import { faceEffect, otherEffect } from './engine.js';
import { relicById, stampPips } from './return-stamps-relics.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
));

// One card: cost coin, suit shape+name, big effect number, and a dark strip
// naming exactly what the other side gets when it flips to them.
export function cardHtml(inst, opts = {}) {
  const { def } = inst;
  const suit = SUITS[def.suit];
  const eff = faceEffect(inst);
  const other = otherEffect(inst);
  const cls = ['card', inst.face === 'b' ? 'card-dark' : '',
    opts.small ? 'card-small' : '', opts.hero ? 'card-hero' : '',
    opts.playable ? 'card-playable' : '', opts.dim ? 'card-dim' : '',
    opts.selected ? 'card-selected' : ''].filter(Boolean).join(' ');
  const strip = def.seal
    ? '🔏 NO RETURN'
    : `↩ THEY GET <b>${effectIcon(other)} ${other.amt}</b>`;
  return `
  <div class="${cls}" style="--suit:${suit.color};--soft:${suit.soft}"
       ${opts.index !== undefined ? `data-play="${opts.index}" data-hover="${opts.index}" role="button" tabindex="0"` : ''}>
    <div class="card-top">
      <span class="cost" title="energy cost">${def.cost}</span>
      <span class="suit">${suit.shape} ${suit.name}</span>
      ${opts.key ? `<span class="keyhint">${opts.key}</span>` : ''}
    </div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-effect"><span class="eff-icon">${effectIcon(eff)}</span><span class="eff-num">${eff.amt}</span></div>
    <div class="card-word">${effectWord(eff)}${inst.face === 'b' ? ' ↩' : ''}</div>
    <div class="return-strip">${strip}</div>
  </div>`;
}

// Big life total + bar + statuses, readable at thumbnail size.
function lifeHtml(side, label) {
  const pct = Math.max(0, Math.min(100, (side.hp / side.maxHp) * 100));
  const statuses = [
    side.shield > 0 ? `🛡 ${side.shield}` : '',
    side.venom > 0 ? `☠ ${side.venom}` : '',
    side.thorns > 0 ? `✦ ${side.thorns}` : '',
  ].filter(Boolean).join(' ');
  return `
  <div class="life">
    <span class="life-label">${esc(label)}</span>
    <span class="life-num">❤ ${Math.max(0, side.hp)}<small>/${side.maxHp}</small></span>
    ${statuses ? `<span class="life-status">${statuses}</span>` : ''}
    <span class="lifebar"><span class="lifefill${pct <= 30 ? ' life-low' : ''}" style="width:${pct}%"></span></span>
  </div>`;
}

// Return tray as three small slots: what flips into that hand next turn.
function trayHtml(run, side, sideKey, label) {
  const slots = Array.from({ length: sideKey === 'player' && run.relics.includes('iron-tray') ? 4 : 3 }, (_, i) => {
    const inst = side.tray[i];
    return inst
      ? `<span class="tray-slot filled" title="${esc(inst.def.name)}">${effectIcon(faceEffect(inst))} ${faceEffect(inst).amt}</span>`
      : '<span class="tray-slot">·</span>';
  }).join('');
  return `<div class="tray"><span class="tray-label">↩ ${label} tray</span>${slots}</div>`;
}

// Stamps as one compact seal row — never a side panel.
export function sealRowHtml(run) {
  const pips = stampPips(run);
  const seals = '⬤'.repeat(pips.filled) + '○'.repeat(pips.empty);
  const owned = run.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`;
  }).join('');
  return `<div class="seal-row${pips.ready ? ' seal-ready' : ''}">
    <span class="seals">${seals}</span>
    <span class="seal-text">STAMPS ${pips.filled}/3${pips.banked ? ` +${pips.banked}` : ''}${pips.ready ? ' · relic ready!' : ''}</span>
    ${owned}
  </div>`;
}

// The whole game in one picture: your face, an arrow, their face.
export function heroFlipHtml(def, face = 'f') {
  const mine = face === 'f' ? def.front : def.back;
  const theirs = face === 'f' ? def.back : def.front;
  const otherFace = face === 'f' ? 'b' : 'f';
  return `
  <div class="hero-flip">
    <div class="hero-side">
      <div class="hero-caption you">YOU PLAY ${effectIcon(mine)} ${mine.amt}</div>
      ${cardHtml({ def, face }, { hero: true })}
    </div>
    <div class="hero-arrow">➜<span>${def.seal ? 'sealed!<br>never returns' : 'flips into<br>their hand!'}</span></div>
    <div class="hero-side">
      <div class="hero-caption them">${def.seal ? '🔏 NO RETURN' : `THEY GET ${effectIcon(theirs)} ${theirs.amt}`}</div>
      ${cardHtml({ def, face: otherFace }, { hero: true })}
    </div>
  </div>`;
}

function ladderHtml(run, mode) {
  return `<div class="ladder">${RIVALS.map((r, i) => {
    const beaten = mode === 'win' || (mode === 'lose' && i < run.rivalIdx);
    return `
    <div class="rival-chip${beaten ? ' chip-beaten' : ''}" style="--rc:${r.color}">
      <span class="rival-face">${r.face}</span>
      <span><b>${beaten ? '⬤' : `${i + 1}.`} ${esc(r.name)}</b><br>
      <small>${beaten ? 'DELIVERED ✓' : `${esc(r.title)} · ❤ ${r.hp}`}</small></span>
    </div>`;
  }).join('')}</div>`;
}

export function renderTitle(run, heroDef) {
  return `
  <section class="screen title-screen">
    <div class="stamp-badge">✉ BOOMERANG CARD DUEL ✉</div>
    <h1 class="game-title">RETURN TO SENDER</h1>
    <p class="tagline">Every card you play <b>flips into your rival's hand</b> —<br>
    its bright face hits for you, its dark face arms <b>them</b>.</p>
    ${heroFlipHtml(heroDef)}
    ${ladderHtml(run, 'title')}
    <button class="big-btn" data-action="start">▶ START — beat all 3 rivals</button>
    <div class="controls-line">click / 1–7 play · hover or ←→ preview · Space end turn · M mute · seed ${run.seed}</div>
  </section>`;
}

export function renderDuel(run, previewHtml, centreHtml) {
  const duel = run.duel;
  const { player, enemy, rival } = duel;
  const enemyHand = enemy.hand.map((inst) => cardHtml(inst, { small: true })).join('');
  const intent = duel.intent
    ? `👀 ${esc(rival.name)} will play <b>${effectText(faceEffect(duel.intent))}</b> — ${esc(duel.intent.def.name)}`
    : '👀 No intent — they are out of plays.';
  const chainSuit = duel.chainSuit ? SUITS[duel.chainSuit] : null;
  const chain = duel.chain >= 2 && chainSuit
    ? `<span class="chain-chip" style="--suit:${chainSuit.color}">${chainSuit.shape} CHAIN ×${duel.chain} · +${(duel.chain - 1) * (run.relics.includes('route-atlas') ? 3 : 2)} ⚔</span>`
    : '<span class="chain-chip chain-idle">●▲■◆ same suit again = chain +⚔</span>';
  const hand = player.hand.map((inst, i) => cardHtml(inst, {
    index: i, key: i + 1, selected: run.previewOn && run.selected === i,
    playable: duel.phase === 'player' && inst.def.cost <= player.energy,
    dim: duel.phase !== 'player' || inst.def.cost > player.energy,
  })).join('');
  const energy = `<span class="energy-num">⚡ ${player.energy}</span>`;
  const lastLog = run.log[run.log.length - 1] || '';
  return `
  <section class="screen duel-screen">
    <header class="duel-head">
      <span class="duel-title">✉ RETURN TO SENDER</span>
      <span class="duel-meta">Rival ${run.rivalIdx + 1}/3 · Turn ${duel.turn}</span>
      ${chain}
      <button class="mini-btn" data-action="mute">${run.muted ? '🔇 M' : '🔊 M'}</button>
    </header>
    <div class="enemy-row">
      <div class="portrait" style="--rc:${rival.color}">
        <span class="portrait-face">${rival.face}</span>
        <span class="portrait-name">${esc(rival.name)}</span>
        <small>${esc(rival.title)}</small>
      </div>
      <div class="enemy-main">
        ${lifeHtml(enemy, rival.name)}
        <div class="enemy-hand">${enemyHand || '<div class="empty-hand">hand empty</div>'}</div>
      </div>
      ${trayHtml(run, enemy, 'enemy', 'their')}
    </div>
    <div class="intent" id="intent-banner">${previewHtml || intent}</div>
    <div class="centre-row">
      <div class="centre-note">${esc(lastLog)}</div>
      <div id="centre">${centreHtml}</div>
      <div class="centre-note centre-note-right">Hover a card:<br><b>YOU PLAY ➜ THEY GET</b><br>before you commit.</div>
    </div>
    <div class="player-row">
      ${lifeHtml(player, 'YOU')}
      ${sealRowHtml(run)}
      <div class="energy-box" title="energy">${energy}</div>
      ${trayHtml(run, player, 'player', 'your')}
      <button class="end-btn" data-action="end" ${duel.phase !== 'player' ? 'disabled' : ''}>END TURN ⏎</button>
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
    <h1 class="screen-title win-title">ROUTE RELIC DRAFT</h1>
    <p class="tagline">${esc(run.duel.rival.name)} delivered! <b>Choose 1 of 3 relics</b> — then draft a card and heal ❤8.</p>
    <div class="draft-row">${choices}</div>
    <div class="controls-line">keys 1–3 or click · next rival: ${esc(RIVALS[run.rivalIdx + 1]?.name ?? '—')}</div>
  </section>`;
}

export function renderDraft(run) {
  const choices = run.draft.map((def, i) =>
    `<div class="draft-choice" data-draft="${i}" role="button" tabindex="0">${cardHtml({ def, face: 'f' }, { hero: true })}</div>`).join('');
  return `
  <section class="screen draft-screen">
    <h1 class="screen-title win-title">✉ DELIVERED!</h1>
    <p class="tagline">${esc(run.duel.rival.name)} is stamped, sorted and sent home. You heal ❤8 —<br>
    now <b>draft 1 card</b> for the next rival. Mind its dark face…</p>
    <div class="draft-row">${choices}</div>
    <div class="controls-line">keys 1–3 or click · next: ${esc(RIVALS[run.rivalIdx + 1]?.name ?? '—')}</div>
  </section>`;
}

// Win and loss say so in words a thumbnail can read, with the final HP.
export function renderEnd(run, won) {
  const rival = run.duel.rival;
  const finalHp = Math.max(0, run.duel.player.hp);
  return `
  <section class="screen end-screen ${won ? 'end-win' : 'end-lose'}">
    <div class="stamp-badge">${won ? '🏆 ALL 3 RIVALS DELIVERED' : '📭 UNDELIVERABLE'}</div>
    <h1 class="screen-title ${won ? 'win-title' : 'lose-title'}">${won ? 'YOU WIN!' : 'YOU LOSE'}</h1>
    <p class="tagline">${won
      ? 'Returned with honours — Mabel, Postmaster Venn and<br>The Undeliverable, all stamped and sent home.'
      : `${esc(rival.name)} flips your last card back at you. ${esc(rival.taunt)}<br>Every card you play flips into your rival's hand — theirs did too.`}</p>
    <div class="final-score">
      <span>FINAL HP <b>❤ ${finalHp}/${run.playerMaxHp}</b></span>
      <span>RIVALS BEATEN <b>${won ? 3 : run.wins}/3</b></span>
      <span>STAMPS <b>⬤ ${run.stamps}</b></span>
    </div>
    ${ladderHtml(run, won ? 'win' : 'lose')}
    ${sealRowHtml(run)}
    <button class="big-btn" data-action="restart">↩ PLAY AGAIN — new seed</button>
    <div class="controls-line">seed ${run.seed} · deck ${run.collection.length} cards</div>
  </section>`;
}
