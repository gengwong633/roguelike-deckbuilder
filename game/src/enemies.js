// enemies.js — the tower's debtor spirits: stats, intent move tables and
// hand-drawn vector portraits. An intent is always shown a turn ahead, so
// every fight is a small planning puzzle: block, burn, or race the clock.

// Move kinds: attack (n damage, optional hits), guard (n Block for itself),
// buff (n Strength), weak (n turns of Weak on the player), markSelf is never
// used — debtors do not brand themselves. w = weight in the intent roll.
export const ENEMY_DEFS = {
  debtorGhost: {
    name: 'Debtor Ghost', hp: [20, 26],
    moves: [
      { kind: 'attack', n: 6, w: 5 },
      { kind: 'attack', n: 3, hits: 2, w: 3 },
      { kind: 'weak', n: 1, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><path d="M100 18 C58 18 38 58 38 104 L38 196 L58 172 L76 198 L96 172 L114 198 L132 172 L152 196 L152 104 C152 58 134 18 100 18Z" fill="#cfe8e2" stroke="#173f3a" stroke-width="5"/><ellipse cx="76" cy="96" rx="11" ry="17" fill="#173f3a"/><ellipse cx="122" cy="96" rx="11" ry="17" fill="#173f3a"/><path d="M82 140 Q100 128 118 140" stroke="#173f3a" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="100" cy="168" r="13" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/><text x="100" y="176" text-anchor="middle" font-size="17" font-weight="900" fill="#571f04">¢</text><path d="M44 150 Q20 138 16 112 M156 150 Q180 138 184 112" stroke="#9fc9c0" stroke-width="9" fill="none" stroke-linecap="round"/></svg>`,
  },
  emberImp: {
    name: 'Ember Imp', hp: [17, 22],
    moves: [
      { kind: 'attack', n: 5, w: 4 },
      { kind: 'attack', n: 3, hits: 2, w: 3 },
      { kind: 'buff', n: 2, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><path d="M52 62 Q30 22 58 8 Q66 38 78 52Z" fill="#571f04"/><path d="M148 62 Q170 22 142 8 Q134 38 122 52Z" fill="#571f04"/><ellipse cx="100" cy="118" rx="56" ry="72" fill="#e85d1f" stroke="#571f04" stroke-width="5"/><ellipse cx="100" cy="150" rx="32" ry="40" fill="#ffb37a"/><circle cx="78" cy="98" r="9" fill="#2b100d"/><circle cx="122" cy="98" r="9" fill="#2b100d"/><path d="M70 128 Q100 152 130 128 L122 142 L110 130 L100 144 L90 130 L78 142Z" fill="#fff3d6" stroke="#571f04" stroke-width="3"/><path d="M48 128 Q14 118 10 88 M152 128 Q186 118 190 88" stroke="#c24e12" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M100 196 Q128 214 118 234 Q104 220 100 206 Q94 222 82 234 Q74 212 100 196Z" fill="#f5c542"/></svg>`,
  },
  waxGolem: {
    name: 'Wax Golem', hp: [38, 46],
    moves: [
      { kind: 'attack', n: 10, w: 4 },
      { kind: 'guard', n: 11, w: 3 },
      { kind: 'attack', n: 14, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><rect x="46" y="52" width="108" height="128" rx="26" fill="#d9c9a3" stroke="#5c4a26" stroke-width="5"/><path d="M46 84 Q70 108 84 84 Q96 116 110 84 Q128 106 154 82 L154 52 L46 52Z" fill="#f3e2c2"/><rect x="18" y="84" width="34" height="96" rx="16" fill="#c9b586" stroke="#5c4a26" stroke-width="5"/><rect x="148" y="84" width="34" height="96" rx="16" fill="#c9b586" stroke="#5c4a26" stroke-width="5"/><circle cx="78" cy="118" r="8" fill="#571f04"/><circle cx="122" cy="118" r="8" fill="#571f04"/><circle cx="100" cy="152" r="15" fill="#ff7a2f" stroke="#c24e12" stroke-width="4"/><path d="M100 138 Q110 152 100 166 Q90 152 100 138Z" fill="#ffe9b8"/><rect x="58" y="182" width="30" height="44" rx="10" fill="#c9b586" stroke="#5c4a26" stroke-width="5"/><rect x="112" y="182" width="30" height="44" rx="10" fill="#c9b586" stroke="#5c4a26" stroke-width="5"/><path d="M84 30 Q100 8 116 30 Q116 46 100 46 Q84 46 84 30Z" fill="#ff7a2f"/></svg>`,
  },
  inkWraith: {
    name: 'Ink Wraith', hp: [28, 36],
    moves: [
      { kind: 'attack', n: 8, w: 4 },
      { kind: 'weak', n: 2, w: 3 },
      { kind: 'attack', n: 5, hits: 2, w: 3 },
    ],
    art: `<svg viewBox="0 0 200 240"><path d="M100 10 C60 10 44 52 44 96 L44 210 L64 186 L82 214 L100 188 L118 214 L136 186 L156 210 L156 96 C156 52 140 10 100 10Z" fill="#2c2140" stroke="#120b22" stroke-width="5"/><path d="M100 34 C76 34 64 58 64 84 C64 112 80 128 100 128 C120 128 136 112 136 84 C136 58 124 34 100 34Z" fill="#17102a"/><circle cx="84" cy="82" r="7" fill="#b18cff"/><circle cx="116" cy="82" r="7" fill="#b18cff"/><path d="M84 108 Q100 118 116 108" stroke="#b18cff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M52 140 Q26 160 30 196 M148 140 Q174 160 170 196" stroke="#2c2140" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="100" cy="158" r="10" fill="#b18cff" opacity=".85"/><path d="M70 196 l0 22 M100 200 l0 26 M130 196 l0 22" stroke="#120b22" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
  taxHound: {
    name: 'Tax Hound', hp: [25, 32],
    moves: [
      { kind: 'attack', n: 7, w: 4 },
      { kind: 'attack', n: 4, hits: 2, w: 4 },
      { kind: 'buff', n: 2, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><ellipse cx="98" cy="146" rx="66" ry="42" fill="#4a3226" stroke="#241408" stroke-width="5"/><path d="M140 118 L186 96 L196 122 L160 150 L138 146Z" fill="#5c4030" stroke="#241408" stroke-width="5"/><path d="M146 104 L138 66 L166 88Z" fill="#3a2618" stroke="#241408" stroke-width="4"/><circle cx="168" cy="112" r="7" fill="#ff5a4e"/><path d="M176 128 L188 140 L172 142 L182 150 L164 148" stroke="#fff3d6" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="52" y="176" width="17" height="52" rx="8" fill="#3a2618"/><rect x="122" y="176" width="17" height="52" rx="8" fill="#3a2618"/><path d="M36 128 Q6 108 14 76" stroke="#4a3226" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M58 112 L72 92 L84 112 L98 90 L110 112 L124 92 L134 112" stroke="#f5c542" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cx="96" cy="150" r="12" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/></svg>`,
  },
  coinMimic: {
    name: 'Coin Mimic', hp: [32, 40],
    moves: [
      { kind: 'attack', n: 9, w: 4 },
      { kind: 'guard', n: 10, w: 3 },
      { kind: 'attack', n: 6, hits: 2, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><rect x="34" y="96" width="132" height="96" rx="14" fill="#7a4a1e" stroke="#3a2205" stroke-width="5"/><path d="M34 110 Q100 40 166 110 L166 96 L34 96Z" fill="#96602a" stroke="#3a2205" stroke-width="5"/><path d="M40 112 L58 134 L74 114 L90 136 L106 114 L122 136 L138 114 L154 134 L162 112" fill="#fff3d6" stroke="#3a2205" stroke-width="3"/><rect x="88" y="128" width="24" height="34" rx="6" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/><circle cx="100" cy="142" r="6" fill="#571f04"/><circle cx="66" cy="82" r="10" fill="#fff3d6" stroke="#3a2205" stroke-width="4"/><circle cx="134" cy="82" r="10" fill="#fff3d6" stroke="#3a2205" stroke-width="4"/><circle cx="66" cy="84" r="4.5" fill="#241408"/><circle cx="134" cy="84" r="4.5" fill="#241408"/><circle cx="52" cy="206" r="14" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/><circle cx="148" cy="206" r="14" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/><text x="52" y="213" text-anchor="middle" font-size="16" font-weight="900" fill="#571f04">$</text><text x="148" y="213" text-anchor="middle" font-size="16" font-weight="900" fill="#571f04">$</text></svg>`,
  },
  bailiff: {
    name: 'The Bailiff', hp: [86, 98], elite: true,
    moves: [
      { kind: 'attack', n: 13, w: 4 },
      { kind: 'attack', n: 6, hits: 3, w: 3 },
      { kind: 'guard', n: 16, w: 2 },
      { kind: 'buff', n: 3, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><path d="M62 96 L138 96 L150 232 L50 232Z" fill="#233140" stroke="#0d141d" stroke-width="5"/><rect x="62" y="96" width="76" height="18" fill="#f5c542"/><circle cx="100" cy="66" r="34" fill="#d9c9a3" stroke="#5c4a26" stroke-width="5"/><rect x="58" y="30" width="84" height="16" rx="6" fill="#141c26"/><rect x="74" y="2" width="52" height="32" rx="6" fill="#1d2938"/><circle cx="86" cy="64" r="6" fill="#ff5a4e"/><circle cx="114" cy="64" r="6" fill="#ff5a4e"/><path d="M82 86 Q100 78 118 86" stroke="#5c4a26" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M138 110 L176 74" stroke="#d9c9a3" stroke-width="13" stroke-linecap="round"/><circle cx="182" cy="64" r="17" fill="none" stroke="#f5c542" stroke-width="8"/><path d="M182 81 L182 116 M182 102 L198 102 M182 116 L196 116" stroke="#f5c542" stroke-width="8" stroke-linecap="round"/><path d="M62 116 L34 158" stroke="#233140" stroke-width="15" stroke-linecap="round"/><circle cx="100" cy="150" r="14" fill="#f5c542" stroke="#8a5a12" stroke-width="4"/><text x="100" y="158" text-anchor="middle" font-size="17" font-weight="900" fill="#571f04">§</text></svg>`,
  },
  auditor: {
    name: 'The Auditor', hp: [155, 155], boss: true,
    moves: [
      { kind: 'attack', n: 14, w: 4 },
      { kind: 'attack', n: 7, hits: 3, w: 3 },
      { kind: 'guard', n: 20, w: 2 },
      { kind: 'buff', n: 3, w: 2 },
      { kind: 'weak', n: 2, w: 2 },
    ],
    art: `<svg viewBox="0 0 200 240"><path d="M100 26 C64 26 50 66 50 108 L42 234 L158 234 L150 108 C150 66 136 26 100 26Z" fill="#3d2c14" stroke="#1d1204" stroke-width="5"/><path d="M100 26 C78 26 68 52 68 78 C68 104 82 120 100 120 C118 120 132 104 132 78 C132 52 122 26 100 26Z" fill="#171008"/><circle cx="86" cy="74" r="7" fill="#ffb37a"/><circle cx="114" cy="74" r="7" fill="#ffb37a"/><path d="M84 100 Q100 92 116 100" stroke="#ffb37a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M64 30 L78 6 L92 26 L100 2 L108 26 L122 6 L136 30" stroke="#f5c542" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M52 128 L16 108 M148 128 L184 108" stroke="#3d2c14" stroke-width="15" stroke-linecap="round"/><path d="M16 108 L16 84 M4 84 L28 84 M6 84 L0 104 M26 84 L32 104" stroke="#f5c542" stroke-width="5" stroke-linecap="round"/><path d="M184 108 L184 84 M172 84 L196 84 M174 84 L168 104 M194 84 L200 104" stroke="#f5c542" stroke-width="5" stroke-linecap="round"/><path d="M0 104 Q16 118 32 104 M168 104 Q184 118 200 104" stroke="#f5c542" stroke-width="5" fill="none"/><rect x="76" y="140" width="48" height="62" rx="6" fill="#f3e2c2" stroke="#8a5a12" stroke-width="4"/><path d="M84 156 L116 156 M84 170 L116 170 M84 184 L104 184" stroke="#8a5a12" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="216" r="12" fill="#e5484d" stroke="#7a161c" stroke-width="4"/></svg>`,
  },
};

// Encounter tables by tower tier: early floors teach, late floors bite.
const ENCOUNTERS = {
  early: [['debtorGhost'], ['emberImp'], ['debtorGhost', 'emberImp'], ['taxHound']],
  mid: [['waxGolem'], ['inkWraith', 'emberImp'], ['coinMimic'], ['taxHound', 'debtorGhost'], ['inkWraith']],
  late: [['waxGolem', 'emberImp'], ['inkWraith', 'taxHound'], ['coinMimic', 'debtorGhost'], ['waxGolem', 'inkWraith']],
  elite: [['bailiff'], ['bailiff', 'emberImp']],
  boss: [['auditor']],
};

export function rollEncounter(rng, kind, floor) {
  if (kind === 'boss') return ENCOUNTERS.boss[0].slice();
  if (kind === 'elite') return rng.pick(ENCOUNTERS.elite).slice();
  const tier = floor <= 4 ? 'early' : floor <= 9 ? 'mid' : 'late';
  return rng.pick(ENCOUNTERS[tier]).slice();
}

// Floors make debtors tougher: a little more HP and harder hits as you climb.
export function spawnEnemy(rng, defId, floor) {
  const def = ENEMY_DEFS[defId];
  // The Auditor's ledger is fixed; elites scale gently, debtors fully.
  const rate = def.boss ? 0 : def.elite ? 0.025 : 0.04;
  const hpScale = 1 + Math.max(0, floor - 1) * rate;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    defId, name: def.name, art: def.art, elite: !!def.elite, boss: !!def.boss,
    hp: maxHp, maxHp, block: 0, strength: 0, weak: 0, mark: 0, burn: 0,
    dmgBonus: Math.floor(Math.max(0, floor - 1) / 4),
    intent: null, lastKind: null, enraged: false,
  };
}

// Roll the next intent, avoiding the same non-attack twice in a row so
// enemies keep pressure on instead of buffing forever.
export function rollIntent(rng, enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  let moves = def.moves;
  if (enemy.lastKind && enemy.lastKind !== 'attack') {
    const filtered = moves.filter((m) => m.kind !== enemy.lastKind);
    if (filtered.length) moves = filtered;
  }
  const move = rng.weighted(moves.map((m) => [m, m.w]));
  enemy.lastKind = move.kind;
  const intent = { kind: move.kind, hits: move.hits ?? 1 };
  intent.n = move.kind === 'attack' ? move.n + enemy.dmgBonus : move.n;
  enemy.intent = intent;
  return intent;
}

export function intentLabel(intent) {
  if (!intent) return { icon: '…', text: '', cls: 'calm' };
  switch (intent.kind) {
    case 'attack': return { icon: '⚔', text: intent.hits > 1 ? `${intent.n}×${intent.hits}` : `${intent.n}`, cls: '' };
    case 'guard': return { icon: '🛡', text: `${intent.n}`, cls: 'calm' };
    case 'buff': return { icon: '▲', text: `+${intent.n}`, cls: 'buff' };
    case 'weak': return { icon: '▼', text: `${intent.n}`, cls: 'buff' };
    default: return { icon: '?', text: '', cls: 'calm' };
  }
}
