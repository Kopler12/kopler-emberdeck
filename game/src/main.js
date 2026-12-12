// Emberdeck — a roguelike deckbuilder up the Hollow Spire.
// Climb a branching map of battles, elites, rests, shops and events; build a
// deck from 1-of-3 card rewards; read enemy intents; kill the Hollow Warden.
// Controls: click a card then an enemy (or keys 1-5), E / Space ends the turn.

import { CARDS, RELICS, POTIONS, EVENTS, STARTER_DECK, REWARD_POOL } from './data.js';
import {
  mulberry32, pick, randInt, shuffle, makeCard, cardDef, cardStats, cardName, cardText,
  needsTarget, rollRewardCards, generateMap, availableNodes, rollEncounter,
  intentOf, attackDamage, dealDamage, NODE_ICONS, NODE_NAMES,
} from './engine.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

let G = null; // the whole run lives here

function newRun(seed) {
  const rng = mulberry32(seed);
  G = {
    seed, rng, screen: 'title',
    hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ['lantern'], potions: ['fire', 'block'],
    map: generateMap(rng), pos: null, floor: 0,
    combat: null, selected: -1, overlay: null, shop: null, event: null,
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 },
    message: '',
  };
  return G;
}

const hasRelic = (id) => G.relics.includes(id);
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------- shared pieces ---------------- */

