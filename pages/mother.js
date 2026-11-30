// Notes for Mother (from Settings): what SIDE A writes down for shakusky's mother, his own AI on his Mac. A main
// switch, one for each kind of note (logic/mother-notes.js), the newest notes, and Save for Mother, which hands the
// waiting notes over as one file (the share sheet, or a download) to put in her inbox folder on the Mac. Built from
// Settings' own parts (styles/settings.css): the same rows and On / Off keys.
import { el, setPressed } from '../components/el.js';
import { icon } from '../components/icons.js';
import { loadNotes, saveNotes } from '../data/mother.js';
import { shareFile } from '../data/share.js';
import { switches, flipKind, flipMain, recent, fileFor, markSaved, waitingWords, lineWords } from '../logic/mother-notes.js';

const SAID = { shared: 'Sent. Put it in her inbox folder on the Mac.', saved: 'Saved to your downloads. Put it in her inbox folder on the Mac.', again: 'Tap Save for Mother once more.' };

// One row: a name, a line under it, and On / Off keys. → { node, show(on) }
function switchRow(name, about, onFlip) {
  const on = el('button', { class: 'choice control', type: 'button', 'aria-pressed': 'false', onclick: () => onFlip(true) }, 'On');
  const off = el('button', { class: 'choice control', type: 'button', 'aria-pressed': 'false', onclick: () => onFlip(false) }, 'Off');
  const label = el('h2', { class: 'control settings-label' }, name);
  const node = el(
    'div',
    { class: 'clicks-row' },
    el('div', {}, label, el('p', { class: 'settings-note' }, about)),
    el('div', { class: 'choices', role: 'group', 'aria-label': name }, on, off),
  );
  return { node, show: (isOn) => { setPressed(on, isOn); setPressed(off, !isOn); } };
}

export function createMotherPage({ storage, share = shareFile } = {}) {
  let notes = loadNotes(storage);
  const keep = (next) => { notes = next; saveNotes(notes, storage); draw(); };

  const main = switchRow('Write notes', 'Off writes nothing at all.', (on) => keep(flipMain(notes, on)));
  const kinds = switches(notes).map((kind) => ({ id: kind.id, row: switchRow(kind.name, kind.says, (on) => keep(flipKind(notes, kind.id, on))) }));
  const list = el('ul', { class: 'mother-lines' });
  const waitingNote = el('p', { class: 'settings-note', 'aria-live': 'polite' });
  const saveKey = el('button', { class: 'choice control mother-save', type: 'button', onclick: () => save() }, 'Save for Mother');

  const node = el(
    'section',
    { class: 'screen settings mother', 'aria-label': 'Notes for Mother', hidden: true },
    el('div', { class: 'settings-top' }, el('a', { class: 'back control', href: '#/settings' }, icon('back'), 'Settings'), el('h1', { class: 'screen-title' }, 'Notes for Mother')),
    el(
      'div',
      { class: 'settings-body' },
      el('p', { class: 'settings-note' }, 'SIDE A writes these down on this phone as you use it, for Mother to learn from. Nothing leaves until you save the file.'),
      el('div', { class: 'settings-rows mother-rows' }, main.node, kinds.map((kind) => kind.row.node)),
      el('h2', { class: 'control settings-label mother-gap' }, 'Newest notes'),
      list,
      el('div', { class: 'clicks-row mother-gap' }, waitingNote, el('div', { class: 'choices' }, saveKey)),
    ),
  );

  function draw(said) {
    main.show(notes.main);
    const each = switches(notes);
    kinds.forEach((kind, i) => kind.row.show(notes.main && each[i].on));
    const rows = recent(notes);
    list.replaceChildren(...(rows.length ? rows.map((row) => el('li', {}, lineWords(row))) : [el('li', {}, 'Nothing yet. Each tape, mixtape and look lands here.')]));
    waitingNote.textContent = said || waitingWords(notes);
  }

  async function save() {
    const file = fileFor(notes);
    if (!file) { draw('Nothing new to save yet.'); return; }
    const how = await share(new Blob([file.text], { type: 'application/json' }), file.name);
    if (how === 'shared' || how === 'saved') notes = markSaved(loadNotes(storage), file.upto);
    if (how === 'shared' || how === 'saved') saveNotes(notes, storage);
    draw(SAID[how]);
  }

  // Shown again: the notes may have grown since (a tape recorded, a look picked).
  function show() {
    notes = loadNotes(storage);
    draw();
  }

  draw();
  return { node, show };
}
