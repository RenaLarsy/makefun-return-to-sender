// live-intent-preview.js — hover or arrow-select a card and the table answers
// before you commit: YOU PLAY x ➜ THEY GET y, and the rival's face-up intent
// recomputes live with your card added to their return tray. No guessing
// what you are arming them with — the counterplay is printed on the banner.

import { effectText } from './cards.js';
import { faceEffect, otherEffect, scoreForEnemy } from './engine.js';

// What happens if the player plays hand[index] right now?
export function previewPlay(run, index) {
  const duel = run.duel;
  const inst = duel?.player.hand[index];
  if (!inst) return null;
  const youGet = faceEffect(inst);
  const theyGet = inst.def.seal ? null : otherEffect(inst);
  // Their next intent if this card lands in their tray: their current hand
  // plus the flipped card, scored exactly the way the AI scores its plays.
  const flipped = { def: inst.def, face: inst.face === 'f' ? 'b' : 'f' };
  const candidates = [...duel.enemy.hand, ...(theyGet ? [flipped] : [])]
    .filter((c) => c.def.cost <= 3)
    .sort((a, b) => scoreForEnemy(run, b) - scoreForEnemy(run, a));
  const nextIntent = candidates[0] ?? null;
  return {
    inst,
    youGet,
    theyGet,
    affordable: inst.def.cost <= duel.player.energy,
    trayOverflow: Boolean(theyGet) && duel.enemy.tray.length >= 3,
    nextIntent,
    intentIsYourCard: nextIntent === flipped,
    // A card coming back to you next enemy turn stamps a route seal.
    stampNote: 'cards they flip back to you stamp ⬤ route seals',
  };
}

export function previewBanner(run, preview) {
  const rival = run.duel.rival.name;
  if (!preview) return '';
  const { inst, youGet, theyGet, nextIntent, intentIsYourCard, trayOverflow } = preview;
  const gift = theyGet
    ? `➜ <b>${rival} GETS ${effectText(theyGet)}</b>${trayOverflow ? ' (tray overflows — oldest discarded!)' : ''}`
    : '➜ <b>SEALED — never returns</b>';
  const intent = nextIntent
    ? ` · intent becomes <b>${effectText(faceEffect(nextIntent))} ${nextIntent.def.name}</b>${intentIsYourCard ? ' — your own card!' : ''}`
    : ' · no intent left';
  return `YOU PLAY <b>${effectText(youGet)} ${inst.def.name}</b> ${gift}${intent}`;
}
