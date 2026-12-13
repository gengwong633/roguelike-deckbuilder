// main.js — the run itself: title -> tower map -> rooms (fight, elite,
// shrine, shop, event) -> draft -> climb, until the Auditor or the grave.
// Also hosts the deterministic ?shot= scenes used for screenshots.

import { makeRng, randomSeed } from './rng.js';
import { starterDeck, makeCard, cardView, rollCardOffers, cardPrice, rollRelic, RELIC_DEFS } from './cards.js';
import { spawnEnemy } from './enemies.js';
import { generateMap } from './map.js';
import { startCombat, playCard, endTurn, aliveEnemies, combatGoldReward } from './combat.js';
import { render, showFloaters } from './render.js';
import { bindInput, fitStage } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
let G = null;

function newRun(seed) {
  const rng = makeRng(seed);
  G = {
    seed, rng,
    screen: 'title',
    overlay: null,
    message: null,
    player: {
      hp: 80, maxHp: 80, gold: 99,
      deck: starterDeck(), relics: [], phoenixUsed: false,
    },
    map: generateMap(rng),
    currentKey: null,
    floor: 1,
    combat: null,
    selectedCard: null,
    draft: null, shop: null, event: null, restMode: 'choose',
    endInfo: null,
    busy: false,
    muted: isMuted(),
    stats: { floorsCleared: 0, damageDealt: 0, cardsPlayed: 0, goldEarned: 0, elitesSlain: 0 },
  };
  return G;
}

function gainGold(n) {
  G.player.gold += n;
  if (n > 0) G.stats.goldEarned += n;
}

function heal(n) {
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + n);
}

function gainRelic(id) {
  if (!id || G.player.relics.includes(id)) return;
  G.player.relics.push(id);
  if (id === 'waxHeart') { G.player.maxHp += 12; heal(12); }
}

// ---- room flow ----

function enterNode(node) {
  node.visited = true;
  G.currentKey = node.key;
  G.floor = node.row + 1;
  G.message = null;
  for (const n of Object.values(G.map.nodes)) n.available = false;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    startCombat(G, node.type);
    G.screen = 'combat';
  } else if (node.type === 'rest') {
    G.restMode = 'choose';
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    openShop();
    G.screen = 'shop';
  } else if (node.type === 'event') {
    openEvent();
    G.screen = 'event';
  }
  render(G);
}

// The room is done: ink the roads onward and return to the chart.
function completeNode(message) {
  const node = G.map.nodes[G.currentKey];
  G.stats.floorsCleared = Math.max(G.stats.floorsCleared, node.row + 1);
  for (const nextKey of node.next) G.map.nodes[nextKey].available = true;
  G.message = message ?? 'Choose your next room. The Auditor waits at the top.';
  G.screen = 'map';
  render(G);
}

function openShop() {
  const discount = G.player.relics.includes('brassKey') ? 0.75 : 1;
  const items = rollCardOffers(G.rng, 4).map((id) => ({
    id, price: Math.round(cardPrice(id, G.rng) * discount), sold: false,
  }));
  const relicId = G.rng.chance(0.75) ? rollRelic(G.rng, G.player.relics) : null;
  G.shop = {
    items,
    relic: relicId ? { id: relicId, price: Math.round(G.rng.int(140, 175) * discount), sold: false } : null,
    removePrice: Math.round(75 * discount),
    removed: false,
  };
  G.message = null;
}

