// The Boombox look: a pink boombox. A dark bar across the top (SIDE A, tuning dial, readout), the cassette
// behind a rounded door on the left, the dot speaker, presets, the song playing, keys and switches on the right.
// Upright (HANDOFF "Upright looks"), the cassette stands on its side beside the speaker and presets.
// Styles: styles/look-boombox.css. Its moving part is the speaker.
import { el } from '../../components/el.js';
import { turned } from '../../components/turned.js';
import { createSpeaker } from '../../components/speaker.js';
import { icon } from '../../components/icons.js';

export const BOOMBOX_PARTS = { wheel: 'knob' };

export function createBoomboxLook(p, upright = false) {
  const speaker = createSpeaker();

  const brand = el('span', { class: 'brand', 'aria-hidden': 'true' }, 'SIDE A');
  const readout = el('div', { class: 'readout' }, el('div', { class: 'big-row' }, p.big, p.unit), p.status);
  // Upright the bar is narrow: SIDE A, the readout and the knob on top, the dial under them.
  const bar = upright
    ? el('div', { class: 'bar' }, el('div', { class: 'bar-top' }, brand, readout, p.wheel.node), p.tuner.node)
    : el('div', { class: 'bar' }, brand, p.tuner.node, readout, p.wheel.node);

  const bay = el(
    'div',
    { class: 'bay' },
    p.cassette.node,
    el('div', { class: 'door', 'aria-hidden': 'true' }),
    el('span', { class: 'cap-small', 'aria-hidden': 'true' }, 'Auto stop, radio to tape'),
    el('span', { class: 'cap-big', 'aria-hidden': 'true' }, 'FM·TAPE'),
  );
  // The song playing, under the speaker (the station and preset are in the readout up top).
  const now = el('div', { class: 'now' }, icon('note'), p.line);
  const links = el('div', { class: 'links' }, p.shelfLink, p.settingsLink);

  // Sideways: the bar, then the housing and a column of speaker, presets, keys and switches. Upright: the bar, the
  // keys, the cassette on its side beside the speaker and presets, the song, then Radio / Tape and BAND across.
  const body = upright
    ? el(
      'div',
      { class: 'up' },
      bar,
      p.transport.node,
      el(
        'div',
        { class: 'up-body' },
        el('div', { class: 'housing' }, turned(bay)),
        el('div', { class: 'up-side' }, speaker, p.presets.node),
      ),
      now,
      el('div', { class: 'mode-row' }, p.mode.node, p.band, p.source.node),
      links,
    )
    : el(
      'div',
      { class: 'deck-col' },
      bar,
      el(
        'div',
        { class: 'deck-row' },
        el('div', { class: 'housing' }, bay),
        el(
          'div',
          { class: 'panel' },
          el('div', { class: 'top' }, speaker, p.presets.node),
          now,
          p.transport.node,
          // Radio / Tape, then the BAND key on the radio (the record-from switch on tape).
          el('div', { class: 'mode-row' }, p.mode.node, p.band, p.source.node),
          links,
        ),
      ),
    );

  const node = el(
    'section',
    { class: 'screen deck look-boombox', 'aria-label': 'Deck' },
    p.grain,
    p.heading,
    body,
    p.edge,
  );

  return { node, live: speaker, update: (v) => { p.band.hidden = v.isTape; } };
}
