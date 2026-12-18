// return-stamps-relics.js — return stamps and the relics they buy.
// A card that flips back into YOUR hand stamps one seal. Bank three seals
// and, between rivals, you draft one of three relics for the rest of the run.

export const STAMPS_PER_RELIC = 3;

export const RELICS = [
  { id: 'brass-posthorn', icon: '📯', name: 'Brass Posthorn',
    text: 'Start every duel with ⚡4 energy instead of 3.', detail: 'A bigger opening turn.' },
  { id: 'route-atlas', icon: '🗺', name: 'Route Atlas',
    text: 'Route chains hit for +3 ⚔ per link instead of +2.', detail: 'Same suit back-to-back finishes duels.' },
  { id: 'iron-tray', icon: '🗄', name: 'Iron Return Tray',
    text: 'Your return tray holds 4 cards instead of 3.', detail: 'More of their mail survives into your hand.' },
  { id: 'padded-envelope', icon: '✉', name: 'Padded Envelope',
    text: 'Start every duel behind 🛡8 shield.', detail: 'Eat their face-up intent for free.' },
  { id: 'wax-crown', icon: '👑', name: 'Wax Crown',
    text: 'Your 🔏 seal cards resolve +3 stronger.', detail: 'Seals never return — now they hit harder too.' },
  { id: 'venom-ink', icon: '🖋', name: 'Venom Inkwell',
    text: 'Your ☠ venom effects apply +2 extra venom.', detail: 'Poison Pen and Dead Letter melt big HP bars.' },
];

export const relicById = (id) => RELICS.find((r) => r.id === id);
export const hasRelic = (run, id) => run.relics.includes(id);

// How the compact seal row reads: filled pips, empty pips, banked extras.
export function stampPips(run) {
  const filled = Math.min(STAMPS_PER_RELIC, run.stamps);
  return {
    filled,
    empty: STAMPS_PER_RELIC - filled,
    banked: Math.max(0, run.stamps - STAMPS_PER_RELIC),
    ready: run.stamps >= STAMPS_PER_RELIC,
  };
}

// Offer three distinct relics the player does not own yet (seeded shuffle).
export function offerRelics(run, shuffle) {
  return shuffle(RELICS.filter((r) => !hasRelic(run, r.id)), run.rng).slice(0, 3);
}
