// Notes for Mother, kept on the phone (logic/mother-notes.js): his switches and the lines waiting for the next file,
// under their own key so nothing else touches them. Nothing here ever throws: with storage blocked, a line is simply
// not written and SIDE A works the same.
import { cleanNotes, emptyNotes, addLine } from '../logic/mother-notes.js';

const KEY = 'side-a.mother';

export function loadNotes(storage = globalThis.localStorage) {
  try {
    return cleanNotes(JSON.parse(storage.getItem(KEY)));
  } catch {
    return emptyNotes();
  }
}

export function saveNotes(notes, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

// Writes one line down (when its kind is on). True when it was kept.
export function note(row, storage = globalThis.localStorage) {
  const before = loadNotes(storage);
  const after = addLine(before, row);
  return after !== before && saveNotes(after, storage);
}
