// Emberdeck content tables: every card, enemy, relic, potion and event in the Hollow Spire.
// Cards are pure data; engine.js interprets the effect fields (dmg, block, draw, ...).
// `up` holds the upgraded values a rest site or event can forge into a card.

export const CARDS = {
  // ---- starter deck ----
  strike:   { name:'Ember Strike', cost:1, type:'Attack', rarity:'starter', art:'🗡️', dmg:6, text:'Deal <b>6</b> damage.', up:{dmg:9}, upText:'Deal <b>9</b> damage.' },
  guard:    { name:'Ashen Guard', cost:1, type:'Skill', rarity:'starter', art:'🛡️', block:5, text:'Gain <b>5</b> Block.', up:{block:8}, upText:'Gain <b>8</b> Block.' },
  kindle:   { name:'Kindle', cost:0, type:'Skill', rarity:'starter', art:'🔥', draw:1, exhaust:true, text:'Draw <b>1</b> card. Exhaust.', up:{draw:2}, upText:'Draw <b>2</b> cards. Exhaust.' },
  // ---- common ----
  cleave:   { name:'Cinder Cleave', cost:1, type:'Attack', rarity:'common', art:'🪓', dmg:8, aoe:true, text:'Deal <b>8</b> damage to ALL enemies.', up:{dmg:11}, upText:'Deal <b>11</b> damage to ALL enemies.' },
  pommel:   { name:'Pommel Jab', cost:1, type:'Attack', rarity:'common', art:'👊', dmg:7, draw:1, text:'Deal <b>7</b> damage. Draw <b>1</b> card.', up:{dmg:9,draw:2}, upText:'Deal <b>9</b> damage. Draw <b>2</b> cards.' },
  shrug:    { name:'Shrug It Off', cost:1, type:'Skill', rarity:'common', art:'🧥', block:8, draw:1, text:'Gain <b>8</b> Block. Draw <b>1</b> card.', up:{block:11}, upText:'Gain <b>11</b> Block. Draw <b>1</b> card.' },
  twin:     { name:'Twin Fangs', cost:1, type:'Attack', rarity:'common', art:'🦷', dmg:5, hits:2, text:'Deal <b>5</b> damage <b>twice</b>.', up:{dmg:7}, upText:'Deal <b>7</b> damage <b>twice</b>.' },
  trip:     { name:'Rubble Trip', cost:0, type:'Skill', rarity:'common', art:'🪨', vuln:2, text:'Apply <b>2 Vulnerable</b>.', up:{vuln:3}, upText:'Apply <b>3 Vulnerable</b>.' },
  intimidate:{ name:'War Cry', cost:0, type:'Skill', rarity:'common', art:'📣', weak:1, aoe:true, exhaust:true, text:'Apply <b>1 Weak</b> to ALL enemies. Exhaust.', up:{weak:2}, upText:'Apply <b>2 Weak</b> to ALL enemies. Exhaust.' },
  ironwall: { name:'Iron Wall', cost:2, type:'Skill', rarity:'common', art:'🧱', block:15, text:'Gain <b>15</b> Block.', up:{block:20}, upText:'Gain <b>20</b> Block.' },
  venom:    { name:'Venom Dart', cost:1, type:'Attack', rarity:'common', art:'🎯', dmg:4, poison:4, text:'Deal <b>4</b> damage. Apply <b>4 Poison</b>.', up:{dmg:6,poison:6}, upText:'Deal <b>6</b> damage. Apply <b>6 Poison</b>.' },
  flex:     { name:'Flex', cost:0, type:'Skill', rarity:'common', art:'💪', str:2, text:'Gain <b>2 Strength</b>.', up:{str:3}, upText:'Gain <b>3 Strength</b>.' },
  headbutt: { name:'Headbutt', cost:1, type:'Attack', rarity:'common', art:'🐏', dmg:9, text:'Deal <b>9</b> damage.', up:{dmg:12}, upText:'Deal <b>12</b> damage.' },
  // ---- uncommon ----
  uppercut: { name:'Sundering Blow', cost:2, type:'Attack', rarity:'uncommon', art:'⚒️', dmg:13, weak:1, vuln:1, text:'Deal <b>13</b> damage. Apply <b>1 Weak</b> and <b>1 Vulnerable</b>.', up:{dmg:16,weak:2,vuln:2}, upText:'Deal <b>16</b> damage. Apply <b>2 Weak</b> and <b>2 Vulnerable</b>.' },
  whirlwind:{ name:'Whirlwind', cost:2, type:'Attack', rarity:'uncommon', art:'🌪️', dmg:7, hits:2, aoe:true, text:'Deal <b>7</b> damage <b>twice</b> to ALL enemies.', up:{dmg:9}, upText:'Deal <b>9</b> damage <b>twice</b> to ALL enemies.' },
  flamewall:{ name:'Flame Wall', cost:1, type:'Skill', rarity:'uncommon', art:'🧯', block:7, str:1, text:'Gain <b>7</b> Block and <b>1 Strength</b>.', up:{block:10,str:2}, upText:'Gain <b>10</b> Block and <b>2 Strength</b>.' },
  battletrance:{ name:'Battle Trance', cost:0, type:'Skill', rarity:'uncommon', art:'🌀', draw:3, exhaust:true, text:'Draw <b>3</b> cards. Exhaust.', up:{draw:4}, upText:'Draw <b>4</b> cards. Exhaust.' },
  bloodlet: { name:'Blood Offering', cost:0, type:'Skill', rarity:'uncommon', art:'🩸', selfDmg:3, energy:2, exhaust:true, text:'Lose <b>3</b> HP. Gain <b>2 Energy</b>. Exhaust.', up:{energy:3}, upText:'Lose <b>3</b> HP. Gain <b>3 Energy</b>. Exhaust.' },
  catalyst: { name:'Catalyst', cost:1, type:'Skill', rarity:'uncommon', art:'🧪', poisonMult:2, exhaust:true, text:'<b>Double</b> an enemy\u2019s Poison. Exhaust.', up:{poisonMult:3}, upText:'<b>Triple</b> an enemy\u2019s Poison. Exhaust.' },
  dash:     { name:'Ember Dash', cost:2, type:'Attack', rarity:'uncommon', art:'💨', dmg:10, block:10, text:'Deal <b>10</b> damage. Gain <b>10</b> Block.', up:{dmg:13,block:13}, upText:'Deal <b>13</b> damage. Gain <b>13</b> Block.' },
  inflame:  { name:'Inflame', cost:1, type:'Power', rarity:'uncommon', art:'🌋', str:2, text:'Gain <b>2 Strength</b>.', up:{str:3}, upText:'Gain <b>3 Strength</b>.' },
  stoneskin:{ name:'Stone Skin', cost:1, type:'Power', rarity:'uncommon', art:'🗿', power:'skin', text:'At the start of your turn, gain <b>4 Block</b>.', up:{powerVal:6}, upText:'At the start of your turn, gain <b>6 Block</b>.', powerVal:4 },
  footwork: { name:'Footwork', cost:1, type:'Power', rarity:'uncommon', art:'👣', dex:2, text:'Gain <b>2 Dexterity</b>. Block cards give more.', up:{dex:3}, upText:'Gain <b>3 Dexterity</b>. Block cards give more.' },
  poisoncloud:{ name:'Poison Cloud', cost:2, type:'Skill', rarity:'uncommon', art:'☠️', poison:5, aoe:true, text:'Apply <b>5 Poison</b> to ALL enemies.', up:{poison:7}, upText:'Apply <b>7 Poison</b> to ALL enemies.' },
  secondwind:{ name:'Second Wind', cost:1, type:'Skill', rarity:'uncommon', art:'🌬️', heal:7, exhaust:true, text:'Heal <b>7</b> HP. Exhaust.', up:{heal:11}, upText:'Heal <b>11</b> HP. Exhaust.' },
  rage:     { name:'Rage', cost:0, type:'Skill', rarity:'uncommon', art:'😤', power:'rage', exhaust:true, text:'This turn, Attacks give <b>3 Block</b>. Exhaust.', up:{powerVal:5}, upText:'This turn, Attacks give <b>5 Block</b>. Exhaust.', powerVal:3 },
  // ---- rare ----
  bludgeon: { name:'Bludgeon', cost:3, type:'Attack', rarity:'rare', art:'🏏', dmg:32, text:'Deal <b>32</b> damage.', up:{dmg:42}, upText:'Deal <b>42</b> damage.' },
  immolate: { name:'Immolate', cost:2, type:'Attack', rarity:'rare', art:'☄️', dmg:21, aoe:true, text:'Deal <b>21</b> damage to ALL enemies.', up:{dmg:28}, upText:'Deal <b>28</b> damage to ALL enemies.' },
  demonform:{ name:'Demon Form', cost:3, type:'Power', rarity:'rare', art:'😈', power:'demon', text:'At the start of your turn, gain <b>2 Strength</b>.', up:{powerVal:3}, upText:'At the start of your turn, gain <b>3 Strength</b>.', powerVal:2 },
  offering: { name:'Offering', cost:0, type:'Skill', rarity:'rare', art:'🕯️', selfDmg:6, energy:2, draw:3, exhaust:true, text:'Lose <b>6</b> HP. Gain <b>2 Energy</b>. Draw <b>3</b> cards. Exhaust.', up:{draw:5}, upText:'Lose <b>6</b> HP. Gain <b>2 Energy</b>. Draw <b>5</b> cards. Exhaust.' },
  reaper:   { name:'Reaper', cost:2, type:'Attack', rarity:'rare', art:'💀', dmg:12, aoe:true, lifesteal:true, exhaust:true, text:'Deal <b>12</b> damage to ALL enemies. Heal HP equal to unblocked damage. Exhaust.', up:{dmg:16}, upText:'Deal <b>16</b> damage to ALL enemies. Heal HP equal to unblocked damage. Exhaust.' },
  barricade:{ name:'Barricade', cost:3, type:'Power', rarity:'rare', art:'🏰', power:'barricade', text:'Block is <b>not removed</b> at the start of your turn.', up:{cost:2}, upText:'Block is <b>not removed</b> at the start of your turn.' },
  limitbreak:{ name:'Limit Break', cost:1, type:'Skill', rarity:'rare', art:'🚀', strMult:2, exhaust:true, text:'<b>Double</b> your Strength. Exhaust.', up:{exhaust:false}, upText:'<b>Double</b> your Strength.' },
  exhume:   { name:'Phoenix Heart', cost:1, type:'Skill', rarity:'rare', art:'🐦‍🔥', heal:12, str:1, exhaust:true, text:'Heal <b>12</b> HP. Gain <b>1 Strength</b>. Exhaust.', up:{heal:18,str:2}, upText:'Heal <b>18</b> HP. Gain <b>2 Strength</b>. Exhaust.' },
  corpse:   { name:'Corpse Explosion', cost:2, type:'Skill', rarity:'rare', art:'💥', poison:6, explode:true, text:'Apply <b>6 Poison</b>. When this enemy dies, it deals its max HP to ALL others.', up:{poison:9}, upText:'Apply <b>9 Poison</b>. When this enemy dies, it deals its max HP to ALL others.' },
  juggernaut:{ name:'Juggernaut', cost:2, type:'Power', rarity:'rare', art:'🦏', power:'jugger', text:'Whenever you gain Block, deal <b>5</b> damage to a random enemy.', up:{powerVal:7}, upText:'Whenever you gain Block, deal <b>7</b> damage to a random enemy.', powerVal:5 },
};

