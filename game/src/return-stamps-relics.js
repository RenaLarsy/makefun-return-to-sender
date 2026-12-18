// return-stamps-relics.js — RETURN STAMPS: every card that flips back into
// YOUR hand stamps a big route seal on the table. Bank 3 seals and, between
// rivals, you draft 1 of 3 ROUTE RELICS — permanent rule-benders for the rest
// of the run. Feeding your rival a card is now also how you earn your build.

export const STAMPS_PER_RELIC = 3;

export const RELICS = [
  {
    id: 'brass-posthorn', icon: '📯', name: 'Brass Posthorn',
    text: 'Start every duel with ⚡4 energy instead of 3.',
    detail: 'First turn, bigger opening hand of plays.',
  },
  {
    id: 'route-atlas', icon: '🗺', name: 'Route Atlas',
    text: 'Route chains hit for +3 ⚔ per link instead of +2.',
    detail: 'Same suit ●▲■◆ back-to-back becomes a finisher.',
  },
  {
    id: 'iron-tray', icon: '🗄', name: 'Iron Return Tray',
    text: 'Your return tray holds 4 cards instead of 3.',
    detail: 'More of their mail survives to become your hand.',
  },
  {
    id: 'padded-envelope', icon: '✉', name: 'Padded Envelope',
    text: 'Start every duel behind 🛡8 shield.',
    detail: 'Eat their face-up intent for free, once.',
  },
  {
    id: 'wax-crown', icon: '👑', name: 'Wax Crown',
    text: 'Your 🔏 SEAL cards resolve +3 stronger.',
    detail: 'Seals never return — now they also hit like royalty.',
  },
  {
    id: 'venom-ink', icon: '🖋', name: 'Venom Inkwell',
    text: 'Your ☠ venom effects apply +2 extra venom.',
    detail: 'Poison Pen and Dead Letter melt big HP bars.',
  },
];

export const relicById = (id) => RELICS.find((r) => r.id === id);
export const hasRelic = (run, id) => run.relics.includes(id);

// Seals are shown as three huge pips; banked extras stay as a "+n" bank so a
// fourth return before the draft is never wasted.
export function stampPips(run) {
  const filled = Math.min(STAMPS_PER_RELIC, run.stamps);
  return {
    filled,
    empty: STAMPS_PER_RELIC - filled,
    banked: Math.max(0, run.stamps - STAMPS_PER_RELIC),
    ready: run.stamps >= STAMPS_PER_RELIC,
  };
}

// Offer 3 distinct relics the player does not own yet (seeded shuffle).
export function offerRelics(run, shuffle) {
  const pool = RELICS.filter((r) => !hasRelic(run, r.id));
  return shuffle([...pool], run.rng).slice(0, 3);
}