function cardHTML(card, opts = {}) {
  const def = cardDef(card), s = cardStats(card);
  const cls = ['card', 'r-' + def.rarity, opts.small ? 'small' : '', opts.cls || ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const key = opts.key ? `<div class="key">${opts.key}</div>` : '';
  return `<div class="${cls}"${style} data-card="${opts.data ?? ''}" title="${def.name}">
    <div class="cost">${s.cost}</div>${key}
    <div class="name">${cardName(card)}</div>
    <div class="art">${def.art}</div>
    <div class="type">${def.type}</div>
    <div class="text">${cardText(card)}</div>
    <div class="rarity" style="color:var(--edge)">${def.rarity}</div>
  </div>`;
}

function renderHUD() {
  const relics = G.relics.map((id) =>
    `<div class="relic" title="${RELICS[id].name} — ${RELICS[id].text}">${RELICS[id].art}</div>`).join('');
  const pots = [0, 1, 2].map((i) => {
    const p = G.potions[i];
    return p
      ? `<div class="potion" data-potion="${i}" title="${POTIONS[p].name} — ${POTIONS[p].text}">${POTIONS[p].art}</div>`
      : '<div class="potion empty">·</div>';
  }).join('');
  $('#hud').innerHTML = `
    <div class="logo">EMBERDECK<small>ASHES OF THE HOLLOW SPIRE</small></div>
    <div class="pill hp">❤️ ${G.hp} / ${G.maxHp}</div>
    <div class="pill gold">🪙 ${G.gold}</div>
    <div class="pill floor">🗼 Floor ${G.floor} / 13</div>
    <div class="relic-row">${relics}</div>
    <div class="hud-spacer"></div>
    <div class="relic-row">${pots}</div>
    <button class="hud-btn" id="deck-btn">🃏 Deck (${G.deck.length})</button>
    <button class="hud-btn" id="map-btn">🗺️ Map</button>`;
  $('#deck-btn').onclick = () => showDeck();
  $('#map-btn').onclick = () => { if (G.screen !== 'combat') showMap(); else toast('Finish the fight first!'); };
  document.querySelectorAll('[data-potion]').forEach((el) => {
    el.onclick = () => usePotion(Number(el.dataset.potion));
  });
}

function showDeck() {
  const sorted = [...G.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  openOverlay(`<div class="sheet panel fade-in">
    <h2>🃏 Your Deck — ${G.deck.length} cards</h2>
    <div class="sub">Every reward, shop and forge shapes this pile. Thin decks draw their best cards more often.</div>
    <div class="grid-cards">${sorted.map((c) => cardHTML(c, { small: true })).join('')}</div>
    <button class="btn ghost" id="ov-close">Close</button></div>`);
}

function openOverlay(html) {
  const ov = $('#overlay');
  ov.innerHTML = html;
  ov.classList.add('on');
  const close = $('#ov-close');
  if (close) close.onclick = closeOverlay;
}
function closeOverlay() {
  const ov = $('#overlay');
  ov.innerHTML = '';
  ov.classList.remove('on');
  G.overlay = null;
}

/* ---------------- title & map ---------------- */

function mapHTML(width, height, interactive) {
  const { rows, boss, ROWS } = G.map;
  const x = (col) => 70 + col * ((width - 140) / 3);
  const y = (row) => height - 34 - row * ((height - 96) / ROWS); // boss crowns the top, floor 1 hugs the base
  const avail = interactive ? availableNodes(G.map, G.pos) : [];
  let lines = '';
  const line = (x1, y1, x2, y2, hot) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot ? '#ffd76a' : '#5a4878'}" stroke-width="${hot ? 3.5 : 2}" stroke-dasharray="1 7" stroke-linecap="round" opacity="${hot ? 0.95 : 0.55}"/>`;
  for (const row of rows) for (const n of row) {
    const targets = n.row === ROWS - 1 ? [boss] : n.edges.map((c) => rows[n.row + 1][c]);
    for (const t of targets) {
      const hot = G.pos && G.pos.row === n.row && G.pos.col === n.col && avail.includes(t);
      lines += line(x(n.col), y(n.row), x(t.col), y(t.row), hot);
    }
  }
  const node = (n) => {
    const isAvail = avail.includes(n);
    const isCur = G.pos && G.pos.row === n.row && G.pos.col === n.col;
    const cls = ['map-node', n.type === 'boss' ? 'boss' : '', n.done ? 'done' : '', isAvail ? 'avail' : '', isCur ? 'current' : ''].join(' ');
    return `<div class="${cls}" style="left:${x(n.col)}px;top:${y(n.row)}px" title="${NODE_NAMES[n.type]}"
      ${isAvail ? `data-node="${n.row}:${n.col}"` : ''}>${NODE_ICONS[n.type]}</div>`;
  };
  return `<div style="position:relative;width:${width}px;height:${height}px">
    <svg width="${width}" height="${height}" style="position:absolute;inset:0">${lines}</svg>
    ${rows.flat().map(node).join('')}${node(boss)}
  </div>`;
}

function bindMapNodes() {
  document.querySelectorAll('[data-node]').forEach((el) => {
    el.onclick = () => {
      const [row, col] = el.dataset.node.split(':').map(Number);
      enterNode(row >= G.map.ROWS ? G.map.boss : G.map.rows[row][col]);
    };
  });
}

function showTitle() {
  G.screen = 'title';
  renderHUD();
  const preview = ['bludgeon', 'demonform', 'immolate'].map((id) => makeCard(id, id === 'bludgeon'));
  $('#screen').innerHTML = `<div class="fade-in" style="display:flex;height:100%;padding:26px 44px;gap:36px">
    <div style="width:600px">
      <h1 class="title">EMBERDECK<span>ASHES OF THE HOLLOW SPIRE</span></h1>
          <p style="font-size:18.5px;line-height:1.45;color:#efe2c4;max-width:560px">
        A roguelike deckbuilder. Climb 13 floors of battles, elites, merchants and shrines.
        Draft a card after every fight, read each enemy's <b style="color:#ffd76a">intent</b>,
        spend your <b style="color:#ffd76a">energy</b> wisely — and burn the Hollow Warden at the top.</p>
      <div style="display:flex;gap:14px;margin:24px 0 18px">
        <button class="btn" id="start-btn">🔥 Begin the Climb</button>
        <button class="btn ghost" id="how-btn">How to Play</button>
      </div>
      <div style="font-size:15px;color:#c9b489">Click a card, then an enemy · <span class="kbd">1</span>–<span class="kbd">5</span> select · <span class="kbd">E</span> end turn · seed #${G.seed}</div>
      <div style="display:flex;gap:16px;margin-top:20px">${preview.map((c) => cardHTML(c, { small: true })).join('')}</div>
    </div>
    <div class="panel" style="flex:1;padding:16px 10px 6px">
      <div style="text-align:center;font-size:17px;font-weight:900;letter-spacing:3px;color:#ffe9b8">🗺️ THE SPIRE AWAITS</div>
      ${mapHTML(500, 540, false)}
    </div>
  </div>`;
  $('#start-btn').onclick = () => showMap();
  $('#how-btn').onclick = () => openOverlay(`<div class="sheet panel fade-in" style="width:760px">
    <h2>How to Play</h2>
    <div style="text-align:left;font-size:18px;line-height:1.65;color:#efe2c4">
      <p>⚔️ <b>Combat:</b> each turn draw 5 cards and gain 3 Energy. Click a card, then click an enemy to strike it. Block absorbs damage and fades each turn.</p>
      <p>💭 <b>Intents:</b> the bubble above each enemy shows exactly what it will do next — plan around it.</p>
      <p>🃏 <b>Deckbuilding:</b> after every battle pick 1 of 3 cards (or skip). Elites drop relics, shops sell cards, rests heal or upgrade.</p>
      <p>☠️ <b>Statuses:</b> Vulnerable takes +50% damage, Weak deals −25%, Poison ticks down each turn, Strength adds to every hit.</p>
      <p>👑 <b>The run ends</b> at the boss on floor 13 — or when your HP does. Every seed builds a different spire.</p>
    </div>
    <button class="btn" id="ov-close" style="margin-top:18px">Got it</button></div>`);
}

function showMap() {
  G.screen = 'map';
  closeOverlay();
  renderHUD();
  const legend = Object.entries(NODE_ICONS).map(([k, icon]) =>
    `<span><b>${icon}</b>${NODE_NAMES[k]}</span>`).join('');
  $('#screen').innerHTML = `<div class="fade-in" style="display:flex;height:100%;padding:20px 40px;gap:34px">
    <div style="width:330px;padding-top:8px">
      <div style="font-size:40px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">Choose your path</div>
      <p style="font-size:17.5px;line-height:1.5;color:#efe2c4;margin:12px 0 20px">
        ${G.pos ? 'The spire narrows above you. Pick the next room — elites pay in relics, rests mend or forge.' : 'Every road ends at the Warden. The glowing rooms are yours to enter.'}</p>
      <div class="legend">${legend}</div>
      <div class="panel" style="margin-top:22px;padding:14px 18px;font-size:16px;line-height:1.55">
        🃏 Deck <b>${G.deck.length}</b> cards · 🏮 ${G.relics.length} relics<br>
        ❤️ ${G.hp}/${G.maxHp} HP · 🪙 ${G.gold} gold · Floor ${G.floor}/13
      </div>
    </div>
    <div class="panel" style="flex:1;padding:12px 8px 4px">${mapHTML(760, 612, true)}</div>
  </div>`;
  bindMapNodes();
}

/* ---------------- combat ---------------- */

function startCombat(kind) {
  const enemies = rollEncounter(G.rng, G.floor, kind);
  if (hasRelic('bag')) enemies.forEach((e) => { e.vuln += 1; });
  G.combat = {
    kind, enemies, turn: 0,
    drawPile: shuffle(G.rng, G.deck), hand: [], discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: hasRelic('anchor') ? 10 : 0,
    str: hasRelic('whetstone') ? 1 : 0, dex: 0, weak: 0, vuln: 0, poison: 0,
    powers: [], rageBlock: 0, busy: false,
  };
  G.screen = 'combat';
  G.selected = -1;
  beginPlayerTurn(true);
}

function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(G.rng, c.discard);
      c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  const c = G.combat;
  c.turn++;
  G.stats.turns++;
  if (!c.powers.some((p) => p.id === 'barricade')) c.block = first && hasRelic('anchor') ? 10 : 0;
  c.energy = c.maxEnergy + (first && hasRelic('lantern') ? 1 : 0)
    + (hasRelic('flower') && c.turn % 3 === 0 ? 1 : 0);
  c.rageBlock = 0;
  for (const p of c.powers) {
    if (p.id === 'skin') gainBlock(p.val);
    if (p.id === 'demon') c.str += p.val;
  }
  drawCards(5 + (first && hasRelic('pen') ? 1 : 0));
  G.message = first ? 'Your move — read their intents!' : `Turn ${c.turn}`;
  renderCombat();
}

