// cards.js — every clause in the Ember Ledger, as data. combat.js reads the
// fx list and carries it out; nothing here touches the DOM.
//
// fx kinds: dmg, dmgAll, block, draw, energy, mark, markAll, burn, burnAll,
// weak, weakAll, strength, collect (base + per x Mark, consumes the Mark),
// doubleMark, heal, gold, thorns, regenBlock, markPerTurn, drawPerTurn,
// energyPerTurn. Flags: exhaust = "Spent" (gone for the fight),
// fading = burns away if still in hand at end of turn.

export const CARD_DEFS = {
  // ---- starter deck ----
  strike: {
    name: 'Strike', cost: 1, type: 'attack', rarity: 'starter', art: '⚔', target: 'enemy',
    text: 'Deal <b>7</b> damage.',
    fx: [{ k: 'dmg', n: 7 }],
    up: { text: 'Deal <b>10</b> damage.', fx: [{ k: 'dmg', n: 10 }] },
  },
  guard: {
    name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', art: '🛡', target: 'self',
    text: 'Gain <b>7</b> Block.',
    fx: [{ k: 'block', n: 7 }],
    up: { text: 'Gain <b>10</b> Block.', fx: [{ k: 'block', n: 10 }] },
  },
  waxBrand: {
    name: 'Wax Brand', cost: 1, type: 'attack', rarity: 'starter', art: '✦', target: 'enemy',
    text: 'Deal <b>3</b> damage. Apply <b>3</b> Mark.',
    fx: [{ k: 'dmg', n: 3 }, { k: 'mark', n: 3 }],
    up: { text: 'Deal <b>5</b> damage. Apply <b>4</b> Mark.', fx: [{ k: 'dmg', n: 5 }, { k: 'mark', n: 4 }] },
  },

  // ---- common ----
  emberJab: {
    name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'common', art: '🔥', target: 'enemy',
    text: 'Deal <b>4</b> damage.',
    fx: [{ k: 'dmg', n: 4 }],
    up: { text: 'Deal <b>6</b> damage.', fx: [{ k: 'dmg', n: 6 }] },
  },
  twinSeals: {
    name: 'Twin Seals', cost: 1, type: 'attack', rarity: 'common', art: '⚖', target: 'enemy',
    text: 'Deal <b>4</b> damage twice.',
    fx: [{ k: 'dmg', n: 4, hits: 2 }],
    up: { text: 'Deal <b>6</b> damage twice.', fx: [{ k: 'dmg', n: 6, hits: 2 }] },
  },
  heavyClause: {
    name: 'Heavy Clause', cost: 2, type: 'attack', rarity: 'common', art: '📜', target: 'enemy',
    text: 'Deal <b>14</b> damage.',
    fx: [{ k: 'dmg', n: 14 }],
    up: { text: 'Deal <b>19</b> damage.', fx: [{ k: 'dmg', n: 19 }] },
  },
  sweepingLedger: {
    name: 'Sweeping Ledger', cost: 1, type: 'attack', rarity: 'common', art: '🌪', target: 'all',
    text: 'Deal <b>5</b> damage to ALL enemies.',
    fx: [{ k: 'dmgAll', n: 5 }],
    up: { text: 'Deal <b>8</b> damage to ALL enemies.', fx: [{ k: 'dmgAll', n: 8 }] },
  },
  kindle: {
    name: 'Kindle', cost: 1, type: 'skill', rarity: 'common', art: '🕯', target: 'enemy',
    text: 'Apply <b>5</b> Burn. Burn ticks at the start of their turn.',
    fx: [{ k: 'burn', n: 5 }],
    up: { text: 'Apply <b>8</b> Burn. Burn ticks at the start of their turn.', fx: [{ k: 'burn', n: 8 }] },
  },
  paperShield: {
    name: 'Paper Shield', cost: 1, type: 'skill', rarity: 'common', art: '🧾', target: 'self',
    text: 'Gain <b>8</b> Block.',
    fx: [{ k: 'block', n: 8 }],
    up: { text: 'Gain <b>11</b> Block.', fx: [{ k: 'block', n: 11 }] },
  },
  secondLook: {
    name: 'Second Look', cost: 1, type: 'skill', rarity: 'common', art: '👁', target: 'self',
    text: 'Draw <b>2</b> cards.',
    fx: [{ k: 'draw', n: 2 }],
    up: { text: 'Draw <b>3</b> cards.', fx: [{ k: 'draw', n: 3 }] },
  },
  stoke: {
    name: 'Stoke the Coals', cost: 0, type: 'skill', rarity: 'common', art: '♨', target: 'self', exhaust: true,
    text: 'Gain <b>1</b> Energy. <i>Spent.</i>',
    fx: [{ k: 'energy', n: 1 }],
    up: { text: 'Gain <b>2</b> Energy. <i>Spent.</i>', fx: [{ k: 'energy', n: 2 }] },
  },
  smudge: {
    name: 'Smudge the Ink', cost: 1, type: 'skill', rarity: 'common', art: '🌫', target: 'enemy',
    text: 'Apply <b>2</b> Weak. Gain <b>4</b> Block.',
    fx: [{ k: 'weak', n: 2 }, { k: 'block', n: 4 }],
    up: { text: 'Apply <b>3</b> Weak. Gain <b>6</b> Block.', fx: [{ k: 'weak', n: 3 }, { k: 'block', n: 6 }] },
  },
  tally: {
    name: 'Tally Marks', cost: 1, type: 'skill', rarity: 'common', art: '✎', target: 'all',
    text: 'Apply <b>2</b> Mark to ALL enemies.',
    fx: [{ k: 'markAll', n: 2 }],
    up: { text: 'Apply <b>3</b> Mark to ALL enemies.', fx: [{ k: 'markAll', n: 3 }] },
  },
  redInk: {
    name: 'Red Ink', cost: 1, type: 'skill', rarity: 'common', art: '✒', target: 'enemy',
    text: 'Apply <b>4</b> Mark. Draw <b>1</b> card.',
    fx: [{ k: 'mark', n: 4 }, { k: 'draw', n: 1 }],
    up: { text: 'Apply <b>6</b> Mark. Draw <b>1</b> card.', fx: [{ k: 'mark', n: 6 }, { k: 'draw', n: 1 }] },
  },
  waxArmor: {
    name: 'Wax Armor', cost: 2, type: 'skill', rarity: 'common', art: '🐚', target: 'self',
    text: 'Gain <b>13</b> Block.',
    fx: [{ k: 'block', n: 13 }],
    up: { text: 'Gain <b>17</b> Block.', fx: [{ k: 'block', n: 17 }] },
  },
  ashfall: {
    name: 'Ashfall', cost: 2, type: 'attack', rarity: 'common', art: '🌋', target: 'all',
    text: 'Deal <b>4</b> damage and apply <b>3</b> Burn to ALL enemies.',
    fx: [{ k: 'dmgAll', n: 4 }, { k: 'burnAll', n: 3 }],
    up: { text: 'Deal <b>6</b> damage and apply <b>5</b> Burn to ALL enemies.', fx: [{ k: 'dmgAll', n: 6 }, { k: 'burnAll', n: 5 }] },
  },
  foreclose: {
    name: 'Foreclose', cost: 2, type: 'attack', rarity: 'common', art: '💰', target: 'enemy',
    text: 'Collect: deal <b>6</b> + <b>4</b> per Mark, consuming the Mark.',
    fx: [{ k: 'collect', base: 6, per: 4 }],
    up: { text: 'Collect: deal <b>9</b> + <b>5</b> per Mark, consuming the Mark.', fx: [{ k: 'collect', base: 9, per: 5 }] },
  },

  // ---- uncommon ----
  interestDue: {
    name: 'Interest Due', cost: 1, type: 'attack', rarity: 'uncommon', art: '⏳', target: 'enemy',
    text: 'Collect: deal <b>3</b> per Mark, consuming it. Draw <b>1</b>.',
    fx: [{ k: 'collect', base: 0, per: 3 }, { k: 'draw', n: 1 }],
    up: { text: 'Collect: deal <b>4</b> per Mark, consuming it. Draw <b>1</b>.', fx: [{ k: 'collect', base: 0, per: 4 }, { k: 'draw', n: 1 }] },
  },
  quillstorm: {
    name: 'Quillstorm', cost: 2, type: 'attack', rarity: 'uncommon', art: '🪶', target: 'enemy',
    text: 'Deal <b>4</b> damage 3 times.',
    fx: [{ k: 'dmg', n: 4, hits: 3 }],
    up: { text: 'Deal <b>5</b> damage 3 times.', fx: [{ k: 'dmg', n: 5, hits: 3 }] },
  },
  compoundInterest: {
    name: 'Compound Interest', cost: 2, type: 'power', rarity: 'uncommon', art: '📈', target: 'self',
    text: 'At the start of your turn, apply <b>1</b> Mark to ALL enemies.',
    fx: [{ k: 'markPerTurn', n: 1 }],
    up: { cost: 1, text: 'At the start of your turn, apply <b>1</b> Mark to ALL enemies.', fx: [{ k: 'markPerTurn', n: 1 }] },
  },
  ironLedger: {
    name: 'Iron Ledger', cost: 2, type: 'power', rarity: 'uncommon', art: '📕', target: 'self',
    text: 'At the start of your turn, gain <b>4</b> Block.',
    fx: [{ k: 'regenBlock', n: 4 }],
    up: { text: 'At the start of your turn, gain <b>6</b> Block.', fx: [{ k: 'regenBlock', n: 6 }] },
  },
  thornQuill: {
    name: 'Thorn Quill', cost: 1, type: 'skill', rarity: 'uncommon', art: '🌵', target: 'self',
    text: 'Gain <b>6</b> Block and <b>3</b> Thorns this fight.',
    fx: [{ k: 'block', n: 6 }, { k: 'thorns', n: 3 }],
    up: { text: 'Gain <b>8</b> Block and <b>5</b> Thorns this fight.', fx: [{ k: 'block', n: 8 }, { k: 'thorns', n: 5 }] },
  },
  phoenixClause: {
    name: 'Phoenix Clause', cost: 2, type: 'skill', rarity: 'uncommon', art: '🪽', target: 'self', exhaust: true,
    text: 'Heal <b>9</b> HP. <i>Spent.</i>',
    fx: [{ k: 'heal', n: 9 }],
    up: { text: 'Heal <b>14</b> HP. <i>Spent.</i>', fx: [{ k: 'heal', n: 14 }] },
  },
  sealOfRuin: {
    name: 'Seal of Ruin', cost: 3, type: 'attack', rarity: 'uncommon', art: '☠', target: 'enemy', exhaust: true,
    text: 'Deal <b>24</b> damage. <i>Spent.</i>',
    fx: [{ k: 'dmg', n: 24 }],
    up: { text: 'Deal <b>32</b> damage. <i>Spent.</i>', fx: [{ k: 'dmg', n: 32 }] },
  },
  doubleEntry: {
    name: 'Double Entry', cost: 1, type: 'skill', rarity: 'uncommon', art: '⧉', target: 'enemy',
    text: 'Double the enemy\'s Mark. Draw <b>1</b> card.',
    fx: [{ k: 'doubleMark' }, { k: 'draw', n: 1 }],
    up: { cost: 0, text: 'Double the enemy\'s Mark. Draw <b>1</b> card.', fx: [{ k: 'doubleMark' }, { k: 'draw', n: 1 }] },
  },
  fleetingNote: {
    name: 'Fleeting Note', cost: 0, type: 'skill', rarity: 'uncommon', art: '🍂', target: 'self', fading: true,
    text: 'Draw <b>2</b> cards. <i>Fading.</i>',
    fx: [{ k: 'draw', n: 2 }],
    up: { text: 'Draw <b>3</b> cards. <i>Fading.</i>', fx: [{ k: 'draw', n: 3 }] },
  },
  muscleClause: {
    name: 'Muscle Clause', cost: 1, type: 'power', rarity: 'uncommon', art: '💪', target: 'self',
    text: 'Gain <b>2</b> Strength. Attacks hit harder.',
    fx: [{ k: 'strength', n: 2 }],
    up: { text: 'Gain <b>3</b> Strength. Attacks hit harder.', fx: [{ k: 'strength', n: 3 }] },
  },

  // ---- rare ----
  finalAudit: {
    name: 'Final Audit', cost: 3, type: 'attack', rarity: 'rare', art: '⚡', target: 'all', exhaust: true,
    text: 'Deal <b>11</b> damage and apply <b>5</b> Burn to ALL enemies. <i>Spent.</i>',
    fx: [{ k: 'dmgAll', n: 11 }, { k: 'burnAll', n: 5 }],
    up: { text: 'Deal <b>15</b> damage and apply <b>7</b> Burn to ALL enemies. <i>Spent.</i>', fx: [{ k: 'dmgAll', n: 15 }, { k: 'burnAll', n: 7 }] },
  },
  grandLedger: {
    name: 'The Grand Ledger', cost: 3, type: 'power', rarity: 'rare', art: '👑', target: 'self',
    text: 'Gain <b>1</b> Energy at the start of each turn.',
    fx: [{ k: 'energyPerTurn', n: 1 }],
    up: { cost: 2, text: 'Gain <b>1</b> Energy at the start of each turn.', fx: [{ k: 'energyPerTurn', n: 1 }] },
  },
  collectorsHeart: {
    name: "Collector's Heart", cost: 2, type: 'power', rarity: 'rare', art: '❤', target: 'self',
    text: 'Gain <b>2</b> Strength. Heal <b>5</b> HP.',
    fx: [{ k: 'strength', n: 2 }, { k: 'heal', n: 5 }],
    up: { text: 'Gain <b>3</b> Strength. Heal <b>8</b> HP.', fx: [{ k: 'strength', n: 3 }, { k: 'heal', n: 8 }] },
  },
  hundredSeals: {
    name: 'Hundred Seals', cost: 2, type: 'attack', rarity: 'rare', art: '🎴', target: 'enemy',
    text: 'Deal <b>3</b> damage 5 times.',
    fx: [{ k: 'dmg', n: 3, hits: 5 }],
    up: { text: 'Deal <b>4</b> damage 5 times.', fx: [{ k: 'dmg', n: 4, hits: 5 }] },
  },
  openBook: {
    name: 'Open Book', cost: 2, type: 'power', rarity: 'rare', art: '📖', target: 'self',
    text: 'Draw <b>1</b> extra card at the start of each turn.',
    fx: [{ k: 'drawPerTurn', n: 1 }],
    up: { cost: 1, text: 'Draw <b>1</b> extra card at the start of each turn.', fx: [{ k: 'drawPerTurn', n: 1 }] },
  },
};

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { id, up: upgraded, uid: uidCounter++ };
}

