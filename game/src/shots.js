// Screenshot states (?shot=duel|title|win|loss&seed=N): deterministic,
// mid-action scenes rendered by the game's own code for the entry dossier.
import { newRun, startDuel, log } from "./engine.js";
import { cardById } from "./cards.js";

let uid = 9000;
const body = (id, extra = {}) => {
  const c = cardById(id);
  return { ...c, uid: uid++, maxHp: c.hp, ready: false, ...extra };
};
const inHand = (id) => ({ ...cardById(id), uid: uid++ });

export function shotState(kind, seed = 7) {
  const state = newRun(seed);
  if (kind === "title") return state;

  state.rung = kind === "win" ? 4 : 2;
  state.bells = kind === "win" ? 5 : 2;
  startDuel(state);
  const { player, rival } = state;

  // A tense mid-duel table: guards up, a resonance chain ringing,
  // both hands visible, life totals dented on both sides.
  player.hp = 19; rival.hp = 14;
  player.maxEnergy = 5; player.energy = 3;
  rival.maxEnergy = 5; rival.energy = 1;
  state.turn = 6;
  player.board = [
    body("root-bear", { hp: 4, ready: true }),
    body("bell-choir", { ready: true }),
    body("wave-heron", { hp: 1, ready: true }),
  ];
  rival.board = [
    body("ember-hound", {}),
    body("bell-warden", { hp: 2 }),
    body("ember-smith", { hp: 2 }),
  ];
  player.hand = ["bell-strike", "ember-raise", "wave-singer", "root-thorns", "bell-imp"].map(inHand);
  rival.hand = ["ember-lash", "bell-choir", "wave-mend", "root-bear"].map(inHand);
  state.lastSuit = "bell";
  state.resonance = 2;
  state.log = [];
  log(state, "Moss Bear takes 3 (4/6 left).");
  log(state, "Kiln Hound hits You, the Founder for 4.");
  log(state, "You play Bronze Choir (3/3). Resonance ×2!");
  log(state, "Bronze Choir tolls hits Karg the Kilnmaster for 3.");

  if (kind === "win") {
    state.screen = "win";
    player.hp = 11;
    state.deckIds = [...state.deckIds, "bell-founder", "wave-leviathan", "root-elder", "ember-dragon"];
  }
  if (kind === "loss") {
    state.screen = "loss";
    state.rung = 3; state.bells = 3;
    player.hp = 0;
    state.deckIds = [...state.deckIds, "bell-founder", "wave-leviathan", "root-elder"];
  }
  return state;
}
