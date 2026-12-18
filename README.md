# RETURN TO SENDER — a boomerang card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Every card you play flips over and lands in your opponent's hand.**
Your strongest attack is the weapon you just lent them.

A complete card game in static files — no build step, no network, no assets:
every card is DOM/CSS, every sound is a WebAudio oscillator.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. `?seed=anything` fixes the
shuffle; the title screen also offers a daily seed.
Mouse: click a card. Keys: `1`–`7` play, `Space` end turn, `M` mute.

## The one rule

Each card has **two faces**. The front is what it does for whoever plays it.
The dark strip at the bottom — *↩ returns as ⚔ 8* — is what it does when it
boomerangs into the other duellist's hand and **they** play it next, flipping
back again. Big fronts carry nasty backs, so every play is a loan:

- **Parcel Haymaker** deals 11 — then returns as Deal 8 for them.
- **True Boomerang** deals 9 — and returns as *Heal 5*. Kind backs are a weapon too.
- **Wax Seal** 🔒 never returns at all. Seal what must not come back.
- Fill their 3-slot return tray and the next card you play is discarded instead.

## Depth around the flip

- **Suits by shape + colour:** ▲ PEAK strike · ● BUBBLE shield · ◆ PRISM tricks · ■ CRATE mend.
- **Route chains:** same suit back-to-back boosts the numbers (+2, then +4);
  three different suits in a turn claim the **FULL ROUTE** (+1 ✦, draw 1).
- **Readable opponent:** their hand is face-up and their **intent** is announced
  before you commit — shield the ⚔ 9, race the heal, or seal your best returns.
- **Three-rival route:** Mabel the Sorter (draws extra), Captain Kite
  (starts shielded), The Night Postmaster (seals your returns, venom ink).
  Draft 1 of 3 cards and heal 12 after each win; win and loss letters close the run.
- Venom, thorns, shred, draw and energy combine across both faces of 25 cards.

## Layout

- `game/index.html` + `game/style.css` — the sorting-office table
- `game/src/cards.js` — every card, both faces, suit definitions
- `game/src/state.js` — duel engine: return trays, chains, intent AI, ladder, drafts
- `game/src/render.js` — title, duel table, draft, win/loss screens
- `game/src/audio.js` — oscillator post-office sounds
- `game/src/main.js` — input, seeds, screenshot poses (`?shot=play|title|win|lose`)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)
- `screenshots/` — the table, the title, the win letter, the loss letter
