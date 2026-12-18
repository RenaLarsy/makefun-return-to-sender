// live-intent-preview.js — what happens if you play this card right now?
// Hovering (or arrow-selecting) a card recomputes the rival's face-up intent
// with your card flipped into their tray, scored exactly as their AI scores
// it. The counterplay is printed before you commit: YOU PLAY x, THEY GET y.

import { effectText } from './cards.js';
import { faceEffect, otherEffect, scoreForEnemy, trayMax } from './engine.js';

export function previewPlay(run, index) {
  const duel = run.duel;
  const inst = duel?.player.hand[index];
  if (!inst) return null;
  const flipped = { def: inst.def, face: inst.face === 'f' ? 'b' : 'f' };
  const theyGet = inst.def.seal ? null : otherEffect(inst);
  const candidates = [...duel.enemy.hand, ...(theyGet ? [flipped] : [])]
    .filter((c) => c.def.cost <= 3)
    .sort((a, b) => scoreForEnemy(run, b) - scoreForEnemy(run, a));
  const nextIntent = candidates[0] ?? null;
  return {
    inst,
    youGet: faceEffect(inst),
    theyGet,
    trayOverflow: Boolean(theyGet) && duel.enemy.tray.length >= trayMax(run, 'enemy'),
    nextIntent,
    intentIsYourCard: nextIntent === flipped,
  };
}

// One short banner line — big effects, no fine print.
export function previewBanner(run, preview) {
  if (!preview) return '';
  const rival = run.duel.rival.name;
  const { inst, youGet, theyGet, nextIntent, intentIsYourCard, trayOverflow } = preview;
  const gift = theyGet
    ? `➜ <b>${rival} gets ${effectText(theyGet)}</b>${trayOverflow ? ' (tray full — oldest discarded!)' : ''}`
    : '➜ <b>SEALED — never returns</b>';
  const intent = nextIntent
    ? ` · next intent <b>${effectText(faceEffect(nextIntent))}</b>${intentIsYourCard ? ' — your own card!' : ''}`
    : '';
  return `YOU PLAY <b>${effectText(youGet)}</b> ${inst.def.name} ${gift}${intent}`;
}
