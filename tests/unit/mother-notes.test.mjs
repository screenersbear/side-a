import { describe, it, expect } from 'vitest';
import {
  FORMAT, APP_ID, MOST_ITEM, MOST_CONTEXT, MOST_KEPT, MIN_FOR_A_LESSON, RECENT, KINDS, short, line, recordingLine, mixLine, lookLine,
  emptyNotes, cleanNotes, isOn, switches, addLine, flipKind, flipMain, recent, waiting, lessons, appJson, fileName, fileFor,
  markSaved, waitingWords, lineWords,
} from '../../logic/mother-notes.js';

const AT = new Date('2026-11-30T07:15:09.123Z');
const row = (kind, item = 'x', context) => line(kind, 'add', item, context, AT);
const withLines = (lines, more = {}) => ({ ...emptyNotes(), lines, ...more });

describe('the numbers and kinds', () => {
  it('are the shared format', () => {
    expect([FORMAT, APP_ID, MOST_ITEM, MOST_CONTEXT, MOST_KEPT, MIN_FOR_A_LESSON, RECENT]).toEqual([1, 'side-a', 80, 400, 500, 3, 6]);
    expect(KINDS.map((kind) => kind.id)).toEqual(['recordings', 'mixes', 'looks']);
    expect(KINDS.map((kind) => kind.name)).toEqual(['Recordings', 'Mixes', 'Looks']);
    for (const kind of KINDS) expect(kind.says.length).toBeGreaterThan(20);
    expect(KINDS[0].says).toContain('Never the sound');
    expect(KINDS[1].says).toContain('mixtape');
    expect(KINDS[2].says).toContain('look');
  });
});

describe('short', () => {
  it('keeps booleans and real numbers', () => {
    expect(short(true)).toBe(true);
    expect(short(false)).toBe(false);
    expect(short(0)).toBe(0);
    expect(short(12.5)).toBe(12.5);
  });
  it('trims and cuts words', () => {
    expect(short('  Kitchen tape  ')).toBe('Kitchen tape');
    expect(short('a'.repeat(200))).toBe('a'.repeat(80));
    expect(short(`  ${'b'.repeat(80)}`)).toBe('b'.repeat(80));
  });
  it('turns away anything else', () => {
    for (const bad of ['', '   ', 'a\nb', 'tab\there', '\u0000', NaN, Infinity, null, undefined, {}, ['a'], () => 'a']) expect(short(bad)).toBeUndefined();
  });
});

describe('line', () => {
  it('writes the shared shape', () => {
    expect(line('looks', 'pick', 'Sport', undefined, AT)).toEqual({ v: 1, at: '2026-11-30T07:15:09Z', app: 'side-a', kind: 'looks', action: 'pick', item: 'Sport' });
  });
  it('keeps only short plain context', () => {
    const made = line('recordings', 'add', 'Tape', { kind: 'radio', seconds: 9, live: false, station: undefined, deep: { a: 1 }, list: [1], blank: ' ' }, AT);
    expect(made.context).toEqual({ kind: 'radio', seconds: 9, live: false });
  });
  it('trims context words and turns a number item to words', () => {
    expect(line('looks', 'pick', 7, { a: '  x  ' }, AT)).toMatchObject({ item: '7', context: { a: 'x' } });
  });
  it('leaves context out when there is none, it is not a set of values, or it is too long', () => {
    expect(line('looks', 'pick', 'A', {}, AT)).not.toHaveProperty('context');
    expect(line('looks', 'pick', 'A', ['x'], AT)).not.toHaveProperty('context');
    expect(line('looks', 'pick', 'A', 'x', AT)).not.toHaveProperty('context');
    expect(line('looks', 'pick', 'A', null, AT)).not.toHaveProperty('context');
    const many = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`k${i}`, 'c'.repeat(80)]));
    expect(line('looks', 'pick', 'A', many, AT)).not.toHaveProperty('context');
  });
  it('keeps context right at the limit and drops it one past', () => {
    const base = { a: 'x'.repeat(80), b: 'x'.repeat(80), c: 'x'.repeat(80), d: 'x'.repeat(80), e: '' };
    const room = 400 - JSON.stringify(base).length;
    const fits = { ...base, e: 'x'.repeat(room) };
    expect(JSON.stringify(fits).length).toBe(400);
    expect(line('looks', 'pick', 'A', fits, AT).context).toEqual(fits);
    expect(line('looks', 'pick', 'A', { ...fits, e: 'x'.repeat(room + 1) }, AT)).not.toHaveProperty('context');
  });
  it('is null for another kind, no action or no item', () => {
    expect(line('notes', 'add', 'A', undefined, AT)).toBeNull();
    expect(line('looks', '', 'A', undefined, AT)).toBeNull();
    expect(line('looks', 5, 'A', undefined, AT)).toBeNull();
    expect(line('looks', 'pick', '', undefined, AT)).toBeNull();
    expect(line('looks', 'pick', { a: 1 }, undefined, AT)).toBeNull();
  });
  it('stamps now when no time is given', () => {
    expect(line('looks', 'pick', 'A').at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  });
});

