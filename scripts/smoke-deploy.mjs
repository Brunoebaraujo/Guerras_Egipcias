import {readFileSync} from "node:fs";
const release=JSON.parse(readFileSync(new URL("../package.json", import.meta.url),"utf8")).version;
import { CONTENT_SIG, CARD_KEYS } from "../src/domain/engine.js";
import { PROTOCOL_VERSION } from "../src/net/protocol.js";
const appUrl = process.env.SMOKE_APP_URL;
const healthUrl = process.env.SMOKE_HEALTH_URL;

if (!appUrl) throw new Error("SMOKE_APP_URL não configurada");

async function fetchOk(url, label, valid = async () => true, attempts = Number(process.env.SMOKE_ATTEMPTS) || 12) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (!(await valid(response.clone()))) throw Error("versão ainda em propagação");
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
  }
  throw new Error(`${label}: ${lastError?.message || "indisponível"}`);
}

const app = await fetchOk(appUrl, "aplicação");
const html = await app.text();
if (!html.includes("Guerras Egípcias")) throw new Error("aplicação: conteúdo esperado ausente");

const vr = await fetchOk(new URL("vr/", appUrl), "VR", async r=>(await r.text()).includes("VR / "+release));
if (!(await vr.text()).includes("enter-vr-lobby")) throw Error("Câmara VR ausente");
const compatible=async r=>{const m=await r.json();return m.sig===CONTENT_SIG && m.cards===CARD_KEYS.length;};
const manifest = await (await fetchOk(new URL("vr/game-core/provenance.json", appUrl), "motor VR",compatible)).json();
if (manifest.sig !== CONTENT_SIG || manifest.cards !== CARD_KEYS.length) throw Error("Motor VR divergente");

if (healthUrl) {
  const health = await fetchOk(healthUrl, "servidor",compatible);
  const body = await health.json();
  if (!body.ok || !body.version || body.protocolVersion !== PROTOCOL_VERSION || body.sig !== CONTENT_SIG || body.cards !== CARD_KEYS.length) {
    throw new Error("servidor: health sem versão/protocolo");
  }
}

console.log(JSON.stringify({ ok: true, appUrl, healthUrl: healthUrl || null }));
