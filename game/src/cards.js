// The Ninth Bell — card pool, suits and the five rival bell-founders.
// Four suits, each with its own temperament:
//   Bell  (gold)  — tolls: direct damage and ringing combos
//   Wave  (teal)  — flow: draw, heal, bounce back
//   Ember (red)   — burn: cheap aggression, damage over the top
//   Root  (green) — growth: guards, buffs, staying power
// Playing two cards of the same suit in one turn builds Resonance:
// every step of the chain makes the next same-suit card stronger.

export const SUITS = {
  bell:  { name: "Bell",  glyph: "◉", color: "#e8b64c", dark: "#8a5a12", motto: "Toll twice, strike once." },
  wave:  { name: "Wave",  glyph: "≈", color: "#3ec6c6", dark: "#0f5f63", motto: "What flows, returns." },
  ember: { name: "Ember", glyph: "▲", color: "#ef6a4a", dark: "#8c2b12", motto: "Small fire, long shadow." },
  root:  { name: "Root",  glyph: "✿", color: "#7fc96b", dark: "#2f6423", motto: "Hold the ground, grow." },
};

// kind: "creature" (stays on the table, attacks) or "spell" (one effect).
// kw: guard = enemies must attack it first; swift = can attack the turn it lands;
//     echo = draw a card when played; toll = deal its atk to the rival founder on landing.
export const CARDS = [
  // ---- Bell ----
  { id: "bell-imp",     name: "Clapper Imp",      suit: "bell",  cost: 1, kind: "creature", atk: 2, hp: 1, kw: ["swift"], text: "Swift. It rings before it thinks." },
  { id: "bell-warden",  name: "Tower Warden",     suit: "bell",  cost: 2, kind: "creature", atk: 2, hp: 4, kw: ["guard"], text: "Guard. The stairs end here." },
  { id: "bell-choir",   name: "Bronze Choir",     suit: "bell",  cost: 3, kind: "creature", atk: 3, hp: 3, kw: ["toll"],  text: "Toll: deal 3 to the rival founder." },
  { id: "bell-strike",  name: "Ninth Toll",       suit: "bell",  cost: 2, kind: "spell", fx: { dmg: 4 }, text: "Deal 4 damage to any target." },
  { id: "bell-peal",    name: "Great Peal",       suit: "bell",  cost: 4, kind: "spell", fx: { dmgAll: 3 }, text: "Deal 3 damage to every rival creature." },
  { id: "bell-founder", name: "Master Founder",   suit: "bell",  cost: 5, kind: "creature", atk: 5, hp: 6, kw: ["guard", "toll"], text: "Guard. Toll: deal 5 to the rival founder." },
  // ---- Wave ----
  { id: "wave-minnow",  name: "Glass Minnow",     suit: "wave",  cost: 1, kind: "creature", atk: 1, hp: 2, kw: ["echo"], text: "Echo: draw a card." },
  { id: "wave-heron",   name: "Tide Heron",       suit: "wave",  cost: 2, kind: "creature", atk: 3, hp: 2, kw: ["swift"], text: "Swift. It lands where the water was." },
  { id: "wave-singer",  name: "Cistern Singer",   suit: "wave",  cost: 3, kind: "creature", atk: 2, hp: 5, kw: ["echo"], text: "Echo: draw a card." },
  { id: "wave-mend",    name: "Rain Mend",        suit: "wave",  cost: 1, kind: "spell", fx: { heal: 5 }, text: "Restore 5 life to your founder." },
  { id: "wave-surge",   name: "Undertow",         suit: "wave",  cost: 2, kind: "spell", fx: { dmg: 3, draw: 1 }, text: "Deal 3 damage. Draw a card." },
  { id: "wave-leviathan", name: "Bell Leviathan", suit: "wave",  cost: 6, kind: "creature", atk: 6, hp: 7, kw: ["echo"], text: "Echo: draw a card. It surfaces ringing." },
  // ---- Ember ----
  { id: "ember-spark",  name: "Cinder Pup",       suit: "ember", cost: 1, kind: "creature", atk: 2, hp: 1, kw: [], text: "All teeth, no patience." },
  { id: "ember-smith",  name: "Ash Smith",        suit: "ember",  cost: 2, kind: "creature", atk: 3, hp: 3, kw: [], text: "Forges bells that burn the ringer." },
  { id: "ember-hound",  name: "Kiln Hound",       suit: "ember",  cost: 3, kind: "creature", atk: 4, hp: 3, kw: ["swift"], text: "Swift. The kiln door is open." },
  { id: "ember-lash",   name: "Slag Lash",        suit: "ember",  cost: 1, kind: "spell", fx: { dmg: 3 }, text: "Deal 3 damage to any target." },
  { id: "ember-raise",  name: "Stoke the Fire",   suit: "ember",  cost: 2, kind: "spell", fx: { buff: 2 }, text: "Give a friendly creature +2/+2." },
  { id: "ember-dragon", name: "Furnace Wyrm",     suit: "ember",  cost: 5, kind: "creature", atk: 6, hp: 5, kw: ["toll"], text: "Toll: deal 6 to the rival founder." },
  // ---- Root ----
  { id: "root-sprout",  name: "Sprout Keeper",    suit: "root",  cost: 1, kind: "creature", atk: 1, hp: 3, kw: ["guard"], text: "Guard. Small roots, deep hold." },
  { id: "root-bear",    name: "Moss Bear",        suit: "root",  cost: 3, kind: "creature", atk: 3, hp: 6, kw: ["guard"], text: "Guard. It sleeps through sieges." },
  { id: "root-druid",   name: "Graft Druid",      suit: "root",  cost: 2, kind: "creature", atk: 2, hp: 3, kw: ["echo"], text: "Echo: draw a card." },
  { id: "root-bark",    name: "Barkskin",         suit: "root",  cost: 1, kind: "spell", fx: { buffHp: 4 }, text: "Give a friendly creature +0/+4 and Guard." },
  { id: "root-thorns",  name: "Thorn Volley",     suit: "root",  cost: 3, kind: "spell", fx: { dmg: 5 }, text: "Deal 5 damage to any target." },
  { id: "root-elder",   name: "Elder of the Grove", suit: "root", cost: 5, kind: "creature", atk: 4, hp: 8, kw: ["guard", "echo"], text: "Guard. Echo: draw a card." },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// The starter deck: two copies of the cheap core, one of each finisher.
export const STARTER_DECK = [
  "bell-imp", "bell-imp", "bell-warden", "bell-warden", "bell-strike", "bell-choir",
  "wave-minnow", "wave-minnow", "wave-heron", "wave-heron", "wave-mend", "wave-surge",
  "ember-spark", "ember-spark", "ember-smith", "ember-smith", "ember-lash", "ember-hound",
  "root-sprout", "root-sprout", "root-druid", "root-bear", "root-bark", "root-thorns",
  "bell-peal", "ember-raise", "wave-singer", "root-elder", "bell-founder", "ember-dragon",
];

// Five rival founders up the tower. Each favours a suit and hits harder.
export const RIVALS = [
  { name: "Pell the Apprentice", title: "First Landing", hp: 22, suit: "root",
    deck: ["root-sprout", "root-sprout", "root-druid", "ember-spark", "wave-minnow", "bell-imp", "root-bear", "ember-smith", "wave-heron", "root-thorns", "bell-warden", "ember-lash"],
    taunt: "Mind the rope. It bites." },
  { name: "Sister Marrow", title: "The Cistern Choir", hp: 26, suit: "wave",
    deck: ["wave-minnow", "wave-minnow", "wave-heron", "wave-heron", "wave-singer", "wave-surge", "wave-mend", "bell-imp", "root-druid", "wave-leviathan", "bell-strike", "root-sprout"],
    taunt: "Sing with the water, or drown politely." },
  { name: "Karg the Kilnmaster", title: "The Furnace Floor", hp: 28, suit: "ember",
    deck: ["ember-spark", "ember-spark", "ember-smith", "ember-smith", "ember-hound", "ember-hound", "ember-lash", "ember-lash", "ember-raise", "bell-choir", "ember-dragon", "wave-heron"],
    taunt: "Your bell will melt beautifully." },
  { name: "Warden Ysolde", title: "The Bell Loft", hp: 30, suit: "bell",
    deck: ["bell-imp", "bell-imp", "bell-warden", "bell-warden", "bell-choir", "bell-choir", "bell-strike", "bell-peal", "root-bear", "wave-singer", "bell-founder", "ember-hound"],
    taunt: "Eight bells answer to me. The ninth is mine." },
  { name: "The Ninth Founder", title: "Top of the Tower", hp: 34, suit: "bell",
    deck: ["bell-founder", "ember-dragon", "wave-leviathan", "root-elder", "bell-choir", "ember-hound", "wave-heron", "bell-peal", "root-thorns", "bell-strike", "wave-surge", "ember-raise", "root-bear", "bell-warden"],
    taunt: "Ring it, then. If your hands still work." },
];