function gainBlock(n) {
  const c = G.combat;
  c.block += n;
  const jug = c.powers.find((p) => p.id === 'jugger');
  if (jug) {
    const alive = c.enemies.filter((e) => e.hp > 0);
    if (alive.length) hurtEnemy(pick(G.rng, alive), jug.val, true);
  }
}

function floatNum(x, y, text, cls = '') {
  const el = document.createElement('div');
  el.className = 'float-num ' + cls;
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  $('#fx').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function enemyPos(i, total) {
  const xs = total === 1 ? [850] : total === 2 ? [720, 950] : [610, 820, 1030];
  return { x: xs[i], y: 150 + (i % 2) * 26 };
}

function hurtEnemy(enemy, amount, raw = false) {
  const c = G.combat;
  const lost = dealDamage(enemy, amount);
  G.stats.damageDealt += lost;
  const i = c.enemies.indexOf(enemy);
  const pos = enemyPos(i, c.enemies.length);
  floatNum(pos.x + 70, pos.y + 30, lost > 0 ? `-${lost}` : 'Blocked!', lost > 0 ? 'hurt' : 'blockn');
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    G.stats.kills++;
    if (enemy.explode) {
      for (const other of c.enemies) if (other !== enemy && other.hp > 0) hurtEnemy(other, enemy.maxHp, true);
    }
  }
  return lost;
}

function hurtPlayer(amount) {
  const c = G.combat;
  const lost = dealDamage({ get block() { return c.block; }, set block(v) { c.block = v; },
    get hp() { return G.hp; }, set hp(v) { G.hp = v; } }, amount);
  floatNum(215, 190, lost > 0 ? `-${lost}` : 'Blocked!', lost > 0 ? 'hurt' : 'blockn');
  if (lost >= 10) { $('#stage').classList.remove('shake'); void $('#stage').offsetWidth; $('#stage').classList.add('shake'); }
  return lost;
}

function playCard(handIndex, target) {
  const c = G.combat;
  const card = c.hand[handIndex];
  if (!card || c.busy) return;
  const s = cardStats(card);
  if (s.cost > c.energy) { toast('Not enough Energy!'); return; }
  if (needsTarget(card) && !target) { G.selected = handIndex; renderCombat(); return; }
  c.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  G.selected = -1;
  G.stats.cardsPlayed++;
  const targets = s.aoe ? c.enemies.filter((e) => e.hp > 0) : target ? [target] : [];
  let healed = 0;
  if (s.dmg) {
    for (const t of targets) {
      for (let h = 0; h < (s.hits || 1); h++) {
        if (t.hp <= 0) break;
        const lost = hurtEnemy(t, attackDamage(s.dmg, c, t));
        if (s.lifesteal) healed += lost;
      }
    }
    if (c.rageBlock) gainBlock(c.rageBlock);
  }
  for (const t of targets) {
    if (s.poison) t.poison += s.poison;
    if (s.weak) t.weak += s.weak;
    if (s.vuln) t.vuln += s.vuln;
    if (s.poisonMult) t.poison *= s.poisonMult;
    if (s.explode) t.explode = true;
  }
  if (s.block) gainBlock(s.block + c.dex);
  if (s.str) c.str += s.str;
  if (s.strMult) c.str *= s.strMult;
  if (s.dex) c.dex += s.dex;
  if (s.energy) c.energy += s.energy;
  if (s.selfDmg) G.hp = Math.max(1, G.hp - s.selfDmg);
  if (s.heal) healed += s.heal;
  if (healed) { G.hp = Math.min(G.maxHp, G.hp + healed); floatNum(215, 160, `+${healed}`, 'heal'); }
  if (s.power === 'rage') c.rageBlock = s.powerVal || 3;
  else if (s.power) c.powers.push({ id: s.power, val: s.powerVal || 0 });
  if (s.draw) drawCards(s.draw);
  if (cardDef(card).type === 'Power' || s.exhaust) c.exhaustPile.push(card);
  else c.discard.push(card);
  renderCombat();
  checkCombatEnd();
}

