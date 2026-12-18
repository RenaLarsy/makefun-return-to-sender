// render.js — draws every screen as DOM: title, the sorting-table duel,
// the draft, and the win / loss letters. Cards are big, suits are shape +
// colour, and the return strip on every card is impossible to miss.

import { SUITS, byId, fxLine, fxWords } from "./cards.js";
import { RIVALS, foeIntent, lendWarning } from "./state.js";

const esc = s => String(s).replace(/[&<>"]/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function hpBar(hp, max, cls) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span>♥ ${Math.max(0, hp)} / ${max}</span></div>`;
}

function statusPills(who) {
  const pills = [];
  if (who.block)  pills.push(`<span class="pill block">🛡 ${who.block} block</span>`);
  if (who.venom)  pills.push(`<span class="pill venom">☠ venom ${who.venom}</span>`);
  if (who.thorns) pills.push(`<span class="pill thorns">✿ thorns ${who.thorns}</span>`);
  return pills.join(" ");
}

// One full-size card. `face` decides which effect is "live" (big) and which
// is the return strip (small, dark) — the flip is the game, so it is loud.
export function cardHtml(cardInst, opts = {}) {
  const card = cardInst.card ?? byId[cardInst.id];
  const suit = SUITS[card.suit];
  const live = cardInst.face === "back" ? card.back : card.front;
  const other = cardInst.face === "back" ? card.front : card.back;
  const warn = opts.warn ? lendWarning(cardInst) : "";
  const classes = ["card", opts.mini ? "mini" : "", opts.playable ? "playable" : "",
                   opts.dim ? "dim" : "", cardInst.face === "back" ? "flipped" : ""].join(" ");
  return `<article class="${classes}" style="--suit:${suit.color};--soft:${suit.soft}"
      ${opts.action ? `data-action="${opts.action}" data-uid="${cardInst.uid}"` : ""}
      title="${esc(card.flavor)}">
    <header><span class="cost">${card.cost}✦</span>
      <span class="suitname">${suit.glyph} ${suit.name}</span>
      ${opts.key ? `<span class="key">${opts.key}</span>` : ""}</header>
    <div class="glyph">${suit.glyph}</div>
    <h3>${esc(card.name)}</h3>
    <p class="fx">${fxWords(live)}</p>
    ${cardInst.face === "back" ? `<p class="returned">↩ RETURNED — playing its back</p>` : ""}
    <footer class="returnstrip">↩ returns as&nbsp;<b>${fxLine(other)}</b></footer>
    ${warn ? `<p class="warn">${warn}</p>` : ""}
  </article>`;
}

function trayHtml(title, incoming, cls) {
  const slots = [0, 1, 2].map(i => incoming[i]
    ? `<div class="traycard">${cardHtml(incoming[i], { mini: true })}</div>`
    : `<div class="trayempty">empty<br>slot</div>`).join("");
  return `<section class="tray ${cls}"><h4>${title}</h4><div class="trayslots">${slots}</div></section>`;
}

function ladderHtml(run) {
  return `<div class="ladder">${RIVALS.map((r, i) => `
    <span class="rung ${i < run.rivalIdx || run.screen === "won" ? "done" : i === run.rivalIdx ? "now" : ""}">
      ${r.face} ${esc(r.name.split(" ").slice(-1)[0])} ♥${r.hp}</span>`).join('<span class="arrow">➜</span>')}
  </div>`;
}

export function titleHtml(run) {
  const example = { id: "haymaker", face: "front", uid: 0, card: byId.haymaker };
  const exampleBack = { id: "haymaker", face: "back", uid: 0, card: byId.haymaker };
  return `<main class="screen title">
    <div class="airmail"></div>
    <section class="titleleft">
      <p class="kicker">✉ A BOOMERANG CARD DUEL ✉</p>
      <h1>RETURN<br>TO SENDER</h1>
      <p class="tagline">Every card you play <b>flips over</b> and lands in your
      opponent's hand. Your strongest attack is the weapon you just lent them.</p>
      <ol class="howto">
        <li><b>1 · PLAY</b> — spend ✦, chain same-suit cards for ROUTE bonuses.</li>
        <li><b>2 · IT RETURNS ↩</b> — the dark strip is what it does for <i>them</i>.</li>
        <li><b>3 · READ &amp; COUNTER</b> — their hand and intent are face-up. Seal 🔒 what must never come back.</li>
      </ol>
      <div class="titlebtns">
        <button class="bigbtn" data-action="start">▶ &nbsp;START THE ROUTE&nbsp; <kbd>Enter</kbd></button>
        <button class="ghostbtn" data-action="daily">📅 Daily seed</button>
        <button class="ghostbtn" data-action="mute">🔊 Sound</button>
      </div>
      <p class="keys">Mouse: click a card · Keys: <kbd>1</kbd>–<kbd>7</kbd> play · <kbd>Space</kbd> end turn · <kbd>M</kbd> mute</p>
    </section>
    <section class="titleright">
      <div class="flipdemo">
        ${cardHtml(example)}
        <div class="fliparrow">play it<br><span>↩ FLIPS ↩</span><br>they get…</div>
        ${cardHtml(exampleBack)}
      </div>
      <h2 class="laddertitle">THE ROUTE — 3 RIVALS, draft a card after each win</h2>
      ${RIVALS.map((r, i) => `<div class="rivalrow" style="--suit:${r.color}">
        <span class="face">${r.face}</span>
        <div><b>${i + 1}. ${esc(r.name)}</b> <span class="rivalhp">♥ ${r.hp}</span>
        <br><small>${esc(r.title)} — ${esc(r.rule)}</small></div></div>`).join("")}
      <p class="seedline">Seed: <b>${esc(run.seed)}</b> · suits ▲ PEAK ⚔ &nbsp;● BUBBLE 🛡 &nbsp;◆ PRISM ✦ &nbsp;■ CRATE ✚</p>
    </section>
  </main>`;
}

export function duelHtml(run, ui) {
  const d = run.duel, intent = foeIntent(run);
  const t = intent.totals;
  const intentBits = [
    t.dmg ? `⚔ ${t.dmg} damage` : "", t.block ? `🛡 ${t.block} block` : "",
    t.heal ? `✚ ${t.heal} heal` : "", t.venom ? `☠ ${t.venom} venom` : "",
  ].filter(Boolean).join(" · ") || "holding back…";
  const chain = d.chainLen >= 2
    ? `<span class="chainlive">${SUITS[d.chainSuit].glyph} ROUTE CHAIN ×${d.chainLen} — next ${SUITS[d.chainSuit].name} is boosted!</span>`
    : `<span>Chain same-suit cards (▲▲) for +2/+4 · 3 suits = FULL ROUTE</span>`;

  return `<main class="screen duel">
    <header class="topbar">
      <span class="logo">✉ RETURN TO SENDER</span>
      ${ladderHtml(run)}
      <span class="turn">Duel ${run.rivalIdx + 1}/3 · Turn ${d.turn}</span>
    </header>

    <section class="foerow">
      <div class="portrait foe" style="--suit:${d.rival.color}">
        <div class="bigface">${d.rival.face}</div>
        <div class="pname">${esc(d.rival.name)}</div>
        ${hpBar(d.foe.hp, d.foe.maxHp, "foe")}
        <div class="pills">${statusPills(d.foe)}</div>
      </div>
      <div class="foehandwrap">
        <div class="intent">👁 INTENT — ${esc(d.rival.name.split(" ")[0])} will play: <b>${intentBits}</b>
          <small>(their hand is face-up: counter it, or seal your best returns)</small></div>
        <div class="foehand">${d.foe.hand.map(c =>
          cardHtml(c, { mini: true, dim: !intent.chosen.includes(c) })).join("") ||
          '<p class="emptyhand">— empty hand —</p>'}</div>
      </div>
      <div class="piles">🂠 deck ${d.foe.drawPile.length}<br>♻ discard ${d.foe.discard.length}</div>
    </section>

    <section class="midrow">
      ${trayHtml("↩ RETURNING TO THEM — your played cards, flipped", d.foe.incoming, "tothem")}
      <div class="routebox">
        <div class="suitroute">${Object.entries(SUITS).map(([key, s]) =>
          `<span class="stampdot ${d.suitsThisTurn.has(key) ? "lit" : ""}" style="--suit:${s.color}"
             title="${s.name}">${s.glyph}</span>`).join('<span class="routedash">┄</span>')}
          <small>${d.fullRouteDone ? "FULL ROUTE claimed ✦" : "light 3 suits = FULL ROUTE"}</small></div>
        <div class="routeline">${chain}</div>
        <div class="log">${run.log.slice(0, 4).map(l => `<p>${esc(l)}</p>`).join("")}</div>
        ${ui.floats.map(f => `<div class="float ${f.kind}">${esc(f.text)}</div>`).join("")}
      </div>
      ${trayHtml("↩ RETURNING TO YOU — theirs, flipped", d.you.incoming, "toyou")}
    </section>

    <section class="yourow">
      <div class="portrait you">
        <div class="bigface">📮</div>
        <div class="pname">YOU — POSTMASTER</div>
        ${hpBar(d.you.hp, d.you.maxHp, "you")}
        <div class="pills">${statusPills(d.you)}</div>
        <div class="energy" title="Energy">${"✦".repeat(d.energy)}<span class="spent">${"✦".repeat(Math.max(0, 3 - d.energy))}</span>
          <small>${d.energy} energy</small></div>
        <div class="piles">🂠 deck ${d.you.drawPile.length} · ♻ ${d.you.discard.length}</div>
      </div>
      <div class="yourhand">
        ${d.you.hand.map((c, i) => cardHtml(c, {
          action: "play", key: i + 1, warn: true,
          playable: c.card.cost <= d.energy && d.phase === "player",
          dim: c.card.cost > d.energy,
        })).join("") || '<p class="emptyhand">No cards — end the turn.</p>'}
      </div>
      <button class="endturn" data-action="end" ${d.phase !== "player" ? "disabled" : ""}>
        END TURN ➜<small>Space · they play the intent above</small></button>
    </section>
  </main>`;
}

export function draftHtml(run) {
  const beaten = RIVALS[run.rivalIdx], next = RIVALS[run.rivalIdx + 1];
  return `<main class="screen draft">
    <div class="airmail"></div>
    <h1 class="drafttitle">📬 ${esc(beaten.name)} — DELIVERED!</h1>
    <p class="tagline">You healed <b>✚ 12</b> (now ♥ ${run.player.hp}/${run.player.maxHp}).
    Draft <b>one</b> card into your deck before facing <b>${next.face} ${esc(next.name)}</b> ♥ ${next.hp} — ${esc(next.rule)}</p>
    <div class="draftcards">${run.draft.map((id, i) =>
      cardHtml({ id, face: "front", uid: i, card: byId[id] },
               { action: "draft", key: i + 1, playable: true })).join("")}</div>
    <p class="keys">Click a card or press <kbd>1</kbd>–<kbd>3</kbd> · remember: its dark strip is what your next rival gets.</p>
    ${ladderHtml(run)}
  </main>`;
}

export function endHtml(run, won) {
  const stamps = won ? "★ DELIVERED ★" : "✘ UNDELIVERABLE ✘";
  return `<main class="screen end ${won ? "won" : "lost"}">
    <div class="airmail"></div>
    <div class="stamp">${stamps}</div>
    <h1>${won ? "🏆 ROUTE COMPLETE!" : "💀 RETURNED TO SENDER"}</h1>
    <p class="tagline">${won
      ? "The Night Postmaster stamps your final letter himself. Every card came back — and you were ready for all of them."
      : `${esc(RIVALS[run.rivalIdx].name)} keeps your letters. The trick was never the front of the card — it was the back.`}</p>
    <div class="stats">
      <div><b>${run.wins} / 3</b><span>rivals beaten</span></div>
      <div><b>${run.turns}</b><span>turns</span></div>
      <div><b>${run.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${run.biggestHit}</b><span>biggest hit ⚔</span></div>
      <div><b>${run.player.deckIds.length}</b><span>deck size</span></div>
      <div><b>${esc(run.seed)}</b><span>seed</span></div>
    </div>
    ${ladderHtml(run)}
    <div class="titlebtns">
      <button class="bigbtn" data-action="restart">↻ &nbsp;${won ? "RUN IT AGAIN" : "TRY THE ROUTE AGAIN"}&nbsp; <kbd>Enter</kbd></button>
      <button class="ghostbtn" data-action="daily">📅 Daily seed</button>
    </div>
    <p class="keys">Tip: play your ⚔ Haymaker only when their tray is full, or seal it with 🔒 Wax Seal.</p>
  </main>`;
}

export function render(root, run, ui) {
  root.innerHTML =
    run.screen === "title" ? titleHtml(run) :
    run.screen === "duel" ? duelHtml(run, ui) :
    run.screen === "draft" ? draftHtml(run) :
    endHtml(run, run.screen === "won");
}
