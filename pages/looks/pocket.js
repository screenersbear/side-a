// The Pocket look: paper body, the cassette seen through an oval window, a red pinstripe, a tall thumbwheel for
// tuning by hand (like the WM-10's side wheel), controls on the right. Upright, the cassette stands on its side
// under the controls (HANDOFF "Upright looks").
// Styles: styles/look-pocket.css. Its moving part is the level bars over the window.
import { el } from '../../components/el.js';
import { createLevelBars } from '../../components/level-bars.js';
import { turned } from '../../components/turned.js';

export const POCKET_PARTS = { shelfText: 'Shelf', wheel: 'v' };

export function createPocketLook(p, upright = false) {
  const bay = el(
    'div',
    { class: 'bay' },
    p.cassette.node,
    el('div', { class: 'cover', 'aria-hidden': 'true' }),
    el('div', { class: 'rim', 'aria-hidden': 'true' }),
    createLevelBars(24),
    el('div', { class: 'scale', 'aria-hidden': 'true' }, el('span', {}, '0'), el('span', {}, '50'), el('span', {}, '100')),
  );

  // The wordmark and Radio / Tape; Shelf sits at the bottom beside Settings (Starky, 2026-11-14).
  const brandRow = el('div', { class: 'brand-row' }, el('span', { class: 'brand' }, 'SIDE A ', el('i', {}, 'pocket')), p.mode.node);
  const readout = el('div', { class: 'readout' }, p.status, el('div', { class: 'big-row' }, p.big, p.unit), p.line);
  const middle = el('div', { class: 'middle' }, p.source.node, p.tuner.node);
  const links = el('div', { class: 'links' }, p.shelfLink, p.settingsLink);

  // Sideways: the cassette, the wheel, then the controls. Upright: the controls over the cassette on its side, with
  // the BAND key and presets down its left and the wheel down its right.
  const body = upright
    ? el(
      'div',
      { class: 'up' },
      p.transport.node,
      brandRow,
      readout,
      middle,
      el('div', { class: 'up-body' }, el('div', { class: 'up-side' }, p.band, p.presets.node), turned(bay), p.wheel.node),
      links,
    )
    : el(
      'div',
      { class: 'deck-row' },
      bay,
      p.wheel.node,
      // The BAND key is the first key in the preset row.
      el('div', { class: 'panel' }, p.transport.node, brandRow, readout, middle, el('div', { class: 'preset-row' }, p.band, p.presets.node), links),
    );

  const node = el(
    'section',
    { class: 'screen deck look-pocket', 'aria-label': 'Deck' },
    p.grain,
    el('div', { class: 'stripe-off', 'aria-hidden': 'true' }),
    el('div', { class: 'stripe', 'aria-hidden': 'true' }),
    p.heading,
    body,
    p.edge,
  );

  // In this look the tuner and the record-from switch share one spot: the switch shows on Tape.
  return { node, live: bay, update: (v) => { p.tuner.node.hidden = v.isTape; } };
}
