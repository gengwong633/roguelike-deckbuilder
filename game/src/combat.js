// combat.js — the fight itself: energy, hands, intents carried out, and the
// Mark -> Collect -> Burn engine. Pure state in, events out; render.js turns
// events into damage numbers and shakes, audio.js into bleeps.

import { cardView } from './cards.js';
import { rollEncounter, spawnEnemy, rollIntent } from './enemies.js';

export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;
export const HAND_LIMIT = 10;

export function aliveEnemies(G) {
  return G.combat.enemies.filter((e) => e.hp > 0);
}

export function startCombat(G, kind) {
  const floor = G.floor;
  const enemyIds = rollEncounter(G.rng, kind, floor);
  const C = {
    kind,
    enemies: enemyIds.map((id) => spawnEnemy(G.rng, id, floor)),
    drawPile: G.rng.shuffle(G.player.deck.map((c) => ({ ...c }))),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    playerBlock: 0,
    playerStrength: 0,
    playerWeak: 0,
    powers: { regenBlock: 0, markPerTurn: 0, drawPerTurn: 0, energyPerTurn: 0, thorns: 0 },
    turn: 1,
    over: null,
    log: [],
    goldBonus: 0,
  };
  G.combat = C;
  if (G.player.relics.includes('thornBrooch')) C.powers.thorns += 3;
  if (G.player.relics.includes('ashCloak')) C.playerBlock += 7;
  if (G.player.relics.includes('emberSeal')) C.energy += 1;
  const openingDraw = HAND_SIZE + (G.player.relics.includes('ledgerStone') ? 2 : 0);
  drawCards(G, openingDraw, []);
  for (const enemy of C.enemies) rollIntent(G.rng, enemy);
  log(G, kind === 'boss' ? 'The Auditor opens your ledger.' : 'Debtors block the stair!');
  return C;
}

function log(G, line) {
  G.combat.log.push(line);
  if (G.combat.log.length > 4) G.combat.log.shift();
}

export function drawCards(G, n, events) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.drawPile.length === 0) {
      if (C.discardPile.length === 0) return;
      C.drawPile = G.rng.shuffle(C.discardPile);
      C.discardPile = [];
      events.push({ type: 'info', who: 'deck', text: 'Reshuffled' });
    }
    const card = C.drawPile.pop();
    if (C.hand.length >= HAND_LIMIT) C.discardPile.push(card);
    else C.hand.push(card);
  }
}

// Damage into a fighter with Block. Returns hp actually lost.
function dealDamage(G, target, amount, events, who) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const lost = amount - blocked;
  target.hp -= lost;
  if (who !== 'player') G.stats.damageDealt += lost;
  events.push({ type: 'dmg', who, n: lost, blocked });
  if (lost >= 14) events.push({ type: 'sfx', name: 'bigHit' });
  else if (lost > 0) events.push({ type: 'sfx', name: 'hit' });
  else events.push({ type: 'sfx', name: 'block' });
  return lost;
}

function playerAsTarget(G) {
  // Adapter so dealDamage can chew on the player's hp/block in place.
  return {
    get hp() { return G.player.hp; },
    set hp(v) { G.player.hp = v; },
    get block() { return G.combat.playerBlock; },
    set block(v) { G.combat.playerBlock = v; },
  };
}

function checkCombatEnd(G, events) {
  const C = G.combat;
  if (C.over) return true;
  if (G.player.hp <= 0) {
    if (G.player.relics.includes('phoenixInk') && !G.player.phoenixUsed) {
      G.player.phoenixUsed = true;
      G.player.hp = Math.ceil(G.player.maxHp * 0.3);
      events.push({ type: 'info', who: 'player', text: 'Phoenix Ink!' });
      events.push({ type: 'heal', who: 'player', n: G.player.hp });
      log(G, 'Phoenix Ink rewrites your death.');
      return false;
    }
    G.player.hp = 0;
    C.over = 'lose';
    events.push({ type: 'defeat' });
    return true;
  }
  if (aliveEnemies(G).length === 0) {
    C.over = 'win';
    events.push({ type: 'victory' });
    return true;
  }
  return false;
}

function enemyIndex(G, enemy) {
  return G.combat.enemies.indexOf(enemy);
}