function endTurn() {
  const c = G.combat;
  if (!c || c.busy || G.screen !== 'combat') return;
  c.busy = true;
  G.selected = -1;
  c.discard.push(...c.hand);
  c.hand = [];
  renderCombat();
  // poison ticks, then each living enemy acts on its shown intent
  let delay = 350;
  for (const e of c.enemies) {
    if (e.hp > 0 && e.poison > 0) {
      setTimeout(() => { hurtEnemy(e, e.poison, true); e.poison--; renderCombat(); }, delay);
      delay += 420;
    }
  }
  for (const e of c.enemies) {
    setTimeout(() => {
      if (e.hp <= 0 || G.hp <= 0) return;
      e.block = 0; // Block fades when its owner acts, so a Block intent guards through your next turn
      const intent = intentOf(e);
      if (intent.k === 'attack') {
        for (let h = 0; h < (intent.hits || 1); h++) hurtPlayer(attackDamage(intent.v, e, c));
      } else if (intent.k === 'block') e.block += intent.v;
      else if (intent.k === 'buff') e.str += intent.v;
      else if (intent.k === 'debuff') {
        if (intent.weak) c.weak += intent.weak;
        if (intent.vuln) c.vuln += intent.vuln;
        if (intent.poison) c.poison += intent.poison;
      }
      e.step++;
      renderCombat();
    }, delay);
    delay += 560;
  }
  setTimeout(() => {
    if (G.hp <= 0) return showSummary(false);
    if (c.enemies.every((e) => e.hp <= 0)) return checkCombatEnd();
    if (c.poison > 0) { G.hp = Math.max(0, G.hp - c.poison); c.poison--; if (G.hp <= 0) return showSummary(false); }
    for (const e of c.enemies) { if (e.weak > 0) e.weak--; if (e.vuln > 0) e.vuln--; }
    if (c.weak > 0) c.weak--;
    if (c.vuln > 0) c.vuln--;
    c.busy = false;
    beginPlayerTurn();
  }, delay + 250);
}

function checkCombatEnd() {
  const c = G.combat;
  if (!c || !c.enemies.every((e) => e.hp <= 0)) return false;
  c.busy = true;
  setTimeout(() => {
    if (c.kind === 'boss') return showSummary(true);
    showReward(c.kind);
  }, 650);
  return true;
}

function intentHTML(e) {
  const it = intentOf(e);
  if (it.k === 'attack') {
    const per = attackDamage(it.v, e, G.combat);
    const label = it.hits ? `${per}×${it.hits}` : `${per}`;
    return `<div class="intent atk">⚔️ ${label} <small>attack</small></div>`;
  }
  if (it.k === 'block') return `<div class="intent">🛡️ ${it.v} <small>block</small></div>`;
  if (it.k === 'buff') return `<div class="intent">💪 +${it.v} <small>strength</small></div>`;
  const bits = [it.weak && `Weak ${it.weak}`, it.vuln && `Vuln ${it.vuln}`, it.poison && `Poison ${it.poison}`].filter(Boolean).join(' · ');
  return `<div class="intent">🌀 ${bits} <small>debuff</small></div>`;
}

function statusChips(u, isPlayer = false) {
  const chips = [];
  if (u.str) chips.push(`<span class="status good">💪 Str ${u.str}</span>`);
  if (isPlayer && u.dex) chips.push(`<span class="status good">👣 Dex ${u.dex}</span>`);
  if (u.weak) chips.push(`<span class="status bad">⬇️ Weak ${u.weak}</span>`);
  if (u.vuln) chips.push(`<span class="status bad">🎯 Vuln ${u.vuln}</span>`);
  if (u.poison) chips.push(`<span class="status bad">☠️ Poison ${u.poison}</span>`);
  if (isPlayer) for (const p of u.powers) chips.push(`<span class="status good">✨ ${p.id}</span>`);
  return chips.join('');
}

/** Total damage the shown intents will deal — the number every Block decision hangs on. */
function incomingDamage() {
  const c = G.combat;
  return c.enemies.filter((e) => e.hp > 0).reduce((sum, e) => {
    const it = intentOf(e);
    return sum + (it.k === 'attack' ? attackDamage(it.v, e, c) * (it.hits || 1) : 0);
  }, 0);
}