export const STARTER_DECK = ['strike','strike','strike','strike','guard','guard','guard','guard','kindle','cleave'];
export const REWARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'starter');

// Enemy intent patterns cycle in order (with a little seeded jitter on the first step).
// kind: attack | block | buff (strength) | debuff (weak/vuln/poison on the player) | heal
export const ENEMIES = {
  slime:    { name:'Cinder Slime', art:'🫠', hp:[28,34], pattern:[{k:'attack',v:7},{k:'debuff',weak:1},{k:'attack',v:9}] },
  cultist:  { name:'Ash Cultist', art:'🧙', hp:[34,40], pattern:[{k:'buff',v:2},{k:'attack',v:6},{k:'attack',v:8}] },
  jawworm:  { name:'Jaw Worm', art:'🪱', hp:[40,46], pattern:[{k:'attack',v:11},{k:'block',v:6},{k:'attack',v:7}] },
  looter:   { name:'Grave Looter', art:'🦝', hp:[36,42], pattern:[{k:'attack',v:8},{k:'attack',v:8},{k:'block',v:8}] },
  fungus:   { name:'Sporecap', art:'🍄', hp:[30,36], pattern:[{k:'debuff',poison:3},{k:'attack',v:6},{k:'debuff',weak:1}] },
  sentry:   { name:'Bronze Sentry', art:'🤖', hp:[44,50], pattern:[{k:'block',v:10},{k:'attack',v:9},{k:'attack',v:9}] },
  thief:    { name:'Ember Thief', art:'🦊', hp:[38,44], pattern:[{k:'attack',v:10},{k:'debuff',vuln:1},{k:'attack',v:12}] },
  knight:   { name:'Hollow Knight', art:'♞', hp:[58,66], pattern:[{k:'attack',v:12},{k:'block',v:12},{k:'buff',v:2},{k:'attack',v:15}] },
  witch:    { name:'Hex Witch', art:'🧙‍♀️', hp:[48,54], pattern:[{k:'debuff',weak:2},{k:'attack',v:11},{k:'debuff',vuln:2},{k:'attack',v:14}] },
  golem:    { name:'Magma Golem', art:'🌋', hp:[72,82], pattern:[{k:'attack',v:14},{k:'attack',v:14},{k:'buff',v:3}] },
  // elites
  gremlin:  { name:'Gremlin Nob', art:'👺', hp:[86,94], elite:true, pattern:[{k:'buff',v:2},{k:'attack',v:16},{k:'attack',v:12},{k:'debuff',vuln:2}] },
  lagavulin:{ name:'Lagavulin', art:'🦟', hp:[98,108], elite:true, pattern:[{k:'attack',v:18},{k:'debuff',weak:1,vuln:1},{k:'attack',v:18},{k:'block',v:14}] },
  sentries: { name:'Sentry Prime', art:'🗼', hp:[92,100], elite:true, pattern:[{k:'block',v:16},{k:'attack',v:13},{k:'attack',v:13},{k:'buff',v:2}] },
  // boss
  warden:   { name:'The Hollow Warden', art:'👑', hp:[210,210], boss:true,
              pattern:[{k:'attack',v:16},{k:'debuff',weak:2},{k:'attack',v:9,hits:3},{k:'block',v:20},{k:'buff',v:3},{k:'attack',v:24}] },
};

