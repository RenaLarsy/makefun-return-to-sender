// cards.js — the deck and the rivals.
// Every card is two-faced: the bright FRONT is the effect for whoever plays
// it, the dark RETURN face is what it does for the other side after it flips
// into their hand. SEAL cards are the exception — they never return.
// Suits differ by colour AND shape, so they read at any size.

export const SUITS = {
  stamp:   { name: 'STAMP',   shape: '●', color: '#d92b1f', soft: '#ffe0da' },
  parcel:  { name: 'PARCEL',  shape: '▲', color: '#dd7a06', soft: '#ffedd2' },
  route:   { name: 'ROUTE',   shape: '■', color: '#0b8584', soft: '#d3f0ef' },
  express: { name: 'EXPRESS', shape: '◆', color: '#7030d6', soft: '#e9dcff' },
};

const ICONS = { dmg: '⚔', shield: '🛡', heal: '✚', venom: '☠', thorns: '✦', draw: '✉', energy: '⚡' };
const WORDS = { dmg: 'damage', shield: 'shield', heal: 'heal', venom: 'venom', thorns: 'thorns', draw: 'draw', energy: 'energy' };

export const effectIcon = (eff) => ICONS[eff.kind];
export const effectWord = (eff) => WORDS[eff.kind];
export const effectText = (eff) => `${ICONS[eff.kind]} ${eff.amt} ${WORDS[eff.kind]}`;

// id, name, suit, energy cost, front [kind, amount], return [kind, amount], seal?
const RAW = [
  ['heavy-parcel', 'Heavy Parcel', 'parcel', 2, ['dmg', 11], ['dmg', 8]],
  ['first-class', 'First Class', 'express', 2, ['dmg', 9], ['draw', 2]],
  ['rubber-stamp', 'Rubber Stamp', 'stamp', 1, ['dmg', 6], ['shield', 5]],
  ['fragile', 'FRAGILE!', 'parcel', 1, ['dmg', 7], ['dmg', 4]],
  ['signed-for', 'Signed For', 'stamp', 2, ['shield', 12], ['heal', 6]],
  ['bubble-wrap', 'Bubble Wrap', 'parcel', 1, ['shield', 8], ['shield', 6]],
  ['night-route', 'Night Route', 'route', 1, ['draw', 2], ['draw', 1]],
  ['express-lane', 'Express Lane', 'express', 0, ['energy', 1], ['energy', 1]],
  ['poison-pen', 'Poison Pen', 'stamp', 2, ['venom', 4], ['venom', 3]],
  ['barbed-wire', 'Barbed Wire', 'route', 1, ['thorns', 4], ['thorns', 3]],
  ['care-package', 'Care Package', 'parcel', 2, ['heal', 10], ['heal', 7]],
  ['redirection', 'Redirection', 'route', 1, ['dmg', 5], ['heal', 5]],
  ['airmail', 'Airmail', 'express', 3, ['dmg', 14], ['dmg', 10]],
  ['postage-due', 'Postage Due', 'stamp', 3, ['dmg', 13], ['energy', 2]],
  ['dead-letter', 'Dead Letter', 'route', 2, ['venom', 6], ['dmg', 6]],
  ['insured', 'Fully Insured', 'stamp', 2, ['shield', 9], ['draw', 2]],
  ['sorting-spree', 'Sorting Spree', 'route', 2, ['draw', 3], ['shield', 7]],
  ['overnight', 'Overnight', 'express', 1, ['heal', 7], ['dmg', 5]],
  ['crate-drop', 'Crate Drop', 'parcel', 3, ['dmg', 15], ['shield', 9]],
  ['second-class', 'Second Class', 'stamp', 0, ['dmg', 3], ['dmg', 3]],
  ['wax-seal', 'Wax Seal', 'express', 2, ['dmg', 10], ['dmg', 10], true],
  ['sealed-verdict', 'Sealed Verdict', 'stamp', 3, ['venom', 8], ['venom', 8], true],
  ['final-notice', 'Final Notice', 'express', 2, ['shield', 11], ['shield', 11], true],
  ['no-forwarding', 'No Forwarding', 'route', 1, ['thorns', 6], ['thorns', 6], true],
];

export const CARDS = RAW.map(([id, name, suit, cost, front, back, seal]) => ({
  id, name, suit, cost, seal: Boolean(seal),
  front: { kind: front[0], amt: front[1] },
  back: { kind: back[0], amt: back[1] },
}));

export const cardById = (id) => CARDS.find((c) => c.id === id);

export const STARTER_DECK = [
  'heavy-parcel', 'rubber-stamp', 'fragile', 'bubble-wrap', 'night-route',
  'express-lane', 'redirection', 'second-class', 'signed-for', 'poison-pen',
  'care-package', 'barbed-wire',
];

// The ladder: three postal rivals, each with a face-up deck and a taunt.
export const RIVALS = [
  {
    name: 'Mabel', title: 'Sorting-Office Menace', hp: 34, face: '👵', color: '#d92b1f',
    taunt: '“Wrong address, dear.”',
    deck: ['rubber-stamp', 'fragile', 'bubble-wrap', 'second-class', 'redirection',
      'night-route', 'signed-for', 'care-package', 'heavy-parcel', 'express-lane'],
  },
  {
    name: 'Postmaster Venn', title: 'Keeper of the Undelivered', hp: 46, face: '🧔', color: '#0b8584',
    taunt: '“Everything returns to me.”',
    deck: ['poison-pen', 'dead-letter', 'insured', 'sorting-spree', 'airmail',
      'barbed-wire', 'heavy-parcel', 'overnight', 'signed-for', 'first-class', 'fragile'],
  },
  {
    name: 'The Undeliverable', title: 'No Address. No Mercy.', hp: 58, face: '👻', color: '#7030d6',
    taunt: '“Return… to… sender…”',
    deck: ['crate-drop', 'postage-due', 'airmail', 'dead-letter', 'wax-seal',
      'sealed-verdict', 'final-notice', 'heavy-parcel', 'poison-pen', 'insured', 'first-class'],
  },
];