function renderCombat() {
  const c = G.combat;
  renderHUD();
  const incoming = incomingDamage();
  const handCards = c.hand.map((card, i) => {
    const s = cardStats(card);
    const rot = (i - (c.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 7;
    return cardHTML(card, {
      key: i + 1, data: i,
      cls: [s.cost > c.energy ? 'unplayable' : '', G.selected === i ? 'selected' : ''].join(' '),
      style: `transform:rotate(${rot}deg) translateY(${lift}px)`,
    });
  }).join('');
  const enemies = c.enemies.map((e, i) => {
    const pos = enemyPos(i, c.enemies.length);
    const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const targetable = G.selected >= 0 && e.hp > 0;
    return `<div class="fighter enemy ${e.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}"
        style="left:${pos.x}px;top:${pos.y}px" data-enemy="${i}">
      ${e.hp > 0 ? intentHTML(e) : ''}
      <div class="sprite">${e.art}</div><div class="shadow"></div>
      <div class="fname">${e.elite ? '💀 ' : ''}${e.name}</div>
      <div class="hpbar"><div class="fill" style="width:${pct}%"></div><div class="num">❤️ ${e.hp} / ${e.maxHp}</div></div>
      ${e.block ? `<div class="blockchip">🛡️ ${e.block}</div>` : ''}
      <div class="status-row">${statusChips(e)}</div>
    </div>`;
  }).join('');
  $('#screen').innerHTML = `<div id="combat">
    <div id="turnbanner">${G.message} · ⚔️ Incoming: <b style="color:${incoming > c.block ? '#ff9d8a' : '#8fe38f'}">${incoming}</b> vs 🛡️ ${c.block} Block</div>
    <div class="fighter" style="left:88px;top:150px">
      <div class="sprite">🧝</div><div class="shadow"></div>
      <div class="fname">You, the Ember Knight</div>
      <div class="hpbar"><div class="fill" style="width:${Math.round((G.hp / G.maxHp) * 100)}%"></div>
        <div class="num">❤️ ${G.hp} / ${G.maxHp}</div></div>
      ${c.block ? `<div class="blockchip">🛡️ ${c.block} Block</div>` : ''}
      <div class="status-row">${statusChips(c, true)}</div>
    </div>
    ${enemies}
    <div class="pile" style="left:26px"><div class="stack" id="draw-pile">🂠</div>
      <div class="plabel">DRAW<br>${c.drawPile.length}</div></div>
    <div id="energy"><div><div class="e-num">${c.energy}/${c.maxEnergy}</div><div class="e-lab">ENERGY</div></div></div>
    <div id="hand">${handCards || '<div style="font-size:19px;color:#c9b489;padding-bottom:60px">Hand empty — end your turn</div>'}</div>
    <button class="btn" id="endturn">End Turn ⏭️</button>
    <div class="pile" style="right:26px"><div class="stack" id="discard-pile">🗑️</div>
      <div class="plabel">DISCARD<br>${c.discard.length}</div></div>
  </div>`;
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.onclick = () => {
      const i = Number(el.dataset.card);
      if (G.selected === i) { G.selected = -1; renderCombat(); return; }
      playCard(i, null);
    };
  });
  document.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => {
      if (G.selected < 0) return;
      playCard(G.selected, c.enemies[Number(el.dataset.enemy)]);
    };
  });
  $('#endturn').onclick = endTurn;
  const pileView = (title, cards) => () => openOverlay(`<div class="sheet panel fade-in">
    <h2>${title} — ${cards.length}</h2><div class="sub">Order hidden. Plan your draws.</div>
    <div class="grid-cards">${shuffle(G.rng, cards).map((cd) => cardHTML(cd, { small: true })).join('') || '<p>Empty</p>'}</div>
    <button class="btn ghost" id="ov-close">Close</button></div>`);
  $('#draw-pile').onclick = pileView('🂠 Draw Pile', c.drawPile);
  $('#discard-pile').onclick = pileView('🗑️ Discard Pile', c.discard);
}

function usePotion(index) {
  const id = G.potions[index];
  if (!id) return;
  if (G.screen !== 'combat') { toast('Potions are for combat!'); return; }
  const c = G.combat;
  G.potions.splice(index, 1);
  if (id === 'fire') c.enemies.filter((e) => e.hp > 0).forEach((e) => hurtEnemy(e, 20, true));
  if (id === 'poison') c.enemies.forEach((e) => { e.poison += 8; });
  if (id === 'block') gainBlock(12);
  if (id === 'strength') c.str += 2;
  if (id === 'energy') c.energy += 2;
  if (id === 'heal') G.hp = Math.min(G.maxHp, G.hp + 12);
  toast(`${POTIONS[id].art} ${POTIONS[id].name}!`);
  renderCombat();
  checkCombatEnd();
}

/* ---------------- rooms: reward, shop, rest, event ---------------- */

function gainGold(n) { G.gold += n; G.stats.goldEarned += n; }
function gainRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === 'heart') { G.maxHp += 14; G.hp += 14; }
  if (id === 'coin') gainGold(150);
  toast(`${RELICS[id].art} Relic: ${RELICS[id].name}!`);
}
const randomRelic = () => pick(G.rng, Object.keys(RELICS).filter((id) => !G.relics.includes(id)));
function gainPotion(id) {
  if (G.potions.length < 3) G.potions.push(id || pick(G.rng, Object.keys(POTIONS)));
}