export const RELICS = {
  lantern:  { name:'Ember Lantern', art:'🏮', text:'Start each combat with 1 extra Energy on turn 1.' },
  bloodvial:{ name:'Blood Vial', art:'🩸', text:'Heal 2 HP after every battle.' },
  anchor:   { name:'Bronze Anchor', art:'⚓', text:'Start each combat with 10 Block.' },
  whetstone:{ name:'Whetstone', art:'🪨', text:'Start each combat with 1 Strength.' },
  bag:      { name:'Bag of Marbles', art:'🔮', text:'Enemies start combat with 1 Vulnerable.' },
  boots:    { name:'Winged Boots', art:'🥾', text:'Gain 25 extra gold after every battle.' },
  heart:    { name:'Burning Heart', art:'❤️‍🔥', text:'+14 Max HP. Heal 14 now.' },
  pen:      { name:'Pen Nib', art:'🖋️', text:'Draw 1 extra card on turn 1.' },
  belt:     { name:'Potion Belt', art:'🧰', text:'Gain a random potion after every elite.' },
  coin:     { name:'Old Coin', art:'🪙', text:'Gain 150 gold now.' },
  mask:     { name:'Smiling Mask', art:'🎭', text:'Shop prices are 25% lower.' },
  flower:   { name:'Happy Flower', art:'🌻', text:'Every 3rd turn, gain 1 Energy.' },
};

