// cards.js — every card in RETURN TO SENDER, and the one rule that defines it:
// a card has TWO faces. The front is what it does for whoever plays it.
// The back ("returns as") is what it does when it boomerangs into the other
// duellist's hand and THEY play it next. Big fronts usually carry nasty backs,
// so your best play is also the weapon you hand your opponent.

export const SUITS = {
  peak:   { name: "PEAK",   glyph: "▲", color: "#e63946", soft: "#ffe3e6", verb: "strike" },
  bubble: { name: "BUBBLE", glyph: "●", color: "#1d7fd1", soft: "#d9efff", verb: "shield" },
  prism:  { name: "PRISM",  glyph: "◆", color: "#7b3fd4", soft: "#ecdefe", verb: "trick" },
  crate:  { name: "CRATE",  glyph: "■", color: "#e08a00", soft: "#ffedcb", verb: "mend" },
};

// fx keys: dmg (to foe), block (shield), heal, draw, energy, seal (stop a return),
// shred (remove foe block), venom (poison ticks), thorns (reflect next hit)
export const CARDS = [
  // ---- PEAK: honest violence, dangerous to lend out ----
  { id:"jab",      suit:"peak",   cost:1, name:"Paper Jab",       front:{dmg:5},            back:{dmg:3},
    flavor:"A memo, folded sharp." },
  { id:"haymaker", suit:"peak",   cost:2, name:"Parcel Haymaker", front:{dmg:11},           back:{dmg:8},
    flavor:"FRAGILE. Handle with malice." },
  { id:"anvil",    suit:"peak",   cost:3, name:"Anvil Postage",   front:{dmg:17},           back:{dmg:13},
    flavor:"Delivery guaranteed. Survival isn't." },
  { id:"shredder", suit:"peak",   cost:1, name:"Shredder Stamp",  front:{dmg:3,shred:8},    back:{dmg:2,shred:4},
    flavor:"It eats shields for breakfast." },
  { id:"double",   suit:"peak",   cost:2, name:"Double Delivery", front:{dmg:6,draw:1},     back:{dmg:4},
    flavor:"Two parcels. One address. Yours." },
  { id:"venom",    suit:"peak",   cost:1, name:"Ink of Regret",   front:{dmg:2,venom:3},    back:{venom:2},
    flavor:"Sign here. And here. Forever." },

  // ---- BUBBLE: shields whose backs mostly help whoever holds them ----
  { id:"wrap",     suit:"bubble", cost:1, name:"Bubble Wrap",     front:{block:7},          back:{block:5},
    flavor:"Pop. Pop. Pop. Safe." },
  { id:"dome",     suit:"bubble", cost:2, name:"Glass Dome",      front:{block:13},         back:{block:9},
    flavor:"Do not tap on the duellist." },
  { id:"mirror",   suit:"bubble", cost:2, name:"Mirror Envelope", front:{block:6,thorns:6}, back:{block:4,thorns:3},
    flavor:"Return to sender, with interest." },
  { id:"parry",    suit:"bubble", cost:0, name:"Quick Parry",     front:{block:4},          back:{block:3},
    flavor:"Not today, postman." },
  { id:"seal",     suit:"bubble", cost:1, name:"Wax Seal",        front:{block:4,seal:1},   back:{block:4},
    flavor:"Sealed cards never come back. Yours won't." },

  // ---- PRISM: tricks, draw, energy — backs that feed the foe's engine ----
  { id:"peek",     suit:"prism",  cost:0, name:"Peek & Pilfer",   front:{draw:2},           back:{draw:1},
    flavor:"You saw nothing. Twice." },
  { id:"reroute",  suit:"prism",  cost:1, name:"Reroute!",        front:{dmg:4,draw:1},     back:{draw:2},
    flavor:"Wrong address. Right result." },
  { id:"express",  suit:"prism",  cost:1, name:"Express Lane",    front:{energy:2},         back:{energy:1},
    flavor:"Skip the queue. Skip the mercy." },
  { id:"prismhit", suit:"prism",  cost:2, name:"Prism Bolt",      front:{dmg:8,energy:1},   back:{dmg:5,energy:1},
    flavor:"It splits light and arguments." },
  { id:"forgery",  suit:"prism",  cost:1, name:"Perfect Forgery", front:{draw:1,energy:1},  back:{draw:1},
    flavor:"Your signature, but better." },

  // ---- CRATE: mending and bulk; kind backs make them safe to play ----
  { id:"snack",    suit:"crate",  cost:1, name:"Break-Room Snack",front:{heal:6},           back:{heal:4},
    flavor:"Morale, in biscuit form." },
  { id:"feast",    suit:"crate",  cost:2, name:"Crate of Feasts", front:{heal:11},          back:{heal:8},
    flavor:"Packed with love and gravy." },
  { id:"bulk",     suit:"crate",  cost:1, name:"Bulk & Bounce",   front:{block:5,heal:3},   back:{block:3,heal:2},
    flavor:"Heavy is a kind of armour." },
  { id:"thump",    suit:"crate",  cost:2, name:"Crate Thump",     front:{dmg:7,block:5},    back:{dmg:5,block:3},
    flavor:"Dropped from a great height, politely." },
  { id:"gift",     suit:"crate",  cost:0, name:"Gift Receipt",    front:{heal:3,draw:1},    back:{heal:3},
    flavor:"No questions. No returns. Well—one return." },

  // ---- draft-only specials: the run's rewards ----
  { id:"boomerang",suit:"prism",  cost:2, name:"True Boomerang",  front:{dmg:9},            back:{heal:5}, rare:true,
    flavor:"It comes back kind. That's the trick." },
  { id:"blackseal",suit:"bubble", cost:2, name:"Black Seal",      front:{dmg:6,seal:1,block:6}, back:{block:6}, rare:true,
    flavor:"This letter will never be read again." },
  { id:"avalanche",suit:"peak",   cost:3, name:"Avalanche Mail",  front:{dmg:14,draw:1},    back:{dmg:6}, rare:true,
    flavor:"The whole mountain, postage due." },
  { id:"phoenix",  suit:"crate",  cost:2, name:"Phoenix Parcel",  front:{heal:8,dmg:6},     back:{heal:8}, rare:true,
    flavor:"Burns. Delivers. Burns again." },
];

