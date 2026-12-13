// map.js — the burning tower as a branching chart of rooms. Four walkers
// climb from the ground floor, wandering a column left or right each row;
// where they step, a room exists, and their steps ink the roads between.
// The Auditor waits alone at the top.

export const MAP_ROWS = 14; // climbable rows; row 14 is the boss landing
export const MAP_COLS = 7;

export const NODE_INFO = {
  fight: { icon: '⚔', label: 'Fight' },
  elite: { icon: '★', label: 'Elite — relic' },
  rest: { icon: '☾', label: 'Shrine — rest / forge' },
  shop: { icon: '$', label: 'Shop' },
  event: { icon: '?', label: 'Event' },
  boss: { icon: '♛', label: 'The Auditor' },
};

const key = (row, col) => `${row}:${col}`;

export function generateMap(rng) {
  const nodes = {};
  const ensure = (row, col) => {
    const k = key(row, col);
    if (!nodes[k]) {
      nodes[k] = {
        key: k, row, col, type: 'fight', next: [],
        visited: false, available: false,
        jx: rng.int(-16, 16), jy: rng.int(-7, 7),
      };
    }
    return nodes[k];
  };

  // Four walkers, spread across the ground floor.
  let walkers = [1, 2, 4, 5].map((col) => ensure(0, col));
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const nextWalkers = [];
    for (const node of walkers) {
      const steps = rng.chance(0.42) ? 2 : 1;
      for (let s = 0; s < steps; s++) {
        const col = Math.max(0, Math.min(MAP_COLS - 1, node.col + rng.int(-1, 1)));
        const dest = ensure(row + 1, col);
        if (!node.next.includes(dest.key)) node.next.push(dest.key);
        if (!nextWalkers.includes(dest)) nextWalkers.push(dest);
      }
    }
    walkers = nextWalkers;
  }

  // Every top-row room roads into the Auditor's landing.
  const boss = ensure(MAP_ROWS, 3);
  boss.type = 'boss';
  boss.jx = 0; boss.jy = 0;
  for (const node of Object.values(nodes)) {
    if (node.row === MAP_ROWS - 1) node.next = [boss.key];
  }

  assignRoomTypes(rng, nodes);

  for (const node of Object.values(nodes)) {
    if (node.row === 0) node.available = true;
  }
  return { nodes, bossKey: boss.key };
}

function assignRoomTypes(rng, nodes) {
  const byRow = (row) => Object.values(nodes).filter((n) => n.row === row);
  for (const node of Object.values(nodes)) {
    if (node.row === 0 || node.type === 'boss') continue;
    if (node.row === MAP_ROWS - 1) { node.type = 'rest'; continue; } // a breath before the Auditor
    if (node.row <= 1) { node.type = 'fight'; continue; }
    node.type = rng.weighted([
      ['fight', 52],
      ['event', 16],
      ['elite', node.row >= 4 ? 13 : 0],
      ['rest', 10],
      ['shop', 9],
    ]);
  }
  // Guarantee the tower offers its landmarks: shrines mid-climb, a shop,
  // and at least two elites guarding relics.
  const force = (rows, type, count) => {
    let placed = Object.values(nodes).filter((n) => n.type === type).length;
    const candidates = rng.shuffle(rows.flatMap(byRow).filter((n) => n.type === 'fight'));
    for (const node of candidates) {
      if (placed >= count) break;
      node.type = type;
      placed++;
    }
  };
  force([5, 6, 7], 'rest', 2);
  force([3, 4, 8, 9, 11], 'shop', 2);
  force([4, 5, 6, 7, 8, 9, 10, 11, 12], 'elite', 3);
  // No two shrines stacked on the same road segment reads better; leave as rolled.
}

// Pixel position inside the map area (w x h). The chart runs left to right
// across the wide screen: ground floor at the left edge, the Auditor's
// landing at the right, roads forking up and down between landings.
export function nodePos(node, w, h) {
  const x = ((node.row + 0.62) / (MAP_ROWS + 1)) * w + node.jy;
  const y = ((node.col + 0.5) / MAP_COLS) * h + node.jx;
  return { x, y };
}
