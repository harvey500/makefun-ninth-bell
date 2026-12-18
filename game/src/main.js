// Input wiring: mouse clicks on cards, creatures and founders;
// keyboard 1–8 plays a hand card, Enter ends the turn, R restarts.
import { newRun, startDuel, playCard, resolveCard, attack, endPlayerTurn, rivalStep, pickDraft } from "./engine.js";
import { render } from "./render.js";
import { shotState } from "./shots.js";
import { sfx } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
let state = params.has("shot")
  ? shotState(params.get("shot"), Number(params.get("seed") || 7))
  : newRun(Number(params.get("seed") || 7));

function draw() { render(state, root); }

function afterAction() {
  draw();
  if (state.screen === "win") sfx.win();
  if (state.screen === "loss") sfx.loss();
}

// The rival acts one step at a time so the player can follow the log.
function runRivalTurn() {
  draw();
  const step = () => {
    if (state.screen !== "duel" || state.phase !== "rival") { afterAction(); return; }
    const more = rivalStep(state);
    sfx.hit();
    draw();
    if (more && state.phase === "rival") setTimeout(step, 650);
    else afterAction();
  };
  setTimeout(step, 550);
}

function clickHand(uid) {
  const before = state.player.hand.length;
  const result = playCard(state, uid);
  if (result === "played") { sfx.play(); state.message = ""; }
  else if (result === "target") state.message = "";
  else if (state.player.hand.length === before) {
    const card = state.player.hand.find((c) => c.uid === uid);
    state.message = card && card.cost > state.player.energy
      ? `Not enough energy — ${card.name} costs ${card.cost}, you have ${state.player.energy}.`
      : "Your side of the table is full (4 creatures).";
  }
  afterAction();
}

function clickTarget(target) {
  // A targeted spell is waiting.
  if (state.selected?.spell) {
    const idx = state.player.hand.findIndex((c) => c.uid === state.selected.spell);
    if (idx < 0) { state.selected = null; draw(); return; }
    const card = state.player.hand[idx];
    const friendlySpell = card.fx.buff || card.fx.buffHp;
    if (friendlySpell && !(target.creature && target.owner === state.player)) {
      state.message = `${card.name} needs one of your own creatures.`;
      draw(); return;
    }
    state.player.hand.splice(idx, 1);
    state.player.energy -= card.cost;
    state.selected = null;
    state.message = "";
    sfx.play();
    resolveCard(state, state.player, state.rival, card, target);
    afterAction();
    return;
  }
  // A ready creature is waiting to strike.
  if (state.selected?.attacker) {
    const ok = attack(state, state.selected.attacker, target);
    if (ok) { state.selected = null; state.message = ""; sfx.hit(); }
    afterAction();
  }
}

root.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const uid = Number(el.dataset.uid);
  if (action === "start") { startDuel(state); sfx.play(); afterAction(); }
  else if (action === "restart") { state = newRun(state.seed + 1); draw(); }
  else if (action === "hand") clickHand(uid);
  else if (action === "creature") {
    const c = state.player.board.find((x) => x.uid === uid);
    if (state.selected?.spell) clickTarget({ creature: c, owner: state.player });
    else if (c?.ready && state.phase === "player") {
      state.selected = state.selected?.attacker === uid ? null : { attacker: uid };
      state.message = "";
      draw();
    } else if (c) { state.message = `${c.name} is spent this turn.`; draw(); }
  }
  else if (action === "target-creature") {
    const c = state.rival.board.find((x) => x.uid === uid);
    clickTarget({ creature: c, owner: state.rival });
  }
  else if (action === "founder") {
    const who = el.dataset.side === "rival" ? state.rival : state.player;
    clickTarget({ founder: who });
  }
  else if (action === "end") { endPlayerTurn(state); state.message = ""; runRivalTurn(); }
  else if (action === "draft") { pickDraft(state, el.dataset.uid); sfx.draw(); afterAction(); }
  else if (action === "draft-skip") { pickDraft(state, null); afterAction(); }
});

document.addEventListener("keydown", (event) => {
  if (state.screen === "title" && (event.key === "Enter" || event.key === " ")) {
    startDuel(state); afterAction(); return;
  }
  if (event.key === "r" || event.key === "R") { state = newRun(state.seed + 1); draw(); return; }
  if (state.screen !== "duel" || state.phase !== "player") return;
  if (event.key === "Enter") { endPlayerTurn(state); state.message = ""; runRivalTurn(); }
  else if (event.key === "Escape") { state.selected = null; state.message = ""; draw(); }
  else {
    const n = Number(event.key);
    if (n >= 1 && n <= state.player.hand.length) clickHand(state.player.hand[n - 1].uid);
  }
});

draw();