export const POTIONS = {
  fire:     { name:'Fire Potion', art:'🧨', text:'Deal 20 damage to ALL enemies.', target:'all' },
  block:    { name:'Block Potion', art:'🧊', text:'Gain 12 Block.', target:'self' },
  strength: { name:'Strength Potion', art:'🍷', text:'Gain 2 Strength.', target:'self' },
  energy:   { name:'Energy Potion', art:'⚡', text:'Gain 2 Energy.', target:'self' },
  heal:     { name:'Regen Potion', art:'🍵', text:'Heal 12 HP.', target:'self' },
  poison:   { name:'Poison Potion', art:'🧪', text:'Apply 8 Poison to ALL enemies.', target:'all' },
};

export const EVENTS = [
  { id:'shrine', art:'⛩️', title:'Forgotten Shrine', body:'A cracked shrine hums with old ember-magic. Offerings of blood were once made here.',
    choices:[
      { label:'Pray', sub:'Heal 18 HP', fx:{heal:18} },
      { label:'Desecrate', sub:'Gain a random relic. Lose 10 HP', fx:{relic:true,selfDmg:10} },
      { label:'Leave', sub:'Nothing happens', fx:{} } ] },
  { id:'forge', art:'⚒️', title:'Wandering Forge', body:'A blind smith tends a forge that burns blue. “One blade, sharpened true — for a price.”',
    choices:[
      { label:'Sharpen a card', sub:'Upgrade a random card in your deck', fx:{upgradeRandom:true} },
      { label:'Buy scrap', sub:'Gain 90 gold, lose 6 HP', fx:{gold:90,selfDmg:6} },
      { label:'Walk on', sub:'Nothing happens', fx:{} } ] },
  { id:'pool', art:'🌊', title:'Mirror Pool', body:'Still water shows you — older, stronger, and holding a card you do not own.',
    choices:[
      { label:'Drink deep', sub:'Gain a random rare card. Lose 8 HP', fx:{rareCard:true,selfDmg:8} },
      { label:'Wash wounds', sub:'Heal 14 HP', fx:{heal:14} },
      { label:'Leave', sub:'Nothing happens', fx:{} } ] },
  { id:'tome', art:'📕', title:'Cursed Tome', body:'The book whispers deck-building secrets. Reading it hurts in a very specific way.',
    choices:[
      { label:'Read it', sub:'Remove a random starter card. Lose 5 HP', fx:{removeStarter:true,selfDmg:5} },
      { label:'Sell it', sub:'Gain 70 gold', fx:{gold:70} },
      { label:'Burn it', sub:'Gain a Fire Potion', fx:{potion:'fire'} } ] },
  { id:'ghost', art:'👻', title:'Friendly Ghost', body:'“I died on floor nine,” the ghost says cheerfully. “Take my lucky coin. Or my advice.”',
    choices:[
      { label:'Take the coin', sub:'Gain 110 gold', fx:{gold:110} },
      { label:'Take the advice', sub:'Upgrade a random card', fx:{upgradeRandom:true} },
      { label:'Share a potion', sub:'Heal 20 HP', fx:{heal:20} } ] },
  { id:'altar', art:'🕯️', title:'Ember Altar', body:'Coals spell your name. The spire is offering you power, and it never offers for free.',
    choices:[
      { label:'Accept', sub:'+10 Max HP. Lose 12 HP now', fx:{maxHp:10,selfDmg:12} },
      { label:'Refuse', sub:'Gain 2 potions', fx:{potion:'energy',potion2:'block'} },
      { label:'Pray quietly', sub:'Heal 10 HP', fx:{heal:10} } ] },
];
