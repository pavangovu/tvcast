// Types into YouTube's own on-screen letter grid by walking it with arrow keys and
// pressing OK on each cell. YouTube on Samsung TVs ignores typed text (it doesn't use
// the TV's keyboard), so this is the only way to type into its search box.
//
// Grid as YouTube draws it (rows 0-3 letters, row 4 wide buttons):
//   a b c d e f g ⌫
//   h i j k l m n &123
//   o p q r s t u 🌐
//   v w x y z - '
//   SPACE CLEAR SEARCH
// Measured on this TV (UN65MU8000, 2026-12-14): Up at the top row stays on the top row
// (it does NOT leave the grid, unlike newer TVs); Up/Down/Right keep the column; number
// keys type nothing. Left from column 0 leaves the grid into the history list, Down from
// the button row reaches the videos, so neither is ever planned. Row 4 is entered from
// column 0, which lands on SPACE whichever way YouTube maps it. Typing appends.
// Home: Up x4 reaches the top row from any row, Right x7 then stops on the delete key.
(function (root) {
  'use strict';
  const ROWS = ['abcdefg', 'hijklmn', 'opqrstu', "vwxyz-'"];
  const CELLS = { DELETE: [0, 7], SPACE: [4, 0], CLEAR: [4, 1], SEARCH: [4, 2] };
  const HOME = ['KEY_UP', 'KEY_UP', 'KEY_UP', 'KEY_UP', 'KEY_RIGHT', 'KEY_RIGHT', 'KEY_RIGHT', 'KEY_RIGHT', 'KEY_RIGHT', 'KEY_RIGHT', 'KEY_RIGHT'];
  const HOME_POS = [0, 7];
  const rowWidth = (r) => (r === 4 ? 3 : r === 3 ? 7 : 8);

  function cellFor(ch) {
    if (ch === ' ') return CELLS.SPACE;
    for (let r = 0; r < ROWS.length; r++) { const c = ROWS[r].indexOf(ch); if (c !== -1) return [r, c]; }
    return null;
  }

  // Arrow keys from pos to target. Returns { keys, pos }.
  function path(pos, target) {
    let [r, c] = pos;
    const [tr, tc] = target;
    const keys = [];
    const push = (k, n) => { for (let i = 0; i < n; i++) keys.push(k); };
    if (tr === 4) {
      if (r < 4) {
        push('KEY_LEFT', c); c = 0;            // go down the left edge so row 4 is entered at SPACE
        push('KEY_DOWN', 4 - r); r = 4;
      }
      if (tc > c) push('KEY_RIGHT', tc - c); else push('KEY_LEFT', c - tc);
      return { keys, pos: [4, tc] };
    }
    if (r === 4) { keys.push(...HOME); [r, c] = HOME_POS; } // leaving the button row: re-home
    if (tr === 3 && c > 6) { push('KEY_LEFT', c - tc); c = tc; } // reach row 3 from a column it has
    if (tr > r) push('KEY_DOWN', tr - r); else push('KEY_UP', r - tr);
    r = tr;
    if (tc > c) push('KEY_RIGHT', tc - c); else push('KEY_LEFT', c - tc);
    return { keys, pos: [tr, tc] };
  }

  // Keep only what the grid (or a number key) can type.
  function normalize(text) {
    return Array.from(text.toLowerCase()).filter((ch) => cellFor(ch)).join('');
  }

  // Key presses that turn what's typed (`from`) into `to`, starting at `pos`.
  function plan(pos, from, to) {
    const keys = [];
    let p = pos;
    let common = 0;
    while (common < from.length && common < to.length && from[common] === to[common]) common++;
    const go = (target) => { const r = path(p, target); keys.push(...r.keys); p = r.pos; };
    for (let i = from.length; i > common; i--) { go(CELLS.DELETE); keys.push('KEY_ENTER'); }
    for (const ch of to.slice(common)) { go(cellFor(ch)); keys.push('KEY_ENTER'); }
    return { keys, pos: p };
  }

  function start() { // home, then clear whatever YouTube already has in its box
    const r = path(HOME_POS, CELLS.CLEAR);
    return { keys: [...HOME, ...r.keys, 'KEY_ENTER'], pos: r.pos };
  }
  function search(pos) { const r = path(pos, CELLS.SEARCH); return { keys: [...r.keys, 'KEY_ENTER'], pos: r.pos }; }

  const api = { ROWS, CELLS, HOME, rowWidth, cellFor, path, normalize, plan, start, search };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.YouTubeGrid = api;
})(this);