export function cardView(inst) {
  const def = CARD_DEFS[inst.id];
  if (!inst.up) return { ...def, id: inst.id, up: false, uid: inst.uid };
  return {
    ...def, id: inst.id, up: true, uid: inst.uid,
    name: def.name + '+',
    cost: def.up.cost ?? def.cost,
    text: def.up.text,
    fx: def.up.fx,
  };
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('strike'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('guard'));
  deck.push(makeCard('waxBrand'));
  return deck;
}

const POOL = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity !== 'starter');

// Draft/shop offers: rarity-weighted, no duplicates within one offer.
export function rollCardOffers(rng, count, eliteBonus = false) {
  const offers = [];
  let guard = 0;
  while (offers.length < count && guard++ < 200) {
    const rarity = rng.weighted(eliteBonus
      ? [['common', 45], ['uncommon', 40], ['rare', 15]]
      : [['common', 62], ['uncommon', 30], ['rare', 8]]);
    const ofRarity = POOL.filter((id) => CARD_DEFS[id].rarity === rarity && !offers.includes(id));
    if (ofRarity.length) offers.push(rng.pick(ofRarity));
  }
  return offers;
}

export function cardPrice(id, rng) {
  const base = { common: 48, uncommon: 78, rare: 150 }[CARD_DEFS[id].rarity] ?? 50;
  return base + rng.int(-8, 12);
}

// ---- relics: passive trinkets guarded by elites, sold in shops ----
export const RELIC_DEFS = {
  emberSeal: { name: 'Ember Seal', art: '🔶', text: 'Gain 1 extra Energy on the first turn of each fight.' },
  ashCloak: { name: 'Ash Cloak', art: '🧥', text: 'Start each fight with 7 Block.' },
  ledgerStone: { name: 'Ledger Stone', art: '🪨', text: 'Draw 2 extra cards on the first turn of each fight.' },
  waxHeart: { name: 'Wax Heart', art: '🫀', text: 'Raise max HP by 12 and heal 12.' },
  brassKey: { name: 'Brass Key', art: '🗝', text: 'Shop prices are 25% lower.' },
  coinPurse: { name: 'Coin Purse', art: '👛', text: 'Earn 30% more gold from fights.' },
  thornBrooch: { name: 'Thorn Brooch', art: '📌', text: 'Attackers take 3 damage back.' },
  phoenixInk: { name: 'Phoenix Ink', art: '🖋', text: 'Once per run, survive death at 30% HP.' },
};

export function rollRelic(rng, owned) {
  const left = Object.keys(RELIC_DEFS).filter((id) => !owned.includes(id));
  return left.length ? rng.pick(left) : null;
}
