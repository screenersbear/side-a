// Notes for Mother (shakusky's mother, Starky's own AI on his Mac): what SIDE A writes down as he uses it, so she
// learns from his own choices. One short line a choice: a tape recorded, a mixtape made, a look picked. Never the
// sound of a tape, the words of a voice note, or anything from outside SIDE A. One main switch and one a kind, all
// on until he turns one off; a kind switched off writes nothing. The lines wait on the phone until he saves them as
// one file for her inbox on the Mac (side-a-<time>.brain.json: { v, app, notes, actions }, the format in her
// docs/lesson-format.md and shakusky-skills/side-a/README.md). Pure rules: data/mother.js keeps them, pages/mother.js
// shows them.

export const FORMAT = 1;
export const APP_ID = 'side-a';
export const MOST_ITEM = 80;
export const MOST_CONTEXT = 400;
export const MOST_KEPT = 500; // lines kept on the phone; the oldest go first
export const MIN_FOR_A_LESSON = 3;
export const RECENT = 6;

export const KINDS = [
  { id: 'recordings', name: 'Recordings', says: 'Each tape you record: its title, how long, voice or radio, and the station. Never the sound.' },
  { id: 'mixes', name: 'Mixes', says: 'Each mixtape you make: its title, how long, how many clips and fades, and how many tapes it draws on.' },
  { id: 'looks', name: 'Looks', says: 'The look you pick for the player in Settings.' },
];
const KIND_IDS = KINDS.map((kind) => kind.id);

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);
const stamp = (at) => at.toISOString().replace(/\.\d{3}Z$/, 'Z');

// A plain value cut to MOST_ITEM, or undefined when it isn't a short plain value.
export function short(value) {
  if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) return value;
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f]/.test(value)) return undefined;
  return value.trim().slice(0, MOST_ITEM);
}

// One line in the shared format, or null when it isn't one of SIDE A's kinds or carries anything but short plain values.
export function line(kind, action, item, context, at = new Date()) {
  const what = short(item);
  if (!KIND_IDS.includes(kind) || typeof action !== 'string' || !action || what === undefined) return null;
  const kept = {};
  if (isObject(context)) for (const [k, v] of Object.entries(context)) if (short(v) !== undefined) kept[k] = short(v);
  const row = { v: FORMAT, at: stamp(at), app: APP_ID, kind, action, item: String(what) };
  if (Object.keys(kept).length && JSON.stringify(kept).length <= MOST_CONTEXT) row.context = kept;
  return row;
}

// A tape just recorded (voice or radio; a mixtape has its own line).
export function recordingLine(tape, at = new Date()) {
  if (!isObject(tape) || (tape.kind !== 'voice' && tape.kind !== 'radio')) return null;
  return line('recordings', 'add', tape.title, { kind: tape.kind, seconds: whole(tape.duration), station: tape.station }, at);
}

// A mixtape just made: mix is the mix as it was built (logic/mix.js), tape what was saved.
export function mixLine(tape, mix, at = new Date()) {
  if (!isObject(tape) || !isObject(mix) || !Array.isArray(mix.clips) || !mix.clips.length) return null;
  const joins = Array.isArray(mix.joins) ? mix.joins : [];
  return line('mixes', 'add', tape.title, {
    seconds: whole(tape.duration),
    clips: mix.clips.length,
    fades: joins.filter((join) => join === 'fade').length,
    tapes: new Set(mix.clips.map((clip) => (isObject(clip) ? clip.tapeId : undefined))).size,
  }, at);
}

// The look picked in Settings, by its name.
export function lookLine(name, at = new Date()) {
  return line('looks', 'pick', name, undefined, at);
}

// ---------- What's kept: { main: on?, off: { kind: true }, lines, saved (how many lines are in a saved file) } ----------

export function emptyNotes() {
  return { main: true, off: {}, lines: [], saved: 0 };
}

// Whatever was stored, made safe.
export function cleanNotes(raw) {
  if (!isObject(raw)) return emptyNotes();
  const off = {};
  if (isObject(raw.off)) for (const id of KIND_IDS) if (raw.off[id] === true) off[id] = true;
  const lines = Array.isArray(raw.lines) ? raw.lines.filter((row) => isObject(row) && KIND_IDS.includes(row.kind)) : [];
  const saved = Number.isInteger(raw.saved) ? Math.min(Math.max(raw.saved, 0), lines.length) : 0;
  return { main: raw.main !== false, off, lines, saved };
}

// His switch for a kind: on unless he turned it, or the main switch, off.
export function isOn(notes, kind) {
  return notes.main && KIND_IDS.includes(kind) && notes.off[kind] !== true;
}

