// Emberdeck engine: seeded RNG, branching room map, and the combat maths.
// Rendering and input live in main.js; this file never touches the DOM.

import { CARDS, ENEMIES, REWARD_POOL } from './data.js';

/** Deterministic RNG so a seed always builds the same spire. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A deck entry: which card, and whether the forge has upgraded it. */
export const makeCard = (id, upgraded = false) => ({ id, upgraded });
export const cardDef = (card) => CARDS[card.id];
export function cardStats(card) {
  const def = CARDS[card.id];
  return card.upgraded && def.up ? { ...def, ...def.up } : def;
}
export const cardName = (card) => CARDS[card.id].name + (card.upgraded ? '+' : '');
export const cardText = (card) => (card.upgraded && CARDS[card.id].upText) || CARDS[card.id].text;
export const needsTarget = (card) => {
  const s = cardStats(card);
  return !s.aoe && (s.dmg || s.poison || s.vuln || s.weak || s.poisonMult || s.explode);
};

/** Weighted card reward: commons often, rares are a celebration. */
export function rollRewardCards(rng, count = 3, rareBoost = 0) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const roll = rng();
    const rarity = roll < 0.10 + rareBoost ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(pick(rng, pool));
  }
  return out;
}

export const NODE_ICONS = { battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', treasure: '🎁', boss: '👑' };
export const NODE_NAMES = { battle: 'Battle', elite: 'Elite', rest: 'Rest Site', shop: 'Merchant', event: 'Event', treasure: 'Treasure', boss: 'THE WARDEN' };

/**
 * Branching map: 12 floors of 4 columns, edges only to nearby columns on the
 * next floor, a rest site guaranteed before the boss, who caps the run.
 */
export function generateMap(rng) {
  const ROWS = 12, COLS = 4;
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      let type = 'battle';
      const roll = rng();
      if (r === 0) type = 'battle';
      else if (r === ROWS - 1) type = 'rest';
      else if (r === 5) type = c % 2 ? 'treasure' : 'elite';
      else if (roll < 0.16) type = 'elite';
      else if (roll < 0.30) type = 'event';
      else if (roll < 0.42) type = 'rest';
      else if (roll < 0.52) type = 'shop';
      row.push({ row: r, col: c, type, done: false, edges: [] });
    }
    rows.push(row);
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (const node of rows[r]) {
      const targets = new Set();
      targets.add(Math.max(0, Math.min(COLS - 1, node.col + randInt(rng, -1, 1))));
      if (rng() < 0.55) targets.add(Math.max(0, Math.min(COLS - 1, node.col + randInt(rng, -1, 1))));
      node.edges = [...targets].sort();
    }
    // every next-floor node must be reachable from somewhere
    for (const next of rows[r + 1]) {
      if (!rows[r].some((n) => n.edges.includes(next.col))) {
        rows[r][Math.max(0, Math.min(COLS - 1, next.col))].edges.push(next.col);
      }
    }
  }
  const boss = { row: ROWS, col: 1.5, type: 'boss', done: false, edges: [] };
  return { rows, boss, ROWS, COLS };
}

/** Which nodes may be clicked right now, given where the run stands. */
export function availableNodes(map, pos) {
  if (!pos) return map.rows[0];
  if (pos.row === map.ROWS - 1) return [map.boss];
  const here = map.rows[pos.row][pos.col];
  return here.edges.map((c) => map.rows[pos.row + 1][c]);
}

/** Spawn a fight scaled to the floor: later floors hit harder and bring friends. */
export function rollEncounter(rng, floor, kind) {
  const scale = 1 + floor * 0.045;
  const spawn = (id) => {
    const def = ENEMIES[id];
    const hp = Math.round(randInt(rng, def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
    return {
      id, name: def.name, art: def.art, hp, maxHp: hp, block: 0,
      str: 0, weak: 0, vuln: 0, poison: 0, explode: false,
      pattern: def.pattern, step: randInt(rng, 0, def.pattern.length - 1),
      elite: !!def.elite, boss: !!def.boss,
    };
  };
  if (kind === 'boss') return [spawn('warden')];
  if (kind === 'elite') return [spawn(pick(rng, ['gremlin', 'lagavulin', 'sentries']))];
  const early = ['slime', 'cultist', 'jawworm', 'looter', 'fungus'];
  const late = ['sentry', 'thief', 'knight', 'witch', 'golem'];
  const pool = floor < 4 ? early : floor < 8 ? [...early, ...late] : late;
  const count = floor < 2 ? 1 : rng() < 0.45 ? 2 : rng() < 0.22 ? 3 : 1;
  return Array.from({ length: count }, () => spawn(pick(rng, pool)));
}

export const intentOf = (enemy) => enemy.pattern[enemy.step % enemy.pattern.length];

/** Damage after Strength, Weak and Vulnerable — the three numbers that run every fight. */
export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.str || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender && defender.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Apply damage through Block; returns the HP actually lost. */
export function dealDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const lost = amount - blocked;
  target.hp = Math.max(0, target.hp - lost);
  return lost;
}
