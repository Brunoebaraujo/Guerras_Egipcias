import test from "node:test";
import assert from "node:assert/strict";
import { CARD_KEYS, CARDS, PRAGAS, TOKENS, CONTENT_SIG, collectionSignature, byKey } from "../../src/domain/engine.js";
import { DEFAULT_PRESETS } from "../../src/domain/presets.js";
import { freshMatch } from "../../src/match/index.js";
import { applyRecorded, createRecord, replayRecord } from "../../src/match/record.js";
import { filterStateForSeat } from "../../src/net/filterState.js";
import { deckJogavel } from "../../src/storage/deckLibrary.js";
import { effectivePresets } from "../../src/storage/presetLibrary.js";
import { PRESETS, CARD_CATALOG } from "../../public/vr/src/core.js";
import { CONTENT_SIG as vrSig } from "../../public/vr/game-core/src/domain/engine.js";

test("catálogo, regras e decks são comuns às três interfaces", () => {
  const cards = [...CARDS, ...PRAGAS, ...TOKENS];
  assert.equal(cards.length, 81);
  assert.deepEqual(CARD_KEYS, Object.keys(byKey).sort());
  assert.equal(CARD_CATALOG.length, CARDS.length);
  assert.ok(cards.every(c => c.nomeCurto));
  assert.equal(CONTENT_SIG, vrSig);
  assert.deepEqual(PRESETS, DEFAULT_PRESETS);
  assert.equal(collectionSignature([...cards].reverse()), CONTENT_SIG);
  const altered = structuredClone(cards);
  altered.find(c => c.key === "hathor").efeitos[0].value++;
  assert.notEqual(collectionSignature(altered), CONTENT_SIG);
  assert.notEqual(collectionSignature(cards, 99), CONTENT_SIG);
});
test("listas válidas com a assinatura antiga continuam jogáveis", () => {
  const entry = { cards: DEFAULT_PRESETS.Animais, sig: "anterior", updatedAt: 1 };
  assert.ok(deckJogavel(entry));
  assert.deepEqual(effectivePresets(DEFAULT_PRESETS, { Controle: entry }).Controle, entry.cards);
});
test("registro autoritativo reproduz seis rodadas sem expor ações privadas", () => {
  const decks = [PRESETS.Animais, PRESETS.Exército];
  const state = freshMatch(decks, { seed: 217 });
  const match = { state, record: createRecord(decks, state) };
  assert.ok(applyRecorded(match, { t: "place", side: 0, hid: -1, lane: 0 }).error);
  assert.equal(match.record.actions.length, 0);
  function apply(action) {
    const result = applyRecorded(match, action);
    assert.ifError(result.error || undefined);
    match.state = result.state;
  }
  for (let i = 0; i < 6; i++) {
    for (const side of [0, 1]) {
      for (const { hid } of match.state.hand[side]) {
        const result = applyRecorded(match, { t: "place", side, hid, lane: i % 3, ignored: true });
        if (!result.error) { match.state = result.state; break; }
      }
    }
    apply({ t: "startReveal" });
    while (match.state.phase === "revealing") {
      apply({ t: match.state.awaitingAim ? "skipAim" : "step" });
    }
    apply({ t: "nextRound" });
  }
  assert.ok(match.state.finished);
  assert.ok(match.record.actions.some(e => e.action.t === "place"));
  assert.ok(!JSON.stringify(match.record).includes("ignored"));
  assert.deepEqual(replayRecord(JSON.parse(JSON.stringify(match.record))), match.state);
  assert.throws(() => replayRecord({ ...match.record, sig: "old" }));
  for (const side of [0, 1]) {
    const view = filterStateForSeat(match.state, side);
    assert.ok(!("record" in view) && !("random" in view));
  }
});