// Every kind with its own switch, for the screen and the file.
export function switches(notes) {
  return KINDS.map((kind) => ({ ...kind, on: notes.off[kind.id] !== true }));
}

// Adds a line when its kind is on: the notes after it (the same notes when nothing was written).
export function addLine(notes, row) {
  if (!isObject(row) || !isOn(notes, row.kind)) return notes;
  const all = [...notes.lines, row];
  const over = Math.max(all.length - MOST_KEPT, 0);
  return { ...notes, lines: all.slice(over), saved: Math.max(notes.saved - over, 0) };
}

// Turns one kind on or off.
export function flipKind(notes, kind, on) {
  if (!KIND_IDS.includes(kind)) return notes;
  const off = { ...notes.off };
  if (on === true) delete off[kind];
  else off[kind] = true;
  return { ...notes, off };
}

// The main switch.
export function flipMain(notes, on) {
  return { ...notes, main: on === true };
}

// The newest lines, newest first.
export function recent(notes, howMany = RECENT) {
  return notes.lines.slice(-howMany).reverse();
}

// How many lines wait for the next file.
export function waiting(notes) {
  return notes.lines.length - notes.saved;
}

// One lesson for a kind he's done enough of (her format v1 notes).
export function lessons(lines, at = new Date()) {
  const of = (kind) => lines.filter((row) => row.kind === kind);
  const out = [];
  const say = (kind, id, text) => out.push({ v: FORMAT, at: stamp(at), kind: 'lesson', id: `${kind}:${id}`, text: text.slice(0, 240), topic: kind });
  const recs = of('recordings');
  if (recs.length >= MIN_FOR_A_LESSON) {
    const radio = recs.filter((row) => isObject(row.context) && row.context.kind === 'radio').length;
    say('recordings', 'kinds', `Of ${recs.length} tapes you recorded, ${radio} are from the radio and ${recs.length - radio} are your voice.`);
  }
  const mixes = of('mixes');
  if (mixes.length >= MIN_FOR_A_LESSON) {
    const sum = (key) => mixes.reduce((total, row) => total + (isObject(row.context) ? whole(row.context[key]) : 0), 0);
    say('mixes', 'shape', `Your ${mixes.length} mixtapes run about ${Math.round(sum('seconds') / mixes.length / 60)} min with about ${Math.round(sum('clips') / mixes.length)} clips each, and ${sum('fades')} fades in all.`);
  }
  const looks = of('looks');
  if (looks.length >= MIN_FOR_A_LESSON) {
    const counts = {};
    for (const row of looks) counts[row.item] = (counts[row.item] || 0) + 1;
    const [top, times] = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    say('looks', 'pick', `The look you pick most is ${top} (${times} of ${looks.length}).`);
  }
  return out;
}

// Who SIDE A is, for the file (her app.json), with his switches.
export function appJson(notes) {
  return {
    id: APP_ID, name: 'Side A', blurb: 'His cassette player: the tapes he records, the mixtapes he makes, the look he picks.', popups: 'none',
    kinds: switches(notes).map((kind) => ({ ...kind, on: notes.main && kind.on })),
  };
}

// The file's name: side-a-20261130T071500Z.brain.json.
export function fileName(at = new Date()) {
  return `${APP_ID}-${stamp(at).replace(/[-:]/g, '')}.brain.json`;
}

// The file for her inbox: { name, text, count, upto } with the lines not yet in a saved file and every lesson so
// far, or null when there's nothing new.
export function fileFor(notes, at = new Date()) {
  const fresh = notes.lines.slice(notes.saved);
  if (!fresh.length) return null;
  const body = { v: FORMAT, app: appJson(notes), notes: lessons(notes.lines, at), actions: fresh };
  return { name: fileName(at), text: `${JSON.stringify(body, null, 2)}\n`, count: fresh.length, upto: notes.lines.length };
}

// After his file is saved: the lines in it aren't put in the next one.
export function markSaved(notes, upto) {
  const to = Number.isInteger(upto) ? upto : 0;
  return { ...notes, saved: Math.min(Math.max(to, notes.saved), notes.lines.length) };
}

// The words under the Save key.
export function waitingWords(notes) {
  const n = waiting(notes);
  if (!n) return 'Nothing new since you last saved.';
  return `${n} new ${n === 1 ? 'note' : 'notes'} since you last saved.`;
}

// One line as the screen lists it: "add Kitchen tape".
export function lineWords(row) {
  return `${row.action} ${row.item}`;
}