const EVENTS = [
  {
    title: 'The Wailing Vault', art: '🚪',
    text: 'A vault door weeps gold dust through its seams. Something inside is still paying interest, loudly.',
    choices: [
      { icon: '🔨', label: 'Force it open', desc: 'Gain 60–90 gold. Lose 6 HP to the alarm of teeth.',
        apply: () => { const g = G.rng.int(60, 90); gainGold(g); G.player.hp -= 6; return `The vault spills ${g} gold and bites you for 6 HP on the way out. Fair trade.`; } },
      { icon: '🕯', label: 'Leave an offering', desc: 'Pay 30 gold. Heal 12 HP in the quiet that follows.',
        apply: () => {
          if (G.player.gold < 30) return 'Your purse is too light. The vault keeps weeping, unimpressed.';
          G.player.gold -= 30; heal(12); return 'Coins hush the weeping. You rest in the hush and heal 12 HP.';
        } },
    ],
  },
  {
    title: 'Forgotten Shrine', art: '⛩',
    text: 'A shrine to a god of small print. Its candles are lit, though no one living tends them.',
    choices: [
      { icon: '🙏', label: 'Pray', desc: 'Heal 10 HP.',
        apply: () => { heal(10); return 'The small print, for once, is in your favour. Heal 10 HP.'; } },
      { icon: '💎', label: 'Pry out the gem', desc: 'Gain a relic (or 80 gold). Lose 8 HP.',
        apply: () => {
          G.player.hp -= 8;
          const relic = rollRelic(G.rng, G.player.relics);
          if (relic) { gainRelic(relic); return `The shrine objects, briefly, for 8 HP. You keep the ${RELIC_DEFS[relic].name}.`; }
          gainGold(80); return 'No relic left — only 80 gold and an 8 HP lesson.';
        } },
    ],
  },
  {
    title: "The Clerk's Landing", art: '🧑‍💼',
    text: 'A clerk of the Auditor sips tea among floating receipts. "Off the books," she says, "everything is negotiable."',
    choices: [
      { icon: '📜', label: 'Buy a clause', desc: 'Pay 40 gold for a strong card, sight unseen.',
        apply: () => {
          if (G.player.gold < 40) return '"Come back with coin, Collector." She returns to her tea.';
          G.player.gold -= 40;
          const id = rollCardOffers(G.rng, 1, true)[0];
          G.player.deck.push(makeCard(id));
          return `She slides you ${cardView({ id, up: false, uid: 0 }).name} and burns the receipt.`;
        } },
      { icon: '🗺', label: 'Ask directions', desc: 'She annotates one of your cards: upgrade it.',
        apply: () => {
          const candidates = G.player.deck.filter((c) => !c.up);
          if (!candidates.length) { heal(6); return 'Your ledger is already immaculate. She heals you 6 HP instead.'; }
          const card = G.rng.pick(candidates);
          card.up = true;
          return `Red ink, deft hand: ${cardView(card).name} is upgraded.`;
        } },
    ],
  },
  {
    title: 'Ember Bath', art: '♨',
    text: 'A bathhouse landing, steam curling off water the colour of weak tea and old coins.',
    choices: [
      { icon: '🛁', label: 'Soak', desc: 'Heal 18 HP.',
        apply: () => { heal(18); return 'The heat unknots a dozen floors of climbing. Heal 18 HP.'; } },
      { icon: '🍵', label: 'Drink deep', desc: 'Gain 6 max HP. Lose 6 HP now.',
        apply: () => { G.player.maxHp += 6; G.player.hp -= 6; return 'It tastes of pennies and resolve. +6 max HP, −6 HP.'; } },
    ],
  },
];

function openEvent() {
  const def = G.rng.pick(EVENTS);
  G.event = { title: def.title, art: def.art, text: def.text, choices: def.choices, result: null };
}

// ---- combat resolution ----

function presentEvents(events) {
  for (const ev of events) if (ev.type === 'sfx') sfx[ev.name]?.();
  render(G);
  showFloaters(G, events);
  if (G.combat?.over && !G.busy) {
    G.busy = true;
    const over = G.combat.over;
    setTimeout(() => {
      G.busy = false;
      G.selectedCard = null;
      if (over === 'lose') {
        sfx.defeat();
        G.endInfo = { win: false };
        G.screen = 'end';
        render(G);
      } else if (G.combat.kind === 'boss') {
        sfx.victory();
        G.stats.floorsCleared = 15;
        G.endInfo = { win: true };
        G.screen = 'end';
        render(G);
      } else {
        const gold = combatGoldReward(G);
        gainGold(gold);
        sfx.coin();
        let relic = null;
        if (G.combat.kind === 'elite') {
          G.stats.elitesSlain++;
          relic = rollRelic(G.rng, G.player.relics);
          gainRelic(relic);
        }
        G.draft = { choices: rollCardOffers(G.rng, 3, G.combat.kind === 'elite'), gold, relic };
        G.screen = 'draft';
        render(G);
      }
    }, 1050);
  }
}

function tryPlayCard(handIdx) {
  const C = G.combat;
  if (!C || C.over || G.busy) return;
  const inst = C.hand[handIdx];
  if (!inst) return;
  const view = cardView(inst);
  if (view.cost > C.energy) {
    showFloaters(G, [{ type: 'info', who: 'player', text: 'Not enough Energy' }]);
    return;
  }
  if (view.target === 'enemy') {
    const alive = aliveEnemies(G);
    if (alive.length === 1) {
      G.selectedCard = null;
      presentEvents(playCard(G, handIdx, C.enemies.indexOf(alive[0])));
      return;
    }
    G.selectedCard = G.selectedCard === handIdx ? null : handIdx;
    sfx.select();
    render(G);
    return;
  }
  G.selectedCard = null;
  presentEvents(playCard(G, handIdx, -1));
}

// ---- action dispatch ----