function showReward(kind) {
  G.screen = 'reward';
  if (hasRelic('bloodvial')) G.hp = Math.min(G.maxHp, G.hp + 2);
  const gold = randInt(G.rng, 12, 26) + (kind === 'elite' ? 30 : 0) + (hasRelic('boots') ? 25 : 0);
  gainGold(gold);
  const relic = kind === 'elite' ? randomRelic() : null;
  if (relic) gainRelic(relic);
  if (kind === 'elite' && hasRelic('belt')) gainPotion();
  const potion = G.rng() < 0.35 ? pick(G.rng, Object.keys(POTIONS)) : null;
  if (potion) gainPotion(potion);
  const choices = rollRewardCards(G.rng, 3, kind === 'elite' ? 0.08 : 0).map((id) => makeCard(id));
  renderHUD();
  $('#screen').innerHTML = `<div class="fade-in" style="padding:34px 60px;text-align:center">
    <div style="font-size:52px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">⚔️ Victory!</div>
    <div style="font-size:20px;color:#efe2c4;margin:8px 0 4px">Spoils: <b style="color:#ffd76a">🪙 +${gold} gold</b>
      ${relic ? ` · ${RELICS[relic].art} <b>${RELICS[relic].name}</b>` : ''}
      ${potion ? ` · ${POTIONS[potion].art} <b>${POTIONS[potion].name}</b>` : ''}</div>
    <div style="font-size:19px;color:#c9b489;margin-bottom:22px">Choose <b style="color:#ffe9b8">1 card</b> to add to your deck — or skip and keep it lean.</div>
    <div class="choice-row">${choices.map((c, i) => cardHTML(c, { data: i })).join('')}</div>
    <button class="btn ghost" id="skip-btn" style="margin-top:26px">Skip — keep deck lean</button>
  </div>`;
  document.querySelectorAll('.choice-row .card').forEach((el) => {
    el.onclick = () => {
      const card = choices[Number(el.dataset.card)];
      G.deck.push(card);
      toast(`🃏 Added ${cardName(card)} to your deck (${G.deck.length})`);
      showMap();
    };
  });
  $('#skip-btn').onclick = () => showMap();
}

function showShop() {
  G.screen = 'shop';
  const discount = hasRelic('mask') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  if (!G.shop) {
    G.shop = {
      cards: rollRewardCards(G.rng, 5, 0.05).map((id) => ({
        card: makeCard(id), sold: false,
        price: price(CARDS[id].rarity === 'rare' ? 160 : CARDS[id].rarity === 'uncommon' ? 95 : 55),
      })),
      relic: randomRelic(), relicPrice: price(150), removePrice: price(75),
    };
  }
  renderHUD();
  const s = G.shop;
  $('#screen').innerHTML = `<div class="fade-in" style="padding:26px 50px;text-align:center">
    <div style="font-size:46px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">🛒 The Ember Merchant</div>
    <div style="font-size:18px;color:#c9b489;margin:6px 0 20px">“Cards, relics, and one careful removal. You have <b style="color:#ffd76a">🪙 ${G.gold}</b>.”</div>
    <div class="choice-row" style="gap:18px">${s.cards.map((item, i) => `
      <div>${item.sold ? '<div class="card small" style="display:grid;place-items:center;font-size:20px;color:#c9b489">SOLD</div>' : cardHTML(item.card, { small: true, data: i })}
      <div class="price">${item.sold ? '—' : `🪙 ${item.price}`}</div></div>`).join('')}
    </div>
    <div style="display:flex;gap:16px;justify-content:center;margin-top:24px">
      ${s.relic ? `<button class="btn ghost" id="buy-relic">${RELICS[s.relic].art} ${RELICS[s.relic].name} — 🪙 ${s.relicPrice}</button>` : ''}
      <button class="btn ghost" id="buy-remove">✂️ Remove a card — 🪙 ${s.removePrice}</button>
      <button class="btn" id="leave-shop">Leave ➜ Map</button>
    </div>
    ${s.relic ? `<div style="margin-top:12px;color:#c9b489;font-size:15.5px">${RELICS[s.relic].art} ${RELICS[s.relic].text}</div>` : ''}
  </div>`;
  document.querySelectorAll('.choice-row .card[data-card]').forEach((el) => {
    el.onclick = () => {
      const item = s.cards[Number(el.dataset.card)];
      if (!item || item.sold) return;
      if (G.gold < item.price) return toast('Not enough gold!');
      G.gold -= item.price; item.sold = true;
      G.deck.push(item.card);
      toast(`🃏 Bought ${cardName(item.card)}`);
      showShop();
    };
  });
  const buyRelic = $('#buy-relic');
  if (buyRelic) buyRelic.onclick = () => {
    if (G.gold < s.relicPrice) return toast('Not enough gold!');
    G.gold -= s.relicPrice;
    gainRelic(s.relic);
    s.relic = null;
    showShop();
  };
  $('#buy-remove').onclick = () => {
    if (G.gold < s.removePrice) return toast('Not enough gold!');
    pickCardFromDeck('✂️ Remove which card?', (card) => {
      G.gold -= s.removePrice;
      G.deck.splice(G.deck.indexOf(card), 1);
      s.removePrice += 25;
      toast(`✂️ Removed ${cardName(card)}`);
      closeOverlay(); showShop();
    });
  };
  $('#leave-shop').onclick = () => { G.shop = null; showMap(); };
}

function pickCardFromDeck(title, onPick, filter = () => true) {
  const cards = G.deck.filter(filter);
  openOverlay(`<div class="sheet panel fade-in"><h2>${title}</h2>
    <div class="grid-cards">${cards.map((c, i) => cardHTML(c, { small: true, data: i })).join('') || '<p>No eligible cards.</p>'}</div>
    <button class="btn ghost" id="ov-close">Cancel</button></div>`);
  document.querySelectorAll('.grid-cards .card').forEach((el) => {
    el.onclick = () => onPick(cards[Number(el.dataset.card)]);
  });
}

