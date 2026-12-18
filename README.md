# RETURN TO SENDER — boomerang card duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Every card you play **flips into your rival's hand**. Its bright front face is
your effect; its dark return face is what it does for *them*. Play the
⚔11 Heavy Parcel and Mabel gets an ⚔8 back — unless her 3-slot return tray
overflows, or you play a 🔏 seal card that never returns.

- **⬤ RETURN STAMPS + route relics** — every card that flips *back to you*
  stamps a big route seal on the table. Bank **3 seals** and, between rivals,
  draft **1 of 3 route relics** (📯 Brass Posthorn, 🗺 Route Atlas, 🗄 Iron
  Return Tray, ✉ Padded Envelope, 👑 Wax Crown, 🖋 Venom Inkwell) that bend
  the rules for the rest of the run. Feeding your rival is how you build.
- **Live intent preview** — hover or ←/→-select a card and the banner answers
  before you commit: *YOU PLAY ⚔11 ➜ Mabel GETS ⚔8 · intent becomes …*,
  recomputed with your card in their tray. Their next play is always face-up.
- **3-rival ladder** — Mabel, Postmaster Venn, The Undeliverable; relic draft,
  1-of-3 card draft and heal ❤8 between duels; win and loss screens with the
  stamped ladder, final HP, seals and relics.
- **Route chains** — same suit back-to-back (● Stamp ▲ Parcel ■ Route
  ◆ Express, colour *and* shape) adds +2 damage per link.
- **24 two-faced cards** — damage, shield, heal, venom, thorns, draw,
  energy, and seals that break the boomerang.
- Seeded duels (`?seed=`), daily seed by default, keyboard 1–7 / ←→ + Enter /
  Space / M plus mouse, synthesized WebAudio sounds, no network, no build step.

## Run

```sh
node serve.ts          # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Static files under `game/` (`index.html`, `style.css`, `src/cards.js`,
`src/engine.js`, `src/return-stamps-relics.js`, `src/live-intent-preview.js`,
`src/render.js`, `src/audio.js`, `src/main.js`); screenshot poses via
`?shot=table|title|relic|win|lose`.

MIT licensed.