function onAction(action, data) {
  if (action === 'mute') {
    setMuted(!isMuted());
    G.muted = isMuted();
    render(G);
    return;
  }
  if (action === 'deck-view') { G.overlay = 'deck'; render(G); return; }
  if (action === 'overlay-close' || (action === 'escape' && G.overlay)) {
    G.overlay = null; render(G); return;
  }
  if (action === 'map-peek') {
    if (G.screen === 'combat') { G.overlay = G.overlay === 'map' ? null : 'map'; render(G); }
    return;
  }
  if (G.overlay) return;

  switch (action) {
    case 'start-run':
      G.screen = 'map';
      sfx.select();
      render(G);
      break;
    case 'play-again':
      newRun(randomSeed());
      G.screen = 'map';
      render(G);
      break;
    case 'confirm':
      if (G.screen === 'title') onAction('start-run', {});
      else if (G.screen === 'end') onAction('play-again', {});
      break;
    case 'map-node': {
      if (G.screen !== 'map') break;
      const node = G.map.nodes[data.key];
      if (node?.available) { sfx.select(); enterNode(node); }
      break;
    }
    case 'card':
      if (G.screen === 'combat') tryPlayCard(Number(data.idx));
      break;
    case 'enemy': {
      if (G.screen !== 'combat' || G.selectedCard === null || G.busy) break;
      const handIdx = G.selectedCard;
      G.selectedCard = null;
      presentEvents(playCard(G, handIdx, Number(data.idx)));
      break;
    }
    case 'hotkey-number': {
      if (G.screen !== 'combat') break;
      if (G.selectedCard !== null) onAction('enemy', { idx: data.n - 1 });
      else tryPlayCard(data.n - 1);
      break;
    }
    case 'escape':
      if (G.selectedCard !== null) { G.selectedCard = null; render(G); }
      break;
    case 'end-turn':
      if (G.screen === 'combat' && !G.busy && !G.combat.over) {
        G.selectedCard = null;
        presentEvents(endTurn(G));
      }
      break;
    case 'draft-pick':
      G.player.deck.push(makeCard(data.id));
      sfx.coin();
      completeNode(`Clause drafted. Your ledger holds ${G.player.deck.length} cards.`);
      break;
    case 'draft-skip':
      heal(4);
      completeNode('You walk away lighter, and heal 4 HP.');
      break;
    case 'rest-heal':
      heal(Math.round(G.player.maxHp * 0.3));
      sfx.heal();
      completeNode('Rested. The candles bow as you leave.');
      break;
    case 'rest-forge':
      G.restMode = 'forge';
      render(G);
      break;
    case 'upgrade-pick': {
      const card = G.player.deck.find((c) => c.uid === Number(data.uid));
      if (card && !card.up) {
        card.up = true;
        sfx.heal();
        completeNode(`${cardView(card).name} forged at the shrine.`);
      }
      break;
    }
    case 'shop-buy': {
      const item = G.shop.items[Number(data.idx)];
      if (item && !item.sold && G.player.gold >= item.price) {
        G.player.gold -= item.price;
        item.sold = true;
        G.player.deck.push(makeCard(item.id));
        G.message = `"A fine clause." ${cardView({ id: item.id, up: false, uid: 0 }).name} joins your ledger.`;
        sfx.coin();
        render(G);
      }
      break;
    }
    case 'shop-relic': {
      const relic = G.shop.relic;
      if (relic && !relic.sold && G.player.gold >= relic.price) {
        G.player.gold -= relic.price;
        relic.sold = true;
        gainRelic(relic.id);
        G.message = `${RELIC_DEFS[relic.id].name} is yours. No refunds, ever.`;
        sfx.coin();
        render(G);
      }
      break;
    }
    case 'shop-remove':
      if (!G.shop.removed && G.player.gold >= G.shop.removePrice) {
        G.screen = 'remove';
        render(G);
      }
      break;
    case 'remove-pick': {
      const idx = G.player.deck.findIndex((c) => c.uid === Number(data.uid));
      if (idx >= 0) {
        const [gone] = G.player.deck.splice(idx, 1);
        G.player.gold -= G.shop.removePrice;
        G.shop.removed = true;
        G.message = `${cardView(gone).name} is struck from the ledger.`;
        sfx.coin();
      }
      G.screen = 'shop';
      render(G);
      break;
    }
    case 'event-choice': {
      const choice = G.event.choices[Number(data.idx)];
      if (choice && !G.event.result) {
        G.event.result = choice.apply();
        if (G.player.hp <= 0) {
          G.player.hp = 0;
          G.endInfo = { win: false };
          G.screen = 'end';
          sfx.defeat();
        }
        render(G);
      }
      break;
    }
    case 'leave':
      if (G.screen === 'remove') { G.screen = 'shop'; render(G); }
      else if (G.screen === 'rest' && G.restMode === 'forge') { G.restMode = 'choose'; render(G); }
      else completeNode();
      break;
    default:
      break;
  }
}

// ---- deterministic screenshot scenes (?shot=combat|map|draft|boss) ----
// Real game state, arranged mid-run so a single frame shows the systems.