export const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));

// The starting deck: 12 cards, every suit twice-plus, so Route chains are live
// from turn one and the player learns the return rule on safe cards first.
export const STARTER_DECK = [
  "jab","jab","shredder","double","haymaker",
  "wrap","wrap","parry","seal",
  "peek","reroute","express",
  "snack","bulk","gift",
];

export const DRAFT_POOL = CARDS.filter(c => c.rare || c.cost >= 2).map(c => c.id);

// One line a player can read at thumbnail size: "⚔ 11 · 🛡 5 · ↩ ⚔ 8"
export function fxLine(fx) {
  const bits = [];
  if (fx.dmg)    bits.push(`⚔ ${fx.dmg}`);
  if (fx.block)  bits.push(`🛡 ${fx.block}`);
  if (fx.heal)   bits.push(`✚ ${fx.heal}`);
  if (fx.draw)   bits.push(`🂠 +${fx.draw}`);
  if (fx.energy) bits.push(`✦ +${fx.energy}`);
  if (fx.shred)  bits.push(`✂ ${fx.shred}`);
  if (fx.venom)  bits.push(`☠ ${fx.venom}`);
  if (fx.thorns) bits.push(`✿ ${fx.thorns}`);
  if (fx.seal)   bits.push(`🔒 SEAL`);
  return bits.join("  ") || "—";
}

export function fxWords(fx) {
  const bits = [];
  if (fx.dmg)    bits.push(`Deal ${fx.dmg}`);
  if (fx.block)  bits.push(`Block ${fx.block}`);
  if (fx.heal)   bits.push(`Heal ${fx.heal}`);
  if (fx.draw)   bits.push(`Draw ${fx.draw}`);
  if (fx.energy) bits.push(`+${fx.energy} ✦`);
  if (fx.shred)  bits.push(`Shred ${fx.shred} block`);
  if (fx.venom)  bits.push(`Venom ${fx.venom}`);
  if (fx.thorns) bits.push(`Thorns ${fx.thorns}`);
  if (fx.seal)   bits.push(`Seal: this card never returns`);
  return bits.join(" · ");
}

// How dangerous is this card's BACK if the foe gets it? The AI and the
// "danger" ribbon on the player's hand both read this one number.
export function backDanger(card) {
  const b = card.back;
  return (b.dmg||0) * 1.2 + (b.venom||0) * 2 + (b.draw||0) * 2.5 +
         (b.energy||0) * 2 + (b.block||0) * 0.5 + (b.heal||0) * 0.7 +
         (b.shred||0) * 0.6 + (b.thorns||0) * 0.8;
}