function applyFx(G, fx, target, events) {
  const C = G.combat;
  const attackBoost = C.playerStrength;
  const weakFactor = C.playerWeak > 0 ? 0.75 : 1;
  const scaled = (n) => Math.floor((n + attackBoost) * weakFactor);
  for (const f of fx) {
    if (checkCombatEnd(G, events)) return;
    switch (f.k) {
      case 'dmg': {
        const hits = f.hits ?? 1;
        for (let h = 0; h < hits && target.hp > 0; h++) {
          dealDamage(G, target, scaled(f.n), events, `enemy${enemyIndex(G, target)}`);
        }
        break;
      }
      case 'dmgAll':
        for (const e of aliveEnemies(G)) dealDamage(G, e, scaled(f.n), events, `enemy${enemyIndex(G, e)}`);
        break;
      case 'collect': {
        const total = f.base + f.per * target.mark;
        events.push({ type: 'info', who: `enemy${enemyIndex(G, target)}`, text: `Collect ${target.mark} Mark!` });
        target.mark = 0;
        dealDamage(G, target, scaled(total), events, `enemy${enemyIndex(G, target)}`);
        break;
      }
      case 'block':
        C.playerBlock += f.n;
        events.push({ type: 'block', who: 'player', n: f.n });
        break;
      case 'draw': drawCards(G, f.n, events); break;
      case 'energy':
        C.energy += f.n;
        events.push({ type: 'info', who: 'player', text: `+${f.n} Energy` });
        break;
      case 'mark':
        target.mark += f.n;
        events.push({ type: 'info', who: `enemy${enemyIndex(G, target)}`, text: `+${f.n} Mark` });
        break;
      case 'markAll':
        for (const e of aliveEnemies(G)) {
          e.mark += f.n;
          events.push({ type: 'info', who: `enemy${enemyIndex(G, e)}`, text: `+${f.n} Mark` });
        }
        break;
      case 'doubleMark':
        target.mark *= 2;
        events.push({ type: 'info', who: `enemy${enemyIndex(G, target)}`, text: `Mark ×2 = ${target.mark}` });
        break;
      case 'burn':
        target.burn += f.n;
        events.push({ type: 'info', who: `enemy${enemyIndex(G, target)}`, text: `+${f.n} Burn` });
        events.push({ type: 'sfx', name: 'burn' });
        break;
      case 'burnAll':
        for (const e of aliveEnemies(G)) {
          e.burn += f.n;
          events.push({ type: 'info', who: `enemy${enemyIndex(G, e)}`, text: `+${f.n} Burn` });
        }
        events.push({ type: 'sfx', name: 'burn' });
        break;
      case 'weak':
        target.weak += f.n;
        events.push({ type: 'info', who: `enemy${enemyIndex(G, target)}`, text: `Weak ${f.n}` });
        break;
      case 'strength':
        C.playerStrength += f.n;
        events.push({ type: 'info', who: 'player', text: `+${f.n} Strength` });
        break;
      case 'heal': {
        const healed = Math.min(f.n, G.player.maxHp - G.player.hp);
        G.player.hp += healed;
        events.push({ type: 'heal', who: 'player', n: healed });
        events.push({ type: 'sfx', name: 'heal' });
        break;
      }
      case 'thorns': C.powers.thorns += f.n; break;
      case 'regenBlock': C.powers.regenBlock += f.n; break;
      case 'markPerTurn': C.powers.markPerTurn += f.n; break;
      case 'drawPerTurn': C.powers.drawPerTurn += f.n; break;
      case 'energyPerTurn': C.powers.energyPerTurn += f.n; break;
      default: break;
    }
  }
}

// Play hand[handIdx] at enemies[targetIdx] (target ignored for self/all cards).
export function playCard(G, handIdx, targetIdx) {
  const C = G.combat;
  const events = [];
  if (C.over) return events;
  const inst = C.hand[handIdx];
  if (!inst) return events;
  const view = cardView(inst);
  if (view.cost > C.energy) {
    events.push({ type: 'info', who: 'player', text: 'Not enough Energy' });
    return events;
  }
  let target = null;
  if (view.target === 'enemy') {
    target = C.enemies[targetIdx];
    if (!target || target.hp <= 0) return events;
  }
  C.energy -= view.cost;
  C.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  events.push({ type: 'sfx', name: 'playCard' });
  log(G, `You invoke ${view.name}.`);
  applyFx(G, view.fx, target, events);
  if (view.type === 'power' || view.exhaust) C.exhaustPile.push(inst);
  else C.discardPile.push(inst);
  checkCombatEnd(G, events);
  return events;
}