describe('recordingLine', () => {
  it('notes a radio tape with its station', () => {
    expect(recordingLine({ kind: 'radio', title: 'Morning', duration: 61.6, station: 'KEXP' }, AT)).toEqual({
      v: 1, at: '2026-11-30T07:15:09Z', app: 'side-a', kind: 'recordings', action: 'add', item: 'Morning', context: { kind: 'radio', seconds: 62, station: 'KEXP' },
    });
  });
  it('notes a voice tape without a station, and no length as 0', () => {
    expect(recordingLine({ kind: 'voice', title: 'Idea' }, AT).context).toEqual({ kind: 'voice', seconds: 0 });
    expect(recordingLine({ kind: 'voice', title: 'Idea', duration: -4 }, AT).context.seconds).toBe(0);
    expect(recordingLine({ kind: 'voice', title: 'Idea', duration: Infinity }, AT).context.seconds).toBe(0);
  });
  it('is null for a mixtape, no tape or no title', () => {
    expect(recordingLine({ kind: 'mix', title: 'Mix' }, AT)).toBeNull();
    expect(recordingLine(null, AT)).toBeNull();
    expect(recordingLine(['voice'], AT)).toBeNull();
    expect(recordingLine('voice', AT)).toBeNull();
    expect(recordingLine({ kind: 'voice' }, AT)).toBeNull();
    expect(recordingLine({ kind: 'radio', title: 'A' }).kind).toBe('recordings');
  });
});

describe('mixLine', () => {
  const mix = { clips: [{ tapeId: 'a' }, { tapeId: 'b' }, { tapeId: 'a' }], joins: ['fade', 'cut'] };
  it('counts clips, fades and tapes', () => {
    expect(mixLine({ title: 'Road', duration: 125.2 }, mix, AT)).toEqual({
      v: 1, at: '2026-11-30T07:15:09Z', app: 'side-a', kind: 'mixes', action: 'add', item: 'Road', context: { seconds: 125, clips: 3, fades: 1, tapes: 2 },
    });
  });
  it('counts no fades without joins, and odd clips as one unknown tape', () => {
    expect(mixLine({ title: 'Road' }, { clips: [null, 'x'] }, AT).context).toEqual({ seconds: 0, clips: 2, fades: 0, tapes: 1 });
    expect(mixLine({ title: 'Road' }, { clips: [{ tapeId: 'a' }], joins: 'fade' }, AT).context.fades).toBe(0);
  });
  it('is null without a tape, a mix or clips', () => {
    expect(mixLine(null, mix, AT)).toBeNull();
    expect(mixLine({ title: 'Road' }, null, AT)).toBeNull();
    expect(mixLine({ title: 'Road' }, { clips: [] }, AT)).toBeNull();
    expect(mixLine({ title: 'Road' }, { clips: 'abc' }, AT)).toBeNull();
    expect(mixLine({}, mix, AT)).toBeNull();
    expect(mixLine({ title: 'Road' }, mix).kind).toBe('mixes');
  });
});

describe('lookLine', () => {
  it('notes the look by name', () => {
    expect(lookLine('Boombox', AT)).toEqual({ v: 1, at: '2026-11-30T07:15:09Z', app: 'side-a', kind: 'looks', action: 'pick', item: 'Boombox' });
  });
  it('is null without a name', () => {
    expect(lookLine('', AT)).toBeNull();
    expect(lookLine(undefined)).toBeNull();
  });
  it('stamps now when no time is given', () => {
    expect(lookLine('Pocket').item).toBe('Pocket');
  });
});