function showRest() {
  G.screen = 'rest';
  renderHUD();
  const heal = Math.round(G.maxHp * 0.3);
  $('#screen').innerHTML = `<div class="fade-in" style="padding:44px 60px;text-align:center">
    <div style="font-size:120px;line-height:1;filter:drop-shadow(0 0 44px #ff7a1a99)">🔥</div>
    <div style="font-size:48px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">Rest Site</div>
    <p style="font-size:19px;color:#efe2c4;margin:12px auto 30px;max-width:640px">
      A quiet fire between floors. Sleep and mend, or spend the night at the anvil forging one card into something sharper.</p>
    <div style="display:flex;gap:22px;justify-content:center">
      <button class="btn" id="rest-heal">😴 Rest — heal ${heal} HP</button>
      <button class="btn ghost" id="rest-upgrade">⚒️ Forge — upgrade a card</button>
    </div>
    <div style="margin-top:20px;color:#c9b489;font-size:16px">❤️ ${G.hp} / ${G.maxHp} · 🃏 ${G.deck.length} cards · Floor ${G.floor}</div>
  </div>`;
  $('#rest-heal').onclick = () => {
    G.hp = Math.min(G.maxHp, G.hp + heal);
    toast(`😴 Healed ${heal} HP`);
    showMap();
  };
  $('#rest-upgrade').onclick = () => pickCardFromDeck('⚒️ Upgrade which card?', (card) => {
    card.upgraded = true;
    toast(`⚒️ Forged ${cardName(card)}!`);
    closeOverlay(); showMap();
  }, (c) => !c.upgraded);
}