function enemyActs(G, enemy, events) {
  const C = G.combat;
  const intent = enemy.intent;
  const who = `enemy${enemyIndex(G, enemy)}`;
  if (!intent) return;
  if (intent.kind === 'attack') {
    const per = Math.floor((intent.n + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1));
    log(G, `${enemy.name} attacks for ${per}${intent.hits > 1 ? `×${intent.hits}` : ''}.`);
    for (let h = 0; h < intent.hits; h++) {
      dealDamage(G, playerAsTarget(G), per, events, 'player');
      if (C.powers.thorns > 0 && enemy.hp > 0) {
        dealDamage(G, enemy, C.powers.thorns, events, who);
      }
      if (checkCombatEnd(G, events)) return;
    }
  } else if (intent.kind === 'guard') {
    enemy.block += intent.n;
    events.push({ type: 'block', who, n: intent.n });
    log(G, `${enemy.name} braces behind ${intent.n} Block.`);
  } else if (intent.kind === 'buff') {
    enemy.strength += intent.n;
    events.push({ type: 'info', who, text: `+${intent.n} Strength` });
    log(G, `${enemy.name} grows bolder (+${intent.n} Strength).`);
  } else if (intent.kind === 'weak') {
    C.playerWeak += intent.n;
    events.push({ type: 'info', who: 'player', text: `Weak ${intent.n}` });
    log(G, `${enemy.name} smudges your ink (Weak ${intent.n}).`);
  }
}

// End the player's turn: discard, burn ticks, enemies act on their intents,
// then a fresh hand and fresh intents for the next round of planning.
export function endTurn(G) {
  const C = G.combat;
  const events = [];
  if (C.over) return events;
  events.push({ type: 'sfx', name: 'turn' });

  for (const inst of C.hand) {
    const view = cardView(inst);
    if (view.fading) {
      C.exhaustPile.push(inst);
      events.push({ type: 'info', who: 'player', text: `${view.name} fades` });
    } else {
      C.discardPile.push(inst);
    }
  }
  C.hand = [];
  if (C.playerWeak > 0) C.playerWeak--;

  for (const enemy of C.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.block = 0; // last turn's guard expires as its new turn begins
    if (enemy.burn > 0) {
      const tick = enemy.burn;
      enemy.burn = Math.max(0, enemy.burn - 1);
      enemy.hp -= tick;
      G.stats.damageDealt += tick;
      events.push({ type: 'dmg', who: `enemy${enemyIndex(G, enemy)}`, n: tick, blocked: 0, burn: true });
      events.push({ type: 'sfx', name: 'burn' });
      log(G, `${enemy.name} burns for ${tick}.`);
      if (checkCombatEnd(G, events)) return events;
      if (enemy.hp <= 0) continue;
    }
    enemyActs(G, enemy, events);
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
      enemy.enraged = true;
      enemy.strength += 3;
      events.push({ type: 'info', who: `enemy${enemyIndex(G, enemy)}`, text: 'ENRAGED +3 Strength' });
      log(G, 'The Auditor\'s seal cracks — ENRAGED!');
    }
    if (checkCombatEnd(G, events)) return events;
  }

  C.turn++;
  C.playerBlock = 0;
  C.energy = C.maxEnergy + C.powers.energyPerTurn;
  if (C.powers.regenBlock > 0) C.playerBlock += C.powers.regenBlock;
  if (C.powers.markPerTurn > 0) {
    for (const e of aliveEnemies(G)) e.mark += C.powers.markPerTurn;
  }
  drawCards(G, HAND_SIZE + C.powers.drawPerTurn, events);
  for (const enemy of aliveEnemies(G)) rollIntent(G.rng, enemy);
  log(G, `Turn ${C.turn} — read their intents.`);
  return events;
}

// Gold for winning this fight, before the coin purse's cut.
export function combatGoldReward(G) {
  const C = G.combat;
  let gold = C.kind === 'elite' ? G.rng.int(38, 55) : C.kind === 'boss' ? 0 : G.rng.int(14, 26);
  gold += C.goldBonus;
  if (G.player.relics.includes('coinPurse')) gold = Math.round(gold * 1.3);
  return gold;
}