describe('emptyNotes and cleanNotes', () => {
  it('start on, with nothing written', () => {
    expect(emptyNotes()).toEqual({ main: true, off: {}, lines: [], saved: 0 });
  });
  it('are empty for anything that is not notes', () => {
    for (const bad of [null, undefined, 'x', 4, ['a']]) expect(cleanNotes(bad)).toEqual(emptyNotes());
  });
  it('keep his switches and lines', () => {
    const lines = [row('looks'), row('mixes')];
    expect(cleanNotes({ main: false, off: { looks: true, mixes: false, other: true }, lines, saved: 1 })).toEqual({ main: false, off: { looks: true }, lines, saved: 1 });
  });
  it('drop lines that are not SIDE A lines', () => {
    const good = row('looks');
    expect(cleanNotes({ lines: [good, null, 'x', ['looks'], { kind: 'notes' }] }).lines).toEqual([good]);
    expect(cleanNotes({ lines: 'x' }).lines).toEqual([]);
  });
  it('keep saved inside the lines', () => {
    const lines = [row('looks'), row('looks')];
    expect(cleanNotes({ lines, saved: 9 }).saved).toBe(2);
    expect(cleanNotes({ lines, saved: -3 }).saved).toBe(0);
    expect(cleanNotes({ lines, saved: 1.5 }).saved).toBe(0);
    expect(cleanNotes({ lines, saved: '1' }).saved).toBe(0);
    expect(cleanNotes({ lines, saved: 2 }).saved).toBe(2);
  });
  it('treat odd switches as on', () => {
    expect(cleanNotes({ main: 0, off: ['looks'] })).toEqual(emptyNotes());
    expect(cleanNotes({ off: 'looks' }).off).toEqual({});
    expect(cleanNotes({ off: { looks: 'yes' } }).off).toEqual({});
  });
});

describe('isOn and switches', () => {
  it('are on at the start', () => {
    expect(KINDS.map((kind) => isOn(emptyNotes(), kind.id))).toEqual([true, true, true]);
    expect(switches(emptyNotes()).map((kind) => kind.on)).toEqual([true, true, true]);
  });
  it('are off for a kind he turned off', () => {
    const notes = flipKind(emptyNotes(), 'mixes', false);
    expect(isOn(notes, 'mixes')).toBe(false);
    expect(isOn(notes, 'looks')).toBe(true);
    expect(switches(notes)).toEqual([{ ...KINDS[0], on: true }, { ...KINDS[1], on: false }, { ...KINDS[2], on: true }]);
  });
  it('are off with the main switch off, or for another kind', () => {
    expect(isOn(flipMain(emptyNotes(), false), 'looks')).toBe(false);
    expect(isOn(emptyNotes(), 'notes')).toBe(false);
    expect(switches(flipMain(emptyNotes(), false)).map((kind) => kind.on)).toEqual([true, true, true]);
  });
});

describe('addLine', () => {
  it('adds a line at the end', () => {
    const first = addLine(emptyNotes(), row('looks', 'a'));
    const second = addLine(first, row('mixes', 'b'));
    expect(second.lines.map((r) => r.item)).toEqual(['a', 'b']);
    expect(second.saved).toBe(0);
    expect(second.main).toBe(true);
  });
  it('writes nothing with its kind or the main switch off, or with no line', () => {
    const off = flipKind(emptyNotes(), 'looks', false);
    expect(addLine(off, row('looks'))).toBe(off);
    const quiet = flipMain(emptyNotes(), false);
    expect(addLine(quiet, row('mixes'))).toBe(quiet);
    const notes = emptyNotes();
    expect(addLine(notes, null)).toBe(notes);
    expect(addLine(notes, ['looks'])).toBe(notes);
    expect(addLine(notes, { kind: 'notes' })).toBe(notes);
  });
  it('drops the oldest past the most kept, and moves saved with them', () => {
    const full = withLines(Array.from({ length: 500 }, (_, i) => row('looks', `n${i}`)), { saved: 2 });
    const next = addLine(full, row('looks', 'new'));
    expect(next.lines).toHaveLength(500);
    expect(next.lines[0].item).toBe('n1');
    expect(next.lines[499].item).toBe('new');
    expect(next.saved).toBe(1);
    expect(addLine({ ...full, saved: 0 }, row('looks', 'new')).saved).toBe(0);
    const under = withLines(Array.from({ length: 499 }, (_, i) => row('looks', `n${i}`)), { saved: 3 });
    expect(addLine(under, row('looks', 'new')).lines).toHaveLength(500);
    expect(addLine(under, row('looks', 'new')).saved).toBe(3);
  });
});

