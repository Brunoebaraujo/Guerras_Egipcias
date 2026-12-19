import { readdir, readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { CARDS, TOKENS, PRAGAS, CONTENT_SIG, CARD_KEYS } from "../../src/domain/engine.js";
import { validarColecao } from "../../src/domain/cards/schema.js";
import { DEFAULT_PRESETS } from "../../src/domain/presets.js";
import { DECK_SIZE } from "../../src/domain/rules.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const vr = resolve(root, "public/vr");
const errors = validarColecao();
if (errors.length) throw Error(JSON.stringify(errors));
const selectable = new Set(CARDS.map(c => c.key));
for (const [name, deck] of Object.entries(DEFAULT_PRESETS)) {
  if (deck.length !== DECK_SIZE || new Set(deck).size !== DECK_SIZE || deck.some(k => !selectable.has(k))) {
    throw Error("Deck inválido: " + name);
  }
}
const files = {};
async function copy(dir) {
  for (const entry of await readdir(resolve(root, dir), { withFileTypes: true })) {
    const path = dir + "/" + entry.name;
    if (entry.isDirectory()) await copy(path);
    else if (entry.name.endsWith(".js") && !entry.name.endsWith(".test.js")) {
      const data = await readFile(resolve(root, path));
      const output = resolve(vr, "game-core", path);
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, data);
      files[path] = createHash("sha256").update(data).digest("hex");
    }
  }
}
await copy("src/domain");
await copy("src/match");
await copy("src/fx");
await mkdir(resolve(vr, "card-art"), { recursive: true });
for (const card of [...CARDS, ...PRAGAS, ...TOKENS]) {
  const name = (card.arte || card.key) + ".webp";
  for (const size of ["", "256", "512"]) {
    const path = resolve(root, "public/cartas", size, name);
    const bytes = await readFile(path);
    if (bytes.length < 32 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") throw Error("WebP inválido: " + path);
  }
  await copyFile(resolve(root, "public/cartas/256", name), resolve(vr, "card-art", name));
}
const manifest = { sig: CONTENT_SIG, cards: CARD_KEYS.length, files };
await writeFile(resolve(vr, "game-core/provenance.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log("VR sincronizado", CONTENT_SIG, CARD_KEYS.length, "cartas");
