// The Sport look: a yellow sport player. Keys and switches across the top, the cassette in a dark housing with
// a black cap and a green stripe, then EQ, readout and a cyan tuning panel on the right.
// Upright (HANDOFF "Upright looks"), the cassette stands on its side beside the EQ.
// Styles: styles/look-sport.css. Its moving part is the EQ sliders.
import { el } from '../../components/el.js';
import { createEq } from '../../components/eq.js';
import { turned } from '../../components/turned.js';

// 'Shelf', not 'Tape shelf': the long name pushed Settings off a small phone (Starky, 2026-11-14).
export const SPORT_PARTS = { shelfText: 'Shelf' };

export function createSportLook(p, upright = false) {
  const eq = createEq();


  const bay = el(
    'div',
    { class: 'bay' },
    p.cassette.node,
    el('div', { class: 'cap', 'aria-hidden': 'true' }, el('span', {}, 'SIDE A')),
    el('div', { class: 'stripe-off', 'aria-hidden': 'true' }),
    el('div', { class: 'stripe', 'aria-hidden': 'true' }),
    el('div', { class: 'recess', 'aria-hidden': 'true' }),
  );

  // The BAND key sits beside the big frequency (and the status under it, so it adds no height).
  const readout = el(
    'div',
    { class: 'readout' },
    el('div', { class: 'big-line' }, el('div', { class: 'big-stack' }, el('div', { class: 'big-row' }, p.big, p.unit), p.status), p.band),
    p.line,
  );
  const tuneBox = el('div', { class: 'tune-box' }, p.tuner.node, p.wheel.node, p.presets.node);
  const links = el('div', { class: 'links' }, p.shelfLink, p.settingsLink);

  // Sideways: keys and switches across the top, the housing, then EQ, readout and the tuning panel on the right.
  // Upright: keys, then switches, the readout, the cassette on its side beside the EQ, the tuning panel under it.
  const body = upright
    ? el(
      'div',
      { class: 'up' },
      p.transport.node,
      el('div', { class: 'up-row' }, p.mode.node, p.source.node),
      readout,
      el('div', { class: 'up-body' }, el('div', { class: 'housing' }, turned(bay)), el('div', { class: 'up-side' }, eq)),
      tuneBox,
      links,
    )
    : el(
      'div',
      { class: 'deck-col' },
      el('div', { class: 'top-row' }, p.transport.node, p.mode.node, p.source.node),
      el('div', { class: 'deck-row' }, el('div', { class: 'housing' }, bay), el('div', { class: 'panel' }, eq, readout, tuneBox, links)),
    );

  const node = el(
    'section',
    { class: 'screen deck look-sport', 'aria-label': 'Deck' },
    p.grain,
    p.heading,
    body,
    p.edge,
  );

  return { node, live: eq, update: () => {} };
}
