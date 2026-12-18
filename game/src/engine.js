// Duel engine: turns, energy, resonance chains, combat and the rival AI.
// Pure state transitions — render.js draws whatever this module holds.

import { CARDS, RIVALS, STARTER_DECK, cardById } from "./cards.js";

let uid = 1;
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rand) {
  const deck = ids.map((id) => ({ ...cardById(id), uid: uid++ }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function founder(name, title, hp, deckIds, rand) {
  return {
    name, title, hp, maxHp: hp, shield: 0,
    deck: shuffled(deckIds, rand), hand: [], board: [], discard: [],
    energy: 0, maxEnergy: 0,
  };
}

export function newRun(seed = 7) {
  const rand = mulberry(seed);
  return {
    screen: "title", seed, rand,
    rung: 0, bells: 0, deckIds: [...STARTER_DECK],
    player: null, rival: null, turn: 0, phase: "player",
    lastSuit: null, resonance: 0, log: [], draft: [],
    selected: null, // uid of a creature ready to attack, or a spell awaiting a target
    message: "",
  };
}

export function startDuel(state) {
  const rivalDef = RIVALS[state.rung];
  state.player = founder("You, the Founder", `Landing ${state.rung + 1} of 5`, 30, state.deckIds, state.rand);
  state.rival = founder(rivalDef.name, rivalDef.title, rivalDef.hp, rivalDef.deck, state.rand);
  state.rival.suit = rivalDef.suit;
  state.rival.taunt = rivalDef.taunt;
  state.turn = 0;
  state.screen = "duel";
  state.log = [`${rivalDef.name}: “${rivalDef.taunt}”`];
  draw(state.player, 4);
  draw(state.rival, 4);
  beginTurn(state, "player");
}

function draw(who, n, state) {
  for (let i = 0; i < n; i++) {
    if (who.deck.length === 0) {
      who.hp -= 2; // ringing on an empty rope hurts
      if (state) log(state, `${who.name} reaches for a card that is not there (−2 life).`);
      continue;
    }
    if (who.hand.length < 8) who.hand.push(who.deck.pop());
  }
}

export function log(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 6);
}

function beginTurn(state, side) {
  const who = side === "player" ? state.player : state.rival;
  state.phase = side;
  state.lastSuit = null;
  state.resonance = 0;
  state.selected = null;
  if (side === "player") state.turn += 1;
  who.maxEnergy = Math.min(8, who.maxEnergy + 1);
  who.energy = who.maxEnergy;
  for (const c of who.board) c.ready = true;
  draw(who, 1, state);
  checkEnd(state);
}

// Resonance: chaining the same suit this turn empowers the card.
// Returns the bonus added to damage / healing / creature stats.
function resonanceBonus(state, card) {
  if (state.lastSuit === card.suit) state.resonance += 1;
  else state.resonance = 0;
  state.lastSuit = card.suit;
  return state.resonance;
}

export function canPlay(state, card) {
  return state.screen === "duel" && state.phase === "player"
    && card.cost <= state.player.energy
    && (card.kind !== "creature" || state.player.board.length < 4);
}

// Play a card from the player's hand. Targeted spells return "target"
// and wait for the player to click a creature or founder.
export function playCard(state, cardUid) {
  const hand = state.player.hand;
  const idx = hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return null;
  const card = hand[idx];
  if (!canPlay(state, card)) return null;
  if (card.kind === "spell" && (card.fx.dmg || card.fx.buff || card.fx.buffHp)) {
    state.selected = { spell: cardUid };
    return "target";
  }
  hand.splice(idx, 1);
  state.player.energy -= card.cost;
  resolveCard(state, state.player, state.rival, card);
  return "played";
}

export function resolveCard(state, me, foe, card, target = null) {
  const bonus = me === state.player || me === state.rival ? resonanceBonus(state, card) : 0;
  const ring = bonus > 0 ? ` Resonance ×${bonus}!` : "";
  if (card.kind === "creature") {
    const body = { ...card, hp: card.hp + bonus, maxHp: card.hp + bonus, atk: card.atk + (bonus > 1 ? 1 : 0), ready: card.kw.includes("swift") };
    me.board.push(body);
    log(state, `${me.name} plays ${card.name} (${body.atk}/${body.hp}).${ring}`);
    if (card.kw.includes("echo")) { draw(me, 1, state); log(state, `${card.name} echoes — ${me.name} draws.`); }
    if (card.kw.includes("toll")) damageFounder(state, foe, body.atk, `${card.name} tolls`);
  } else {
    log(state, `${me.name} casts ${card.name}.${ring}`);
    const fx = card.fx;
    if (fx.dmg) hitTarget(state, me, foe, target, fx.dmg + bonus, card.name);
    if (fx.dmgAll) for (const c of [...foe.board]) damageCreature(state, foe, c, fx.dmgAll + bonus);
    if (fx.heal) { me.hp = Math.min(me.maxHp, me.hp + fx.heal + bonus); log(state, `${me.name} restores ${fx.heal + bonus} life.`); }
    if (fx.draw) draw(me, fx.draw, state);
    if (fx.buff && target?.creature) { target.creature.atk += fx.buff + bonus; target.creature.hp += fx.buff + bonus; target.creature.maxHp += fx.buff + bonus; }
    if (fx.buffHp && target?.creature) { target.creature.hp += fx.buffHp + bonus; target.creature.maxHp += fx.buffHp + bonus; if (!target.creature.kw.includes("guard")) target.creature.kw = [...target.creature.kw, "guard"]; }
  }
  sweep(state);
  checkEnd(state);
}

function hitTarget(state, me, foe, target, amount, source) {
  if (!target) target = { founder: foe };
  if (target.creature) damageCreature(state, target.owner, target.creature, amount);
  else damageFounder(state, target.founder, amount, source);
}

export function damageFounder(state, who, amount, source) {
  const blocked = Math.min(who.shield, amount);
  who.shield -= blocked;
  who.hp -= amount - blocked;
  log(state, `${source} hits ${who.name} for ${amount - blocked}${blocked ? ` (${blocked} shielded)` : ""}.`);
}

export function damageCreature(state, owner, creature, amount) {
  creature.hp -= amount;
  log(state, `${creature.name} takes ${amount} (${Math.max(0, creature.hp)}/${creature.maxHp} left).`);
}

function sweep(state) {
  for (const who of [state.player, state.rival]) {
    const dead = who.board.filter((c) => c.hp <= 0);
    for (const c of dead) log(state, `${c.name} shatters like a cracked bell.`);
    who.board = who.board.filter((c) => c.hp > 0);
    who.discard.push(...dead);
  }
}

export function guardsOf(who) { return who.board.filter((c) => c.kw.includes("guard")); }

// Player creature attacks a rival creature or the rival founder.
export function attack(state, attackerUid, target) {
  const me = state.player, foe = state.rival;
  const attacker = me.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || state.phase !== "player") return false;
  const guards = guardsOf(foe);
  if (guards.length && !(target.creature && guards.includes(target.creature))) {
    state.message = "A Guard blocks the way — strike the Guard first.";
    return false;
  }
  attacker.ready = false;
  if (target.creature) {
    damageCreature(state, foe, target.creature, attacker.atk);
    damageCreature(state, me, attacker, target.creature.atk);
  } else {
    damageFounder(state, foe, attacker.atk, attacker.name);
  }
  sweep(state);
  checkEnd(state);
  return true;
}

export function endPlayerTurn(state) {
  if (state.phase !== "player" || state.screen !== "duel") return;
  beginTurn(state, "rival");
}

// One rival action per call so the UI can animate the rival's turn.
// Returns true while the rival still has something to do.
export function rivalStep(state) {
  const me = state.rival, foe = state.player;
  if (state.screen !== "duel") return false;
  // Play the most expensive affordable card; a founder near death
  // reaches for healing first instead of dying with it in hand.
  const playable = me.hand
    .filter((c) => c.cost <= me.energy && (c.kind !== "creature" || me.board.length < 4))
    .sort((a, b) => {
      if (me.hp <= 10) {
        const healA = a.kind === "spell" && a.fx.heal ? 1 : 0;
        const healB = b.kind === "spell" && b.fx.heal ? 1 : 0;
        if (healA !== healB) return healB - healA;
      }
      return b.cost - a.cost;
    });
  if (playable.length) {
    const card = playable[0];
    me.hand.splice(me.hand.indexOf(card), 1);
    me.energy -= card.cost;
    let target = null;
    if (card.kind === "spell" && card.fx.dmg) {
      const killable = foe.board.find((c) => c.hp <= card.fx.dmg);
      target = killable ? { creature: killable, owner: foe } : { founder: foe };
    }
    if (card.kind === "spell" && (card.fx.buff || card.fx.buffHp)) {
      const body = me.board[0];
      if (!body) { me.hand.push(card); me.energy += card.cost; }
      else target = { creature: body, owner: me };
      if (!body) return rivalAttack(state);
    }
    resolveCard(state, me, foe, card, target);
    return state.screen === "duel";
  }
  return rivalAttack(state);
}

function rivalAttack(state) {
  const me = state.rival, foe = state.player;
  const attacker = me.board.find((c) => c.ready && c.atk > 0);
  if (!attacker) { beginTurn(state, "player"); return false; }
  attacker.ready = false;
  const guards = guardsOf(foe);
  const prey = guards[0] || foe.board.filter((c) => c.hp <= attacker.atk).sort((a, b) => b.atk - a.atk)[0];
  if (prey) {
    damageCreature(state, foe, prey, attacker.atk);
    damageCreature(state, me, attacker, prey.atk);
  } else {
    damageFounder(state, foe, attacker.atk, attacker.name);
  }
  sweep(state);
  checkEnd(state);
  return state.screen === "duel";
}

function checkEnd(state) {
  if (state.screen !== "duel") return;
  if (state.rival.hp <= 0) {
    state.bells += 1;
    if (state.rung >= RIVALS.length - 1) state.screen = "win";
    else {
      state.screen = "draft";
      const pool = CARDS.filter((c) => c.cost >= 2);
      state.draft = [0, 1, 2].map(() => pool[Math.floor(state.rand() * pool.length)]);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
    }
  } else if (state.player.hp <= 0) {
    state.screen = "loss";
  }
}

export function pickDraft(state, cardId) {
  if (cardId) state.deckIds.push(cardId);
  state.rung += 1;
  startDuel(state);
}