describe('flipKind and flipMain', () => {
  it('turn a kind off and on again', () => {
    const off = flipKind(emptyNotes(), 'looks', false);
    expect(off.off).toEqual({ looks: true });
    expect(flipKind(off, 'looks', true).off).toEqual({});
    expect(flipKind(off, 'mixes', false).off).toEqual({ looks: true, mixes: true });
  });
  it('take only a real yes as on', () => {
    expect(flipKind(emptyNotes(), 'looks', 'yes').off).toEqual({ looks: true });
    expect(flipMain(emptyNotes(), 'yes').main).toBe(false);
    expect(flipMain(flipMain(emptyNotes(), false), true).main).toBe(true);
  });
  it('leave the notes alone for another kind, and never change what was given', () => {
    const notes = emptyNotes();
    expect(flipKind(notes, 'notes', false)).toBe(notes);
    flipKind(notes, 'looks', false);
    flipMain(notes, false);
    expect(notes).toEqual(emptyNotes());
  });
});

describe('recent and waiting', () => {
  const notes = withLines(Array.from({ length: 8 }, (_, i) => row('looks', `n${i}`)), { saved: 5 });
  it('lists the newest first', () => {
    expect(recent(notes).map((r) => r.item)).toEqual(['n7', 'n6', 'n5', 'n4', 'n3', 'n2']);
    expect(recent(notes, 2).map((r) => r.item)).toEqual(['n7', 'n6']);
  });
  it('is empty with no lines', () => {
    expect(recent(emptyNotes())).toEqual([]);
    expect(waiting(emptyNotes())).toBe(0);
  });
  it('counts the lines not yet in a file', () => {
    expect(waiting(notes)).toBe(3);
    expect(waiting({ ...notes, saved: 8 })).toBe(0);
  });
});

describe('lessons', () => {
  const rec = (kind) => row('recordings', 't', { kind, seconds: 10 });
  const mixed = (seconds, clips, fades) => row('mixes', 'm', { seconds, clips, fades, tapes: 1 });
  const look = (name) => line('looks', 'pick', name, undefined, AT);
  it('says nothing until a kind has three lines', () => {
    expect(lessons([], AT)).toEqual([]);
    expect(lessons([rec('radio'), rec('voice'), mixed(60, 2, 1), mixed(60, 2, 1), look('A'), look('A')], AT)).toEqual([]);
  });
  it('sums up his recordings', () => {
    expect(lessons([rec('radio'), rec('voice'), rec('radio'), { kind: 'recordings' }], AT)).toEqual([
      { v: 1, at: '2026-11-30T07:15:09Z', kind: 'lesson', id: 'recordings:kinds', text: 'Of 4 tapes you recorded, 2 are from the radio and 2 are your voice.', topic: 'recordings' },
    ]);
  });
  it('sums up his mixtapes', () => {
    expect(lessons([mixed(120, 2, 1), mixed(240, 4, 0), mixed(180, 5, 3), { kind: 'mixes' }, { kind: 'mixes', context: 'x' }], AT)).toEqual([
      { v: 1, at: '2026-11-30T07:15:09Z', kind: 'lesson', id: 'mixes:shape', text: 'Your 5 mixtapes run about 2 min with about 2 clips each, and 4 fades in all.', topic: 'mixes' },
    ]);
  });
  it('names the look he picks most, the first by name on a tie', () => {
    expect(lessons([look('Sport'), look('Deck'), look('Sport')], AT)[0]).toMatchObject({ id: 'looks:pick', text: 'The look you pick most is Sport (2 of 3).', topic: 'looks' });
    expect(lessons([look('Sport'), look('Deck'), look('Sport'), look('Deck')], AT)[0].text).toBe('The look you pick most is Deck (2 of 4).');
    expect(lessons([look('Deck'), look('Sport'), look('Pocket'), look('Sport')], AT)[0].text).toBe('The look you pick most is Sport (2 of 4).');
  });
  it('gives every lesson at once, cut to 240 characters, stamped now by default', () => {
    const all = lessons([rec('radio'), rec('radio'), rec('radio'), mixed(60, 1, 0), mixed(60, 1, 0), mixed(60, 1, 0), look('L'.repeat(80)), look('L'.repeat(80)), look('L'.repeat(80))]);
    expect(all.map((l) => l.id)).toEqual(['recordings:kinds', 'mixes:shape', 'looks:pick']);
    expect(all[0].at).toMatch(/Z$/);
    const long = Array.from({ length: 3 }, () => ({ kind: 'looks', item: 'L'.repeat(300) }));
    expect(lessons(long, AT)[0].text).toHaveLength(240);
  });
});

