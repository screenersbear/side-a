// The Deck look: a grey home deck. Mode switches stacked on the left over L/R level meters, the cassette (wide
// orange band) in a recessed bay with five piano keys under it, readout, tuner and presets on the right. Upright
// (HANDOFF "Upright looks"), the piano keys go on top and the cassette stands on its side beside the switches.
// Styles: styles/look-deck.css. Its moving part is the level meters.
import { el } from '../../components/el.js';
import { createMeters } from '../../components/meters.js';
import { turned } from '../../components/turned.js';

export const DECK_PARTS = { keys: { order: ['stop', 'rec', 'rew', 'play', 'ff'], cls: 'pk', recIcon: 'recBar' }, shelfText: 'Shelf' };

const KEY_NAMES = { stop: 'Stop', rec: 'Rec', rew: 'Rew', play: 'Play', ff: 'FF' };

export function createDeckLook(p, upright = false) {
  const meters = createMeters();
  const recFrom = el('div', { class: 'rec-from' }, el('span', { class: 'lab', 'aria-hidden': 'true' }, 'Rec from'), p.source.node);

  // The BAND key, under Mode, on the radio (Rec from takes its place on tape).
  const band = el('div', { class: 'band-box' }, el('span', { class: 'lab', 'aria-hidden': 'true' }, 'Band'), p.band);
  const side = el(
    'div',
    { class: 'side' },
    el('span', { class: 'lab', 'aria-hidden': 'true' }, 'Mode'),
    p.mode.node,
    band,
    recFrom,
    meters,
  );

  const keyNames = el(
    'div',
    { class: 'key-names', 'aria-hidden': 'true' },
    DECK_PARTS.keys.order.map((type) => el('span', { class: 'lab' }, KEY_NAMES[type])),
  );
  const bay = el('div', { class: 'bay' }, p.cassette.node);
  const readout = el('div', { class: 'readout' }, p.status, el('div', { class: 'big-row' }, p.big, p.unit), p.line);
  const links = el('div', { class: 'links' }, p.shelfLink, p.settingsLink);

  // Sideways: switches, the bay over the piano keys, then readout, tuner and presets. Upright: the piano keys on top,
  // readout, tuner and wheel, then the switches beside the cassette on its side, presets under it.
  const body = upright
    ? el(
      'div',
      { class: 'up' },
      el('div', { class: 'up-keys' }, keyNames, p.transport.node),
      readout,
      p.tuner.node,
      p.wheel.node,
      el('div', { class: 'up-body' }, side, el('div', { class: 'frame' }, turned(bay))),
      p.presets.node,
      links,
    )
    : el(
      'div',
      { class: 'deck-row' },
      side,
      el('div', { class: 'middle' }, el('div', { class: 'frame' }, bay), keyNames, p.transport.node),
      el('div', { class: 'panel' }, readout, p.tuner.node, p.wheel.node, p.presets.node, links),
    );

  const node = el(
    'section',
    { class: 'screen deck look-deck', 'aria-label': 'Deck' },
    p.grain,
    p.heading,
    body,
    p.edge,
  );

  return { node, live: meters, update: (v) => {
    recFrom.hidden = !v.isTape;
    band.hidden = v.isTape;
  } };
}
