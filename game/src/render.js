// render.js — every screen as HTML: title, tower map, combat, draft, shop,
// shrine, event and the final settling of accounts. It only reads state;
// input.js owns clicks and keys, main.js owns the flow between screens.

import { cardView, CARD_DEFS, RELIC_DEFS } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_INFO, nodePos } from './map.js';

const PLAYER_ART = `<svg viewBox="0 0 200 240"><path d="M100 22 C70 22 56 54 56 92 L48 234 L152 234 L144 92 C144 54 130 22 100 22Z" fill="#1d3a38" stroke="#0a1c1a" stroke-width="5"/><path d="M100 40 C82 40 72 60 72 82 C72 104 84 118 100 118 C116 118 128 104 128 82 C128 60 118 40 100 40Z" fill="#f0dcb4"/><circle cx="88" cy="80" r="5.5" fill="#241408"/><circle cx="112" cy="80" r="5.5" fill="#241408"/><path d="M88 100 Q100 108 112 100" stroke="#8a5a12" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M56 60 Q100 30 144 60 L138 78 Q100 52 62 78Z" fill="#2ec4b6"/><path d="M144 120 L178 150" stroke="#1d3a38" stroke-width="15" stroke-linecap="round"/><rect x="164" y="142" width="30" height="42" rx="7" fill="#3a2a1a" stroke="#ffb37a" stroke-width="3"/><circle cx="179" cy="163" r="10" fill="#ffb37a"/><path d="M179 154 Q187 163 179 174 Q171 163 179 154Z" fill="#fff3d6"/><path d="M56 124 L30 168" stroke="#1d3a38" stroke-width="15" stroke-linecap="round"/><rect x="8" y="160" width="42" height="54" rx="5" fill="#7a2e1e" stroke="#3a1208" stroke-width="4"/><path d="M16 176 L42 176 M16 190 L42 190" stroke="#ffd9a8" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="152" r="13" fill="#ff7a2f" stroke="#571f04" stroke-width="4"/><text x="100" y="160" text-anchor="middle" font-size="16" font-weight="900" fill="#fff8ec">§</text></svg>`;

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function cardHtml(inst, opts = {}) {
  const v = cardView(inst);
  const classes = ['card', opts.big ? 'big' : '', v.up ? 'upgraded' : '', opts.cls ?? ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action ? ` data-action="${opts.action}"` : '';
  const data = opts.data ?? '';
  return `<div class="${classes}"${style}${action}${data} title="${esc(v.name)}">
    <div class="card-cost">${v.cost}</div>
    <div class="card-name">${esc(v.name)}</div>
    <div class="card-art">${v.art}</div>
    <div><span class="card-type ${v.type}">${v.type}</span></div>
    <div class="card-text">${v.text}</div>
    ${opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : ''}
  </div>`;
}

function topbar(G) {
  const p = G.player;
  const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
  const relics = p.relics.map((id) =>
    `<div class="relic-chip" title="${esc(RELIC_DEFS[id].name)} — ${esc(RELIC_DEFS[id].text)}">${RELIC_DEFS[id].art}</div>`).join('');
  return `<div class="topbar">
    <span class="brand">EMBER LEDGER</span>
    <span class="stat-chip"><span class="ico">❤</span>${p.hp}/${p.maxHp}<span class="hp-mini"><div style="width:${hpPct}%"></div></span></span>
    <span class="stat-chip gold"><span class="ico">●</span>${p.gold} gold</span>
    <span class="stat-chip">Floor ${Math.min(G.floor, 15)} / 15</span>
    <span class="spacer"></span>
    <span class="relic-row">${relics}</span>
    <button class="icon-btn" data-action="deck-view">Deck ${p.deck.length}</button>
    <button class="icon-btn" data-action="mute">${G.muted ? '🔇' : '🔊'}</button>
  </div>`;
}

function statusChips(fighter, isPlayer, G) {
  const chips = [];
  if (isPlayer) {
    const C = G.combat;
    if (C.playerStrength > 0) chips.push(`<span class="status-chip strength">▲ Strength ${C.playerStrength}</span>`);
    if (C.playerWeak > 0) chips.push(`<span class="status-chip weak">▼ Weak ${C.playerWeak}</span>`);
    if (C.powers.thorns > 0) chips.push(`<span class="status-chip mark">🌵 Thorns ${C.powers.thorns}</span>`);
  } else {
    if (fighter.mark > 0) chips.push(`<span class="status-chip mark">✦ Mark ${fighter.mark}</span>`);
    if (fighter.burn > 0) chips.push(`<span class="status-chip burn">🔥 Burn ${fighter.burn}</span>`);
    if (fighter.strength > 0) chips.push(`<span class="status-chip strength">▲ Strength ${fighter.strength}</span>`);
    if (fighter.weak > 0) chips.push(`<span class="status-chip weak">▼ Weak ${fighter.weak}</span>`);
  }
  return `<div class="status-row">${chips.join('')}</div>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div><div class="hp-text">${Math.max(0, hp)} / ${maxHp}</div></div>`;
}

const INTENT_WORDS = { attack: 'attack', guard: 'guard', buff: 'strength', weak: 'weak' };

function combatScreen(G) {
  const C = G.combat;
  const p = G.player;
  const targeting = G.selectedCard !== null;
  const enemies = C.enemies.map((e, i) => {
    if (e.hp <= 0) return '';
    const intent = intentLabel(e.intent);
    const word = INTENT_WORDS[e.intent?.kind] ?? '';
    return `<div class="fighter enemy-fighter ${targeting ? 'targetable' : ''}" data-action="enemy" data-idx="${i}">
      <div class="intent-badge ${intent.cls}" title="Next move: ${word} ${intent.text}">
        <span class="intent-ico">${intent.icon}</span>${intent.text}<small>${word}</small>
      </div>
      <div class="sprite" id="sprite-enemy${i}">${e.art}</div>
      <div class="nameplate">
        <div class="fighter-name">${esc(e.name)}</div>
        ${hpBar(e.hp, e.maxHp)}
        ${e.block > 0 ? `<div class="block-badge">🛡 ${e.block} Block</div>` : ''}
        ${statusChips(e, false, G)}
      </div>
    </div>`;
  }).join('');

  const n = C.hand.length;
  const hand = C.hand.map((inst, i) => {
    const v = cardView(inst);
    const off = i - (n - 1) / 2;
    const style = `transform: rotate(${off * 4.5}deg) translateY(${Math.abs(off) * 9}px); z-index:${10 + i}`;
    return cardHtml(inst, {
      style,
      action: 'card',
      data: ` data-idx="${i}"`,
      keyHint: i + 1,
      cls: `${v.cost > C.energy ? 'unplayable' : ''} ${G.selectedCard === i ? 'selected' : ''}`,
    });
  }).join('');

  const orbs = Array.from({ length: Math.max(C.maxEnergy, C.energy) }, (_, i) =>
    `<div class="energy-orb ${i < C.energy ? '' : 'spent'}"></div>`).join('');
  const log = C.log.map((line) => `<div>${esc(line)}</div>`).join('');
  const banner = C.kind === 'boss' ? '♛ THE AUDITOR ♛' : C.kind === 'elite' ? '★ ELITE DEBTOR ★' : `— FLOOR ${G.floor} —`;

  return `<div class="screen">
    ${topbar(G)}
    <div class="battlefield">
      <div class="floor-banner">${banner}</div>
      <div class="combat-log">${log}</div>
      ${targeting ? '<div class="targeting-banner">Choose a target — click an enemy, or press 1–3 · Esc cancels</div>' : ''}
      <div class="fighter player-fighter">
        <div class="sprite" id="sprite-player">${PLAYER_ART}</div>
        <div class="nameplate">
          <div class="fighter-name">The Collector</div>
          ${hpBar(p.hp, p.maxHp)}
          ${C.playerBlock > 0 ? `<div class="block-badge">🛡 ${C.playerBlock} Block</div>` : ''}
          ${statusChips(null, true, G)}
        </div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-bottom">
      <div class="energy-box">
        <div class="energy-orbs">${orbs}</div>
        <div class="energy-num">${C.energy}/${C.maxEnergy}</div>
        <div class="energy-label">Energy</div>
      </div>
      <div class="pile deck-pile"><div><div class="pile-count">${C.drawPile.length}</div><div class="pile-label">Draw</div></div></div>
      <div class="hand">${hand}</div>
      <div class="pile exhaust-pile"><div><div class="pile-count">${C.exhaustPile.length}</div><div class="pile-label">Spent</div></div></div>
      <div class="pile discard-pile"><div><div class="pile-count">${C.discardPile.length}</div><div class="pile-label">Discard</div></div></div>
      <button class="end-turn" data-action="end-turn" ${C.over ? 'disabled' : ''}>END TURN ▸</button>
    </div>
  </div>`;
}

function mapScreen(G) {
  const W = 1220, H = 512;
  const nodes = Object.values(G.map.nodes);
  let edges = '';
  for (const node of nodes) {
    const a = nodePos(node, W, H);
    for (const nextKey of node.next) {
      const dest = G.map.nodes[nextKey];
      const b = nodePos(dest, W, H);
      const walked = node.visited && (dest.visited || G.currentKey === dest.key);
      const open = node.visited && dest.available;
      const stroke = walked ? '#ff7a2f' : open ? '#ffd9a8' : 'rgba(205,187,152,.28)';
      const width = walked ? 6 : open ? 4 : 3;
      const dash = open && !walked ? ' stroke-dasharray="9 7"' : '';
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${dash}/>`;
    }
  }
  const nodeHtml = nodes.map((node) => {
    const pos = nodePos(node, W, H);
    const info = NODE_INFO[node.type];
    const cls = ['map-node', node.type, node.visited ? 'visited' : '', node.available ? 'available' : '',
      G.currentKey === node.key ? 'current' : ''].join(' ');
    return `<button class="${cls}" style="left:${(pos.x / W) * 100}%;top:${(pos.y / H) * 100}%"
      data-action="map-node" data-key="${node.key}" title="Floor ${node.row + 1} — ${info.label}">${info.icon}</button>`;
  }).join('');
  const legend = Object.entries(NODE_INFO)
    .map(([, info]) => `<span><b>${info.icon}</b> ${info.label}</span>`).join('');
  return `<div class="screen">
    ${topbar(G)}
    <div style="text-align:center;padding-top:8px">
      <div class="screen-heading serif">The Burning Tower</div>
      <div class="screen-sub">${G.message ?? 'Choose your next room. The Auditor waits at the top.'}</div>
    </div>
    <div class="map-area">
      <svg class="map-edges" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${edges}</svg>
      ${nodeHtml}
    </div>
    <div class="map-legend">${legend}</div>
  </div>`;
}

function draftScreen(G) {
  const d = G.draft;
  const cards = d.choices.map((id) =>
    cardHtml({ id, up: false, uid: 0 }, { big: true, action: 'draft-pick', data: ` data-id="${id}"` })).join('');
  const relicLine = d.relic
    ? `<div class="reward-line">${RELIC_DEFS[d.relic].art} Relic claimed: ${esc(RELIC_DEFS[d.relic].name)} — ${esc(RELIC_DEFS[d.relic].text)}</div>`
    : '';
  return `<div class="screen">
    ${topbar(G)}
    <div class="center-panel">
      <div class="screen-heading serif">Spoils of the Stair</div>
      <div class="reward-line">+${d.gold} gold collected</div>
      ${relicLine}
      <div class="screen-sub">Draft one clause into your ledger — or walk away and heal 4 HP.</div>
      <div class="draft-row">${cards}</div>
      <button class="ghost-btn" data-action="draft-skip">Skip — heal 4 HP</button>
    </div>
  </div>`;
}

function shopScreen(G) {
  const s = G.shop;
  const slots = s.items.map((item, i) => {
    const afford = G.player.gold >= item.price;
    return `<div class="shop-slot">
      ${cardHtml({ id: item.id, up: false, uid: 0 }, { action: item.sold ? '' : 'shop-buy', data: ` data-idx="${i}"`, cls: item.sold ? 'unplayable' : '' })}
      ${item.sold ? '<div class="sold-tag">SOLD</div>' : `<div class="price-tag ${afford ? '' : 'cant'}">● ${item.price} gold</div>`}
    </div>`;
  }).join('');
  const relicSlot = s.relic ? `<div class="shop-slot">
      <div class="choice-card" style="width:190px;height:266px" ${s.relic.sold ? '' : 'data-action="shop-relic"'}>
        <div class="choice-ico">${RELIC_DEFS[s.relic.id].art}</div>
        <h3 style="font-size:21px">${esc(RELIC_DEFS[s.relic.id].name)}</h3>
        <p style="font-size:15px">${esc(RELIC_DEFS[s.relic.id].text)}</p>
      </div>
      ${s.relic.sold ? '<div class="sold-tag">SOLD</div>' : `<div class="price-tag ${G.player.gold >= s.relic.price ? '' : 'cant'}">● ${s.relic.price} gold</div>`}
    </div>` : '';
  return `<div class="screen">
    ${topbar(G)}
    <div class="center-panel">
      <div class="screen-heading serif">The Pawnbroker's Landing</div>
      <div class="screen-sub">${G.message ?? '"Every clause has its price, Collector."'}</div>
      <div class="shop-grid">${slots}${relicSlot}</div>
      <div class="choice-row">
        <button class="ghost-btn" data-action="shop-remove" ${s.removed || G.player.gold < s.removePrice ? 'disabled' : ''}>
          ✂ Remove a card — ${s.removePrice} gold</button>
        <button class="primary-btn" data-action="leave">Leave ▸</button>
      </div>
    </div>
  </div>`;
}

function deckGridScreen(G, heading, sub, action, filterFn) {
  const cards = G.player.deck.filter(filterFn).map((inst) =>
    cardHtml(inst, { action, data: ` data-uid="${inst.uid}"` })).join('');
  return `<div class="screen">
    ${topbar(G)}
    <div class="center-panel">
      <div class="screen-heading serif">${heading}</div>
      <div class="screen-sub">${sub}</div>
      <div class="scroll-box"><div class="deck-grid">${cards}</div></div>
      <button class="ghost-btn" data-action="leave">Back</button>
    </div>
  </div>`;
}

function restScreen(G) {
  if (G.restMode === 'forge') {
    return deckGridScreen(G, 'Forge a Clause', 'Choose a card to upgrade permanently (+).',
      'upgrade-pick', (inst) => !inst.up);
  }
  const heal = Math.round(G.player.maxHp * 0.3);
  return `<div class="screen">
    ${topbar(G)}
    <div class="center-panel">
      <div class="screen-heading serif">☾ Shrine of Quiet Accounts</div>
      <div class="screen-sub">The candles here burn blue and slow. Rest, or sharpen a clause.</div>
      <div class="choice-row">
        <button class="choice-card" data-action="rest-heal">
          <div class="choice-ico">🕯</div><h3>Rest</h3>
          <p>Heal <b>${heal} HP</b> (30% of max). Wake ready for the next stair.</p>
        </button>
        <button class="choice-card" data-action="rest-forge">
          <div class="choice-ico">🔨</div><h3>Forge</h3>
          <p>Upgrade one card in your deck forever. Bigger numbers, same clause.</p>
        </button>
      </div>
    </div>
  </div>`;
}

function eventScreen(G) {
  const ev = G.event;
  if (ev.result) {
    return `<div class="screen">${topbar(G)}
      <div class="center-panel">
        <div class="screen-heading serif">${esc(ev.title)}</div>
        <div class="panel" style="max-width:760px"><div class="subtitle">${esc(ev.result)}</div></div>
        <button class="primary-btn" data-action="leave">Climb on ▸</button>
      </div></div>`;
  }
  const choices = ev.choices.map((c, i) => `
    <button class="choice-card" data-action="event-choice" data-idx="${i}">
      <div class="choice-ico">${c.icon}</div><h3>${esc(c.label)}</h3><p>${esc(c.desc)}</p>
    </button>`).join('');
  return `<div class="screen">${topbar(G)}
    <div class="center-panel">
      <div style="font-size:64px">${ev.art}</div>
      <div class="screen-heading serif">${esc(ev.title)}</div>
      <div class="subtitle" style="text-align:center">${esc(ev.text)}</div>
      <div class="choice-row">${choices}</div>
    </div></div>`;
}

function endScreen(G) {
  const win = G.endInfo.win;
  const s = G.stats;
  const box = (num, label) => `<div class="stat-box"><div class="stat-num">${num}</div><div class="stat-label">${label}</div></div>`;
  return `<div class="screen">
    ${topbar(G)}
    <div class="center-panel">
      <div class="end-title serif ${win ? 'win' : 'lose'}">${win ? 'LEDGER SETTLED' : 'THE DEBT REMAINS'}</div>
      <div class="subtitle" style="text-align:center">${win
        ? 'The Auditor stamps your page PAID IN FULL and the tower cools, floor by floor, into ash and quiet.'
        : `Your ledger closes on floor ${Math.min(G.floor, 15)}. The tower keeps the balance — this time.`}</div>
      <div class="stats-grid">
        ${box(s.floorsCleared, 'Floors cleared')}
        ${box(G.player.deck.length, 'Cards in deck')}
        ${box(s.damageDealt, 'Damage dealt')}
        ${box(s.cardsPlayed, 'Cards played')}
        ${box(s.goldEarned, 'Gold collected')}
        ${box(G.player.relics.length, 'Relics held')}
        ${box(s.elitesSlain, 'Elites settled')}
        ${box(G.seed, 'Run seed')}
      </div>
      <button class="primary-btn" data-action="play-again">New Run ▸</button>
    </div>
  </div>`;
}

function titleScreen(G) {
  return `<div class="screen">
    <div class="center-panel">
      <div style="font-size:30px;letter-spacing:8px;color:#ffb37a">§ · § · §</div>
      <div class="big-title serif">EMBER LEDGER</div>
      <div class="subtitle" style="text-align:center">
        You are the underworld's debt collector, climbing a burning tower of contracts.
        Brand debtor spirits with <b style="color:#f5c542">Mark</b>, then
        <b style="color:#ffb37a">Collect</b> — or let <b style="color:#ff7a2f">Burn</b> do the arithmetic.
        Draft a new clause after every fight and settle with <b>The Auditor</b> at the top.
      </div>
      <div class="howto">
        <div class="how-card"><h3>⚔ Read the intent</h3>Every enemy shows its next move above its head — attack, guard, or worse. Block the big hits, race the small ones.</div>
        <div class="how-card"><h3>✦ Mark → Collect</h3>Mark is a debt. Collect cards cash it in for damage per Mark. Burn ticks every turn, through Block.</div>
        <div class="how-card"><h3>♛ Climb the chart</h3>Pick your road: fights, elites with relics, shrines, shops and strange landings. 15 floors. One Auditor.</div>
      </div>
      <button class="primary-btn" data-action="start-run">Begin the Climb ▸</button>
      <div class="screen-sub">Click cards &amp; targets · keys 1–9 play · E ends turn · M peeks at the map · seed ${G.seed}</div>
    </div>
  </div>`;
}

function overlayHtml(G) {
  if (G.overlay === 'deck') {
    const cards = G.player.deck.map((inst) => cardHtml(inst)).join('');
    return `<div class="overlay-dim">
      <h2 class="serif">Your Ledger — ${G.player.deck.length} clauses</h2>
      <div class="screen-sub">Click anywhere or press Esc to close</div>
      <div class="scroll-box"><div class="deck-grid">${cards}</div></div>
    </div>`;
  }
  if (G.overlay === 'map') {
    return `<div class="overlay-dim" style="padding:0">${mapScreen(G)}</div>`;
  }
  return '';
}

export function render(G) {
  const app = document.getElementById('app');
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen, draft: draftScreen,
    shop: shopScreen, rest: restScreen, event: eventScreen, end: endScreen,
    remove: () => deckGridScreen(G, 'Strike a Clause', 'Choose a card to remove from your deck forever.',
      'remove-pick', () => true),
  };
  app.innerHTML = (screens[G.screen] ?? titleScreen)(G);
  document.getElementById('overlay').innerHTML = overlayHtml(G);
}

// Damage numbers and callouts, placed over the fighter they belong to.
function floaterPos(G, who) {
  if (who === 'player') return { x: 212, y: 300 };
  if (who === 'deck') return { x: 66, y: 540 };
  const idx = Number(String(who).replace('enemy', ''));
  const alive = G.combat.enemies.filter((e) => e.hp > 0 || G.combat.enemies.indexOf(e) === idx);
  const slot = alive.indexOf(G.combat.enemies[idx]);
  const count = Math.max(1, alive.length);
  const x = 1280 - 70 - 115 - (count - 1 - slot) * 256;
  return { x, y: 268 };
}

export function showFloaters(G, events) {
  const layer = document.getElementById('floaters');
  let delay = 0;
  for (const ev of events) {
    let text = null, cls = 'info';
    if (ev.type === 'dmg') {
      if (ev.n > 0) { text = `-${ev.n}`; cls = 'dmg'; }
      else if (ev.blocked > 0) { text = `Blocked ${ev.blocked}`; cls = 'blocked'; }
    } else if (ev.type === 'block') { text = `🛡 +${ev.n}`; cls = 'blocked'; }
    else if (ev.type === 'heal' && ev.n > 0) { text = `+${ev.n} HP`; cls = 'heal'; }
    else if (ev.type === 'info') { text = ev.text; cls = 'info'; }
    if (!text) continue;
    const pos = floaterPos(G, ev.who ?? 'player');
    const el = document.createElement('div');
    el.className = `floater ${cls}`;
    el.textContent = text;
    el.style.left = `${pos.x + (Math.random() * 44 - 22)}px`;
    el.style.top = `${pos.y}px`;
    el.style.animationDelay = `${delay}ms`;
    el.style.opacity = '0';
    layer.appendChild(el);
    const sprite = document.getElementById(ev.who === 'player' ? 'sprite-player' : `sprite-${ev.who}`);
    if (sprite && ev.type === 'dmg' && ev.n > 0) {
      const fighter = sprite.closest('.fighter');
      if (fighter) {
        setTimeout(() => fighter.classList.add('hit'), delay);
        setTimeout(() => fighter.classList.remove('hit'), delay + 340);
      }
    }
    setTimeout(() => el.remove(), delay + 1250);
    delay += 130;
  }
}
