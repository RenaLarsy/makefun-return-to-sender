# RETURN TO SENDER — boomerang card duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/RenaLarsy/makefun-return-to-sender/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Every card you play **flips into your rival's hand**. Its bright front face is
your effect; its dark return face is what it does for *them*. Play the
⚔11 Heavy Parcel and Mabel gets an ⚔8 back — unless her 3-slot return tray
overflows, or you play a 🔏 seal card that never returns.

- **3-rival ladder** — Mabel, Postmaster Venn, The Undeliverable; draft
  1-of-3 cards and heal ❤8 between duels.
- **Face-up intent** — your rival's next card is shown, so every hand is a
  decision you can read and counter.
- **Route chains** — same suit back-to-back (● Stamp ▲ Parcel ■ Route
  ◆ Express) adds +2 damage per link.
- **24 two-faced cards** — damage, shield, heal, venom, thorns, draw,
  energy, and seals that break the boomerang.
- Seeded duels (`?seed=`), daily seed by default, keyboard 1–7 / Space / M
  plus mouse, synthesized WebAudio sounds, no network, no build step.

## Run

```sh
node serve.ts          # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Static files under `game/` (`index.html`, `style.css`, `src/cards.js`,
`src/engine.js`, `src/render.js`, `src/audio.js`, `src/main.js`); screenshot
poses via `?shot=table|title|win|lose`.

MIT licensed.