describe('appJson', () => {
  it('says who SIDE A is, with every kind on', () => {
    const app = appJson(emptyNotes());
    expect(app).toMatchObject({ id: 'side-a', name: 'Side A', popups: 'none' });
    expect(app.blurb).toBe('His cassette player: the tapes he records, the mixtapes he makes, the look he picks.');
    expect(app.kinds).toEqual(KINDS.map((kind) => ({ ...kind, on: true })));
  });
  it('carries his switches', () => {
    expect(appJson(flipKind(emptyNotes(), 'looks', false)).kinds.map((kind) => kind.on)).toEqual([true, true, false]);
    expect(appJson(flipMain(emptyNotes(), false)).kinds.map((kind) => kind.on)).toEqual([false, false, false]);
  });
});

describe('fileName', () => {
  it('is the app and the time', () => {
    expect(fileName(AT)).toBe('side-a-20261130T071509Z.brain.json');
    expect(fileName(new Date('2027-01-02T03:04:05Z'))).toBe('side-a-20270102T030405Z.brain.json');
    expect(fileName()).toMatch(/^side-a-\d{8}T\d{6}Z\.brain\.json$/);
  });
});

describe('fileFor', () => {
  it('is null with nothing new', () => {
    expect(fileFor(emptyNotes(), AT)).toBeNull();
    expect(fileFor(withLines([row('looks')], { saved: 1 }), AT)).toBeNull();
  });
  it('holds the new lines, every lesson and who SIDE A is', () => {
    const lines = [line('looks', 'pick', 'A', undefined, AT), line('looks', 'pick', 'A', undefined, AT), line('looks', 'pick', 'B', undefined, AT)];
    const file = fileFor(withLines(lines, { saved: 2 }), AT);
    expect(file.name).toBe('side-a-20261130T071509Z.brain.json');
    expect(file.count).toBe(1);
    expect(file.upto).toBe(3);
    expect(file.text.endsWith('}\n')).toBe(true);
    expect(file.text).toContain('\n  "v": 1,');
    const body = JSON.parse(file.text);
    expect(Object.keys(body)).toEqual(['v', 'app', 'notes', 'actions']);
    expect(body.v).toBe(1);
    expect(body.app.id).toBe('side-a');
    expect(body.actions).toEqual([lines[2]]);
    expect(body.notes).toEqual(lessons(lines, AT));
    expect(body.notes).toHaveLength(1);
  });
  it('stamps now when no time is given', () => {
    expect(fileFor(withLines([row('looks')])).name).toMatch(/^side-a-\d{8}T\d{6}Z\.brain\.json$/);
  });
});

describe('markSaved', () => {
  const notes = withLines([row('looks'), row('looks'), row('looks')], { saved: 1 });
  it('moves saved up to the file', () => {
    expect(markSaved(notes, 3).saved).toBe(3);
    expect(markSaved(notes, 2).saved).toBe(2);
    expect(markSaved(notes, 2).lines).toBe(notes.lines);
  });
  it('never goes back or past the lines', () => {
    expect(markSaved(notes, 0).saved).toBe(1);
    expect(markSaved(notes, 9).saved).toBe(3);
  });
  it('leaves saved alone for anything but a whole number', () => {
    expect(markSaved(notes, 2.5).saved).toBe(1);
    expect(markSaved(notes, '3').saved).toBe(1);
    expect(markSaved(notes).saved).toBe(1);
  });
});

describe('waitingWords and lineWords', () => {
  it('count the new notes', () => {
    expect(waitingWords(emptyNotes())).toBe('Nothing new since you last saved.');
    expect(waitingWords(withLines([row('looks')]))).toBe('1 new note since you last saved.');
    expect(waitingWords(withLines([row('looks'), row('looks')]))).toBe('2 new notes since you last saved.');
    expect(waitingWords(withLines([row('looks'), row('looks')], { saved: 2 }))).toBe('Nothing new since you last saved.');
  });
  it('say a line in a few words', () => {
    expect(lineWords(row('recordings', 'Kitchen tape'))).toBe('add Kitchen tape');
    expect(lineWords(lookLine('Sport', AT))).toBe('pick Sport');
    expect(lineWords({ action: 'pick', item: '' })).toBe('pick ');
  });
});