function shotCombat() {
  newRun(20261213);
  G.floor = 6;
  G.player.hp = 54; G.player.gold = 137;
  G.player.relics = ['emberSeal', 'ashCloak'];
  G.player.deck = [
    ...starterDeck(), makeCard('foreclose'), makeCard('kindle'),
    makeCard('tally'), makeCard('paperShield'), makeCard('twinSeals', true),
  ];
  startCombat(G, 'fight');
  const wraith = spawnEnemy(G.rng, 'inkWraith', 6);
  wraith.hp = 24; wraith.maxHp = 34; wraith.mark = 5; wraith.burn = 3;
  wraith.intent = { kind: 'attack', n: 11, hits: 1 };
  const golem = spawnEnemy(G.rng, 'waxGolem', 6);
  golem.hp = 38; golem.maxHp = 46; golem.mark = 2; golem.block = 6;
  golem.intent = { kind: 'attack', n: 7, hits: 2 };
  G.combat.enemies = [wraith, golem];
  G.combat.hand = [makeCard('waxBrand'), makeCard('foreclose'), makeCard('kindle'), makeCard('guard'), makeCard('twinSeals', true)];
  G.combat.drawPile = G.player.deck.slice(0, 7);
  G.combat.discardPile = G.player.deck.slice(7, 10);
  G.combat.exhaustPile = [makeCard('stoke')];
  G.combat.energy = 3; G.combat.playerBlock = 8;
  G.combat.log = ['Ink Wraith smudges your ink (Weak 1).', 'Turn 3 — read their intents.'];
  G.screen = 'combat';
}

function shotMap() {
  newRun(20261213);
  G.player.hp = 58; G.player.gold = 164;
  G.player.relics = ['emberSeal', 'ashCloak', 'coinPurse'];
  G.player.deck.push(makeCard('foreclose'), makeCard('kindle'), makeCard('tally'));
  // Walk one road up to floor 7, inking the path taken.
  let node = Object.values(G.map.nodes).find((n) => n.row === 0);
  for (let step = 0; step < 6 && node; step++) {
    node.visited = true;
    G.currentKey = node.key;
    const nexts = node.next.map((k) => G.map.nodes[k]);
    node = nexts[Math.min(1, nexts.length - 1)];
  }
  if (node) {
    node.visited = true;
    G.currentKey = node.key;
    G.floor = node.row + 1;
    for (const n of Object.values(G.map.nodes)) n.available = node.next.includes(n.key);
  }
  G.message = 'Floor 7 settled. Choose your next room — an elite guards a relic ahead.';
  G.screen = 'map';
}

function shotDraft() {
  newRun(20261213);
  G.floor = 5;
  G.player.hp = 49; G.player.gold = 186;
  G.player.relics = ['ashCloak'];
  gainRelic('emberSeal');
  G.draft = { choices: ['foreclose', 'compoundInterest', 'finalAudit'], gold: 47, relic: 'emberSeal' };
  G.screen = 'draft';
}

function shotBoss() {
  newRun(20261213);
  G.floor = 15;
  G.player.hp = 41; G.player.maxHp = 84; G.player.gold = 88;
  G.player.relics = ['emberSeal', 'ashCloak', 'thornBrooch'];
  G.player.deck = [
    ...starterDeck(), makeCard('foreclose', true), makeCard('finalAudit'),
    makeCard('compoundInterest'), makeCard('waxArmor'), makeCard('redInk'),
    makeCard('quillstorm'), makeCard('ironLedger'),
  ];
  startCombat(G, 'boss');
  const auditor = G.combat.enemies[0];
  auditor.hp = 121; auditor.mark = 6; auditor.burn = 4; auditor.strength = 3;
  auditor.intent = { kind: 'attack', n: 14, hits: 1 };
  G.combat.hand = [makeCard('foreclose', true), makeCard('redInk'), makeCard('waxArmor'), makeCard('strike'), makeCard('finalAudit')];
  G.combat.drawPile = G.player.deck.slice(0, 9);
  G.combat.discardPile = G.player.deck.slice(9, 13);
  G.combat.energy = 3; G.combat.playerBlock = 10;
  G.combat.powers.thorns = 3;
  G.combat.log = ['The Auditor grows bolder (+3 Strength).', 'Turn 4 — read their intents.'];
  G.screen = 'combat';
}

// ---- boot ----

const shot = params.get('shot');
if (shot === 'combat') shotCombat();
else if (shot === 'map') shotMap();
else if (shot === 'draft') shotDraft();
else if (shot === 'boss') shotBoss();
else newRun(Number(params.get('seed')) || randomSeed());

fitStage();
bindInput({ onAction });
render(G);
window.__emberLedger = () => G; // handy for play-testing in the console
