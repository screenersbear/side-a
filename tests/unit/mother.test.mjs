import { describe, it, expect } from 'vitest';
import { loadNotes, saveNotes, note } from '../../data/mother.js';
import { emptyNotes, lookLine, flipKind, flipMain } from '../../logic/mother-notes.js';

function memory() {
  const data = {};
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}
const AT = new Date('2026-11-30T07:15:09Z');

describe('loadNotes', () => {
  it('is empty the first time, and with no storage', () => {
    expect(loadNotes(memory())).toEqual(emptyNotes());
    expect(loadNotes(null)).toEqual(emptyNotes());
  });
  it('is empty when what was saved is broken', () => {
    const store = memory();
    store.data['side-a.mother'] = '{not json';
    expect(loadNotes(store)).toEqual(emptyNotes());
    store.data['side-a.mother'] = '"words"';
    expect(loadNotes(store)).toEqual(emptyNotes());
  });
  it('reads back what was saved, made safe', () => {
    const store = memory();
    const notes = flipKind({ ...emptyNotes(), lines: [lookLine('Sport', AT)] }, 'mixes', false);
    saveNotes({ ...notes, saved: 7 }, store);
    expect(loadNotes(store)).toEqual({ ...notes, saved: 1 });
  });
  it('reads the phone when no storage is given', () => {
    localStorage.clear();
    saveNotes(flipMain(emptyNotes(), false));
    expect(loadNotes().main).toBe(false);
    expect(Object.keys(localStorage)).toEqual(['side-a.mother']);
    localStorage.clear();
  });
});

describe('saveNotes', () => {
  it('keeps the notes under their own key', () => {
    const store = memory();
    expect(saveNotes(emptyNotes(), store)).toBe(true);
    expect(JSON.parse(store.data['side-a.mother'])).toEqual(emptyNotes());
    expect(Object.keys(store.data)).toEqual(['side-a.mother']);
  });
  it('says so when storage is full or blocked', () => {
    expect(saveNotes(emptyNotes(), { setItem: () => { throw new Error('quota'); } })).toBe(false);
  });
  it('says so when there is no storage', () => {
    expect(saveNotes(emptyNotes(), null)).toBe(false);
  });
});

describe('note', () => {
  it('writes a line down', () => {
    const store = memory();
    expect(note(lookLine('Sport', AT), store)).toBe(true);
    expect(note(lookLine('Deck', AT), store)).toBe(true);
    expect(loadNotes(store).lines.map((row) => row.item)).toEqual(['Sport', 'Deck']);
  });
  it('writes nothing with the kind off, or with no line', () => {
    const store = memory();
    saveNotes(flipKind(emptyNotes(), 'looks', false), store);
    const before = store.data['side-a.mother'];
    expect(note(lookLine('Sport', AT), store)).toBe(false);
    expect(note(null, store)).toBe(false);
    expect(store.data['side-a.mother']).toBe(before);
  });
  it('is false, and never throws, when storage is blocked or missing', () => {
    const blocked = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(note(lookLine('Sport', AT), blocked)).toBe(false);
    expect(note(lookLine('Sport', AT), null)).toBe(false);
  });
  it('writes to the phone when no storage is given', () => {
    localStorage.clear();
    expect(note(lookLine('Sport', AT))).toBe(true);
    expect(loadNotes().lines).toHaveLength(1);
    localStorage.clear();
  });
});
