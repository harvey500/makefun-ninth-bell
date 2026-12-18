// Rendering: title screen, the duel table, draft, win and loss screens.
// Cards are parchment faces with a suit-coloured frame, a big cost gem,
// readable attack/health, keyword ribbons and an SVG emblem per suit.

import { SUITS, RIVALS } from "./cards.js";
import { canPlay, guardsOf } from "./engine.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// One emblem per suit, drawn as inline SVG so screenshots stay crisp.
function emblem(suit, size = 54) {
  const c = SUITS[suit].color;
  const art = {
    bell: `<path d="M32 8 q14 4 14 22 l4 10 H14 l4-10 q0-18 14-22z" fill="${c}"/><circle cx="32" cy="48" r="6" fill="${c}"/><rect x="28" y="2" width="8" height="8" rx="2" fill="${c}"/>`,
    wave: `<path d="M6 26 q9-12 18 0 t18 0 t16 0" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M6 42 q9-12 18 0 t18 0 t16 0" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>`,
    ember: `<path d="M32 4 q16 18 10 32 q-4 10-10 10 q-6 0-10-10 Q16 22 32 4z" fill="${c}"/><path d="M32 26 q7 8 4 14 q-2 4-4 4 q-2 0-4-4 q-3-6 4-14z" fill="#ffd9a0"/>`,
    root: `<path d="M32 54 V30" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M32 34 q-16 2-20-14 q16-2 20 14z" fill="${c}"/><path d="M32 28 q16 2 20-14 q-16-2-20 14z" fill="${c}" opacity=".7"/><path d="M32 54 q-10 4-16 2 M32 54 q10 4 16 2" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  }[suit];
  return `<svg class="emblem" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${art}</svg>`;
}

const KW_LABEL = { guard: "GUARD", swift: "SWIFT", echo: "ECHO", toll: "TOLL" };

export function cardFace(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ["card", `suit-${card.suit}`];
  if (opts.playable) classes.push("playable");
  if (opts.dim) classes.push("dim");
  if (opts.selected) classes.push("selected");
  if (opts.ready) classes.push("ready");
  if (opts.small) classes.push("small");
  const stats = card.kind === "creature"
    ? `<div class="stats"><span class="atk" title="Attack">⚔ ${card.atk}</span><span class="hp ${card.hp < card.maxHp ? "hurt" : ""}" title="Health">♥ ${card.hp}</span></div>`
    : `<div class="stats spell-tag">SPELL</div>`;
  const kws = (card.kw || []).map((k) => `<span class="kw">${KW_LABEL[k]}</span>`).join("");
  return `<article class="${classes.join(" ")}" data-uid="${card.uid}" style="--suit:${suit.color};--suit-dark:${suit.dark}"
      ${opts.action ? `data-action="${opts.action}"` : ""} tabindex="0" role="button"
      aria-label="${esc(card.name)}, cost ${card.cost}, ${suit.name}">
    <header><span class="cost" title="Energy cost">${card.cost}</span><h3>${esc(card.name)}</h3></header>
    <div class="art">${emblem(card.suit, opts.small ? 40 : 56)}<span class="suit-name">${suit.glyph} ${suit.name}</span></div>
    <div class="kws">${kws}</div>
    <p class="text">${esc(card.text)}</p>
    ${stats}
  </article>`;
}

function cardBack(suit) {
  return `<div class="card back" style="--suit:${SUITS[suit].color}" aria-label="Rival card, face down">
    <div class="back-inner">${emblem(suit, 44)}<span>✦</span></div></div>`;
}

function founderPlate(who, side, state) {
  const pct = Math.max(0, Math.min(100, (who.hp / who.maxHp) * 100));
  const gems = Array.from({ length: who.maxEnergy }, (_, i) =>
    `<span class="gem ${i < who.energy ? "lit" : ""}"></span>`).join("");
  const targetable = state.selected && side === "rival";
  return `<section class="plate ${side} ${targetable ? "targetable" : ""}" data-action="founder" data-side="${side}">
    <div class="portrait">${emblem(who.suit || "bell", 46)}</div>
    <div class="plate-main">
      <div class="plate-name">${esc(who.name)} <small>${esc(who.title)}</small></div>
      <div class="lifebar"><div class="lifefill" style="width:${pct}%"></div>
        <span class="life-num">♥ ${who.hp} / ${who.maxHp}${who.shield ? ` · 🛡 ${who.shield}` : ""}</span></div>
      <div class="plate-row"><span class="gems" title="Energy">${gems}</span>
        <span class="pile">Deck ${who.deck.length} · Hand ${who.hand.length}</span></div>
    </div>
  </section>`;
}

function boardRow(who, side, state) {
  const slots = who.board.map((c) => cardFace(c, {
    small: true,
    ready: side === "player" && c.ready && state.phase === "player",
    selected: state.selected?.attacker === c.uid,
    action: side === "player" ? "creature" : "target-creature",
  })).join("");
  const empty = Array.from({ length: Math.max(0, 4 - who.board.length) },
    () => `<div class="slot"></div>`).join("");
  return `<div class="board ${side}">${slots}${empty}</div>`;
}

function duelScreen(state) {
  const { player, rival } = state;
  const hand = player.hand.map((c, i) => cardFace(c, {
    playable: canPlay(state, c),
    dim: !canPlay(state, c),
    selected: state.selected?.spell === c.uid,
    action: "hand",
  })).join("");
  const rivalHand = rival.hand.map(() => cardBack(rival.suit || "bell")).join("");
  const ladder = RIVALS.map((r, i) =>
    `<span class="rung ${i < state.rung ? "done" : i === state.rung ? "now" : ""}" title="${esc(r.name)}">${i < state.rung ? "🔔" : i + 1}</span>`).join("");
  const hint = state.message
    || (state.selected?.spell ? "Choose a target — a creature or the rival founder."
      : state.selected?.attacker ? "Choose who to strike. Guards must be struck first."
      : state.phase === "player" ? "Play cards (keys 1–8), click a ready creature to attack, Enter ends your turn."
      : `${rival.name} is ringing…`);
  return `<main class="table">
    <aside class="rail">
      <h1 class="logo">THE<br>NINTH<br>BELL</h1>
      <div class="ladder" title="Tower ladder">${ladder}</div>
      <div class="score">Bells rung <b>${state.bells} / 5</b><br>Turn <b>${state.turn}</b></div>
      <div class="resonance ${state.resonance ? "hot" : ""}">
        <span>RESONANCE</span><b>${state.lastSuit ? `${SUITS[state.lastSuit].glyph} ×${state.resonance}` : "—"}</b>
        <small>Chain one suit to empower it</small>
      </div>
      <ol class="log">${state.log.map((l) => `<li>${esc(l)}</li>`).join("")}</ol>
      <button class="end-turn" data-action="end" ${state.phase !== "player" ? "disabled" : ""}>End Turn ⏎</button>
    </aside>
    <section class="felt">
      <div class="rival-hand">${rivalHand}</div>
      ${founderPlate(rival, "rival", state)}
      ${boardRow(rival, "rival", state)}
      <div class="midline"><span>${esc(hint)}</span></div>
      ${boardRow(player, "player", state)}
      ${founderPlate(player, "player", state)}
      <div class="hand">${hand}</div>
    </section>
  </main>`;
}

function titleScreen(state) {
  const suits = Object.values(SUITS).map((s) =>
    `<div class="suit-card" style="--suit:${s.color}">${emblem(Object.keys(SUITS).find((k) => SUITS[k] === s), 52)}
      <b>${s.glyph} ${s.name}</b><small>${s.motto}</small></div>`).join("");
  const ladder = RIVALS.map((r, i) =>
    `<li><span>${i + 1}</span><b>${esc(r.name)}</b><small>${esc(r.title)} · ♥ ${r.hp}</small></li>`).join("");
  return `<main class="title-screen">
    <div class="tower" aria-hidden="true">${"🔔".repeat(1)}<div class="tower-body"></div></div>
    <p class="kicker">A FOUR-SUIT CARD DUEL</p>
    <h1 class="game-title">THE NINTH BELL</h1>
    <p class="tagline">Eight bells answer to the tower's founders. Climb five landings,
      out-ring five rivals, and claim the ninth — with a deck you draft as you rise.</p>
    <div class="suit-row">${suits}</div>
    <div class="title-cols">
      <section class="howto"><h2>How to duel</h2>
        <p>Each turn your energy grows. Play creatures and spells from your hand;
        ready creatures strike rival creatures or the rival founder — <b>Guards</b> must be struck first.</p>
        <p><b>Resonance:</b> chain cards of one suit in a turn and each next card of that suit
        lands stronger. Win a duel to draft a new card and heal. Lose, and the tower keeps your bell.</p>
        <p class="keys">Mouse to play · keys <b>1–8</b> play a card · <b>Enter</b> ends turn · <b>R</b> restarts</p>
      </section>
      <section class="ladder-list"><h2>The tower</h2><ol>${ladder}</ol></section>
    </div>
    <button class="big-btn" data-action="start">🔔 &nbsp;Ring the First Bell</button>
  </main>`;
}

function draftScreen(state) {
  const cards = state.draft.map((c) => cardFace({ ...c, uid: c.id }, { playable: true, action: "draft" })).join("");
  return `<main class="end-screen draft">
    <p class="kicker">LANDING ${state.rung + 1} CLEARED · 🔔 ${state.bells} / 5 BELLS</p>
    <h1 class="game-title small">The bell is yours.</h1>
    <p class="tagline">You heal 6 life. Draft one card into your deck before the next landing —
      ${esc(RIVALS[state.rung + 1].name)} is already listening.</p>
    <div class="draft-row">${cards}</div>
    <button class="ghost-btn" data-action="draft-skip">Skip the draft</button>
  </main>`;
}

function endScreen(state, won) {
  const rival = RIVALS[Math.min(state.rung, RIVALS.length - 1)];
  return `<main class="end-screen ${won ? "won" : "lost"}">
    <div class="end-bell">${won ? "🔔" : "🔕"}</div>
    <p class="kicker">${won ? "TOP OF THE TOWER" : `FALLEN AT ${esc(rival.title.toUpperCase())}`}</p>
    <h1 class="game-title">${won ? "THE NINTH BELL RINGS" : "SILENCE ON THE STAIRS"}</h1>
    <p class="tagline">${won
      ? "Five rivals out-rung, one deck drafted card by card, and the ninth bell answers to your hand now. The whole valley hears it."
      : `${esc(rival.name)} keeps the landing. Your cards scatter down the tower steps — gather them, re-draft, and climb again.`}</p>
    <div class="final-score">
      <div><b>${state.bells} / 5</b><small>Bells rung</small></div>
      <div><b>${state.deckIds.length}</b><small>Cards in deck</small></div>
      <div><b>${state.turn}</b><small>Turns in last duel</small></div>
      <div><b>${won ? "♥ " + Math.max(0, state.player.hp) : "♥ 0"}</b><small>Life remaining</small></div>
    </div>
    <button class="big-btn" data-action="restart">${won ? "🔔 &nbsp;Climb Again" : "↻ &nbsp;Gather Your Cards &amp; Retry"}</button>
  </main>`;
}

export function render(state, root) {
  root.innerHTML =
    state.screen === "title" ? titleScreen(state)
    : state.screen === "draft" ? draftScreen(state)
    : state.screen === "win" ? endScreen(state, true)
    : state.screen === "loss" ? endScreen(state, false)
    : duelScreen(state);
}