function applyEventFx(fx) {
  if (fx.heal) G.hp = Math.min(G.maxHp, G.hp + fx.heal);
  if (fx.selfDmg) G.hp = Math.max(1, G.hp - fx.selfDmg);
  if (fx.gold) gainGold(fx.gold);
  if (fx.maxHp) { G.maxHp += fx.maxHp; G.hp += fx.maxHp; }
  if (fx.relic) gainRelic(randomRelic());
  if (fx.potion) gainPotion(fx.potion);
  if (fx.potion2) gainPotion(fx.potion2);
  if (fx.rareCard) G.deck.push(makeCard(pick(G.rng, REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare'))));
  if (fx.upgradeRandom) {
    const up = G.deck.filter((c) => !c.upgraded);
    if (up.length) pick(G.rng, up).upgraded = true;
  }
  if (fx.removeStarter) {
    const i = G.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
    if (i >= 0) G.deck.splice(i, 1);
  }
}

function showEvent() {
  G.screen = 'event';
  if (!G.event) G.event = pick(G.rng, EVENTS);
  const ev = G.event;
  renderHUD();
  $('#screen').innerHTML = `<div class="fade-in" style="padding:36px 60px;text-align:center">
    <div style="font-size:96px;line-height:1">${ev.art}</div>
    <div style="font-size:46px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">${ev.title}</div>
    <p style="font-size:19px;color:#efe2c4;margin:14px auto 26px;max-width:680px;line-height:1.5">${ev.body}</p>
    ${ev.choices.map((ch, i) => `<button class="event-choice" data-choice="${i}"><b>${ch.label}</b><small>${ch.sub}</small></button>`).join('')}
  </div>`;
  document.querySelectorAll('[data-choice]').forEach((el) => {
    el.onclick = () => {
      applyEventFx(ev.choices[Number(el.dataset.choice)].fx);
      G.event = null;
      renderHUD();
      showMap();
    };
  });
}

function showTreasure() {
  G.screen = 'treasure';
  const relic = randomRelic();
  renderHUD();
  $('#screen').innerHTML = `<div class="fade-in" style="padding:52px 60px;text-align:center">
    <div style="font-size:130px;line-height:1;filter:drop-shadow(0 0 40px #ffd76a88)">🎁</div>
    <div style="font-size:48px;font-weight:900;color:#ffb84d;text-shadow:0 3px 0 #5c2b00">Treasure!</div>
    <p style="font-size:20px;color:#efe2c4;margin:14px 0 28px">Inside: ${relic ? `${RELICS[relic].art} <b>${RELICS[relic].name}</b> — ${RELICS[relic].text}` : '🪙 120 gold'}</p>
    <button class="btn" id="take-treasure">Take it ➜ Map</button>
  </div>`;
  $('#take-treasure').onclick = () => {
    if (relic) gainRelic(relic); else gainGold(120);
    showMap();
  };
}

function enterNode(node) {
  node.done = true;
  G.pos = { row: node.row, col: node.col };
  G.floor = node.row + 1;
  G.shop = null;
  G.event = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') showShop();
  else if (node.type === 'rest') showRest();
  else if (node.type === 'event') showEvent();
  else if (node.type === 'treasure') showTreasure();
}

function showSummary(won) {
  G.screen = 'summary';
  renderHUD();
  const s = G.stats;
  $('#screen').innerHTML = `<div class="fade-in" style="padding:36px 70px;text-align:center">
    <div style="font-size:104px;line-height:1">${won ? '👑' : '💀'}</div>
    <div style="font-size:58px;font-weight:900;color:${won ? '#ffd76a' : '#ff8a7a'};text-shadow:0 3px 0 #5c2b00">
      ${won ? 'THE SPIRE BURNS BRIGHT' : 'THE EMBER DIES'}</div>
    <div style="font-size:20px;color:#efe2c4;margin-top:8px">
      ${won ? 'The Hollow Warden crumbles. Your deck becomes legend.' : `You fell on floor ${G.floor}. The spire reshuffles itself…`}</div>
    <div class="stat-grid" style="max-width:860px;margin:24px auto">
      <div class="stat"><div class="v">${G.floor}/13</div><div class="k">Floors climbed</div></div>
      <div class="stat"><div class="v">${s.kills}</div><div class="k">Enemies slain</div></div>
      <div class="stat"><div class="v">${G.deck.length}</div><div class="k">Cards in deck</div></div>
      <div class="stat"><div class="v">${G.relics.length}</div><div class="k">Relics claimed</div></div>
      <div class="stat"><div class="v">${s.cardsPlayed}</div><div class="k">Cards played</div></div>
      <div class="stat"><div class="v">${s.damageDealt}</div><div class="k">Damage dealt</div></div>
      <div class="stat"><div class="v">${s.turns}</div><div class="k">Turns taken</div></div>
      <div class="stat"><div class="v">🪙 ${G.gold}</div><div class="k">Gold remaining</div></div>
    </div>
    <button class="btn" id="again-btn">🔥 New Run — fresh seed</button>
  </div>`;
  $('#again-btn').onclick = () => { newRun(Math.floor(Math.random() * 1e9)); showTitle(); };
}

/* ---------------- input, shot presets, boot ---------------- */

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'd' || ev.key === 'D') { showDeck(); return; } // deck check from anywhere
  if (G.screen !== 'combat' || !G.combat || G.combat.busy) return;
  if (ev.key >= '1' && ev.key <= '9') {
    const i = Number(ev.key) - 1;
    if (G.combat.hand[i]) playCard(i, null);
  } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
    ev.preventDefault();
    endTurn();
  } else if (ev.key === 'Escape') {
    G.selected = -1;
    renderCombat();
  }
});

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  $('#stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

/** Deterministic, photogenic states for screenshots: ?shot=play|map|start|end&seed=1 */
function shotState(kind) {
  newRun(Number(params.get('seed')) || 1);
  if (kind === 'start') { showTitle(); return; }
  // a mid-run hero: grown deck, relics, potions, some floors behind her
  G.hp = 62; G.maxHp = 84; G.gold = 187; G.floor = 7;
  G.deck = ['strike','strike','guard','guard','kindle','cleave','twin','venom','uppercut','inflame','dash','whirlwind','battletrance','bludgeon']
    .map((id, i) => makeCard(id, i === 8 || i === 13));
  G.relics = ['lantern', 'anchor', 'bag', 'bloodvial'];
  G.potions = ['fire', 'energy', 'heal'];
  G.pos = { row: 5, col: 1 };
  for (let r = 0; r <= 5; r++) G.map.rows[r][1].done = true;
  G.stats = { kills: 14, cardsPlayed: 96, damageDealt: 812, goldEarned: 640, turns: 31 };
  if (kind === 'map') {
    showMap();
    // overlay the reward choice so deckbuilding shows beside the road ahead
    const choices = ['demonform', 'immolate', 'catalyst'].map((id) => makeCard(id));
    openOverlay(`<div class="sheet panel fade-in" style="width:720px;left:37%">
      <h2>⚔️ Victory! Choose a card</h2>
      <div class="sub">Spoils: 🪙 +38 gold · 🧪 Poison Potion — add <b>1 of 3</b> to your deck, or skip. The road onward glows behind.</div>
      <div class="choice-row">${choices.map((c) => cardHTML(c)).join('')}</div>
      <button class="btn ghost" id="ov-close" style="margin-top:20px">Skip — keep deck lean</button></div>`);
    return;
  }
  if (kind === 'end') { G.floor = 13; G.hp = 41; showSummary(true); return; }
  // play: mid-combat, full hand, three intents on show
  startCombat('battle');
  const c = G.combat;
  c.enemies = [
    { id:'knight', name:'Hollow Knight', art:'♞', hp:38, maxHp:62, block:0, str:2, weak:0, vuln:2, poison:0,
      pattern:[{k:'attack',v:12}], step:0, elite:false, boss:false },
    { id:'witch', name:'Hex Witch', art:'🧙‍♀️', hp:44, maxHp:51, block:6, str:0, weak:0, vuln:0, poison:5,
      pattern:[{k:'debuff',weak:2}], step:0, elite:false, boss:false },
    { id:'slime', name:'Cinder Slime', art:'🫠', hp:19, maxHp:31, block:0, str:0, weak:1, vuln:0, poison:0,
      pattern:[{k:'attack',v:9}], step:0, elite:false, boss:false },
  ];
  c.hand = ['bludgeon','uppercut','shrug','venom','battletrance'].map((id, i) => makeCard(id, i === 1));
  c.drawPile = G.deck.slice(0, 9);
  c.discard = G.deck.slice(9);
  c.energy = 3; c.maxEnergy = 3; c.block = 8; c.str = 2; c.turn = 3;
  G.selected = 1;
  G.message = 'Turn 3 — pick a target!';
  renderCombat();
  floatNum(770, 210, '-14', 'hurt');
  floatNum(1010, 240, '☠️ 5', 'hurt');
}

const seedParam = Number(params.get('seed'));
if (SHOT) shotState(SHOT);
else { newRun(seedParam || Math.floor(Math.random() * 1e9)); showTitle(); }
fitStage();
