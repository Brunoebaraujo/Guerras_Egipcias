import { CONTENT_SIG } from "../domain/engine.js";
import { applyAction, freshMatch } from "./index.js";

// Privado da sala. Nunca incluir o registro na visão enviada aos jogadores.
export function createRecord(decks, state) {
  return { format: 1, sig: CONTENT_SIG, seed: state.random.seed, decks: decks.map(d => [...d]), actions: [], truncated: false };
}

export function applyRecorded(match, action) {
  const result = applyAction(match.state, action);
  if (result.error) return result;
  const record = match.record;
  if (record.actions.length >= 2048) record.truncated = true;
  else {
    const fields = ["t", "side", "hid", "uid", "lane", "targetUid"];
    const data = Object.fromEntries(fields.filter(k => action[k] !== undefined).map(k => [k, action[k]]));
    record.actions.push({ round: match.state.round, action: data });
  }
  return result;
}

export function replayRecord(record) {
  if (record.format !== 1 || record.sig !== CONTENT_SIG || record.truncated) throw Error("Registro incompatível ou incompleto");
  let state = freshMatch(record.decks, { seed: record.seed });
  for (const entry of record.actions) {
    if (entry.round !== state.round) throw Error("Rodada divergente");
    const result = applyAction(state, entry.action);
    if (result.error) throw Error(result.error);
    state = result.state;
  }
  return state;
}
