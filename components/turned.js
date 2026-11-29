// Upright, the cassette stands on its side (HANDOFF "Upright looks", Starky 2026-11-29): the bay keeps its sideways
// drawing, turned a quarter clockwise so the label reads top to bottom, in a box as wide as the bay is tall and
// 1.57 times as tall (styles/upright.css sizes it).
import { el } from './el.js';

export function turned(bay) {
  return el('div', { class: 'turn' }, bay);
}
