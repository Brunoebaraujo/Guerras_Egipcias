import { describe, it, expect, beforeEach } from "vitest";
import {
  byKey, power, laneScore, laneWins, ctxOf, onEnterBlocked,
  destroyList, resolveSobek, resolveDestroyOwnLane, resolveArmadura, resolveDestroyAllOfTypeInLane, resolveSekhmet,
  resolveEnxame, buildRevealQueue, applyPendingBuff, resolveHeka, resolveBennuRebirth,
  aplicarBencao, espalharBencao, descarregarPendentes, resolveSet, resolveAnubis,
  resetUid, nextUid,
} from "./engine.js";

/* Fábricas de teste ---------------------------------------------------------- */
const mk = (key, { owner = 0, lane = 0, revealed = true, mods = [], baked = 0, ...rest } = {}) => ({
  uid: nextUid(), key, owner, lane, revealed, dying: false,
  printed: byKey[key].poder, baked, mods, entryPlays: 0, enteredRound: 1, moved: false, ...rest,
});
const mkState = (board = []) => ({
  board, deaths: [0, 0], plays: [0, 0], hand: [[], []], round: 1,
  pendingEnergy: [0, 0], pendingReturn: [], effectSeq: 1, log: [], destroyedPower: [0, 0],
});

beforeEach(resetUid);

/* ------------------------------ Motor de poder ------------------------------ */
describe("power()", () => {
  it("carta base vale o poder impresso", () => {
    const s = mkState([mk("colosso")]);
    expect(power(s.board[0], ctxOf(s))).toBe(15);
  });

  it("Amon dá +1 às outras cartas do MESMO lado, em todas as vias, e não a si", () => {
    const amon = mk("amon");
    const aliado = mk("servo", { lane: 2 });          // outra via, mesmo dono
    const inimigo = mk("servo", { owner: 1 });        // lado oposto
    const s = mkState([amon, aliado, inimigo]);
    expect(power(aliado, ctxOf(s))).toBe(2);          // 1 + Amon
    expect(power(inimigo, ctxOf(s))).toBe(1);         // não recebe
    expect(power(amon, ctxOf(s))).toBe(5);            // não buffa a si mesmo
  });

  it("Montu custa quatro e mantém a aura de dois", () => {
    expect(byKey.montu.custo).toBe(4);
    expect(byKey.montu.efeitos[0].value).toBe(2);
  });

  it("Montu dá +2 apenas a Guerreiros do dono", () => {
    const s = mkState([mk("montu"), mk("carruagem"), mk("hathor")]);
    expect(power(s.board[1], ctxOf(s))).toBe(9);      // 7 + 2
    expect(power(s.board[2], ctxOf(s))).toBe(3);      // Divindade: sem buff
  });

  it("Maat prende TODA a via ao poder impresso (dos dois lados)", () => {
    const buffed = mk("servo", { mods: [{ src: "Hathor", val: 2 }] });
    const s = mkState([mk("maat", { owner: 1 }), buffed, mk("amon")]);
    expect(power(buffed, ctxOf(s))).toBe(1);          // impresso, ignora mods e Amon
  });

  it("Osíris escala +2 por morte de qualquer lado", () => {
    const s = mkState([mk("osiris")]);
    s.deaths = [2, 1];
    expect(power(s.board[0], ctxOf(s))).toBe(10);     // 4 + 2*(2+1)
  });

  it("Heh cresce +1 por carta jogada depois dela", () => {
    const heh = mk("heh", { entryPlays: 2 });
    const s = mkState([heh]);
    s.plays[0] = 5;
    expect(power(heh, ctxOf(s))).toBe(4);             // 1 + (5-2)
  });

  it("cartas com dying não contam no placar da via", () => {
    const s = mkState([mk("colosso"), mk("servo", { dying: 1 })]);
    expect(laneScore(ctxOf(s), 0, 0)).toBe(15);
  });
});

/* --------------------------------- Múmia ------------------------------------ */
describe("Múmia (Ao Morrer)", () => {
  it("volta à mão com o DOBRO do poder atual (marcadores incluídos)", () => {
    const mumia = mk("mumia", { mods: [{ src: "Hathor", val: 2 }] }); // 1+2 = 3
    const s = mkState([mumia]);
    destroyList(s, [mumia]);
    expect(s.hand[0]).toHaveLength(1);
    expect(s.hand[0][0].printed + s.hand[0][0].baked).toBe(6);        // 3 × 2
    expect(s.deaths[0]).toBe(1);
  });

  it("dobra também buffs contínuos (Amon) vigentes na morte", () => {
    const mumia = mk("mumia");
    const s = mkState([mumia, mk("amon")]);                            // 1+1 = 2
    destroyList(s, [mumia]);
    expect(s.hand[0][0].printed + s.hand[0][0].baked).toBe(4);
  });
});

/* --------------------------------- Bennu ------------------------------------ */
describe("Bennu (Ao Morrer)", () => {
  it("agenda +1 energia e retorno ao tabuleiro com +1 de poder", () => {
    const bennu = mk("bennu", { lane: 1 });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    expect(s.pendingEnergy[0]).toBe(1);
    expect(s.pendingReturn).toEqual([{ owner: 0, lane: 1, printed: 0, baked: 1, mods: [], venenos: [] }]);
  });

  it("renasce na MESMA rodada, com +1 de Poder, e limpa a fila", () => {
    const bennu = mk("bennu", { lane: 1 });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    s.board = s.board.filter((c) => !c.dying);
    const nascidos = resolveBennuRebirth(s, () => 0);
    expect(nascidos).toHaveLength(1);
    expect(s.pendingReturn).toEqual([]);
    const novo = s.board.find((c) => c.key === "bennu");
    expect(novo.revealed).toBe(true);
    expect(novo.enteredRound).toBe(s.round);
    expect(power(novo, ctxOf(s))).toBe(1);
  });

  it("a via e sorteada, nao herdada da via de origem", () => {
    const alvo = [];
    for (const r of [0, 0.5, 0.99]) {
      const bennu = mk("bennu", { lane: 1 });
      const s = mkState([bennu]);
      destroyList(s, [bennu]);
      s.board = s.board.filter((c) => !c.dying);
      resolveBennuRebirth(s, () => r);
      alvo.push(s.board.find((c) => c.key === "bennu").lane);
    }
    expect(alvo).toEqual([0, 1, 2]);
  });

  it("sorteia apenas entre vias com espaco", () => {
    const bennu = mk("bennu", { lane: 0 });
    const cheia = (lane) => [0, 1, 2, 3].map(() => mk("servo", { lane }));
    const s = mkState([bennu, ...cheia(0), ...cheia(1)]);
    destroyList(s, [bennu]);
    s.board = s.board.filter((c) => !c.dying);
    resolveBennuRebirth(s, () => 0);
    expect(s.board.find((c) => c.key === "bennu").lane).toBe(2);
  });

  it("nao renasce se todas as vias estiverem cheias", () => {
    const bennu = mk("bennu", { lane: 0 });
    const cheia = (lane) => [0, 1, 2, 3].map(() => mk("servo", { lane }));
    const s = mkState([bennu, ...cheia(0), ...cheia(1), ...cheia(2)]);
    destroyList(s, [bennu]);
    s.board = s.board.filter((c) => !c.dying);
    const nascidos = resolveBennuRebirth(s, () => 0);
    expect(nascidos).toEqual([]);
    expect(s.board.some((c) => c.key === "bennu")).toBe(false);
    expect(s.pendingReturn).toEqual([]);
  });
});

/* --------------------------------- Sobek ------------------------------------ */
describe("Sobek", () => {
  it("destrói as outras cartas da via e ganha +1 por vítima", () => {
    const sobek = mk("sobek");
    const s = mkState([sobek, mk("servo"), mk("arqueiro"), mk("servo", { lane: 1 })]);
    resolveSobek(s, sobek);
    expect(s.board.filter((c) => c.dying)).toHaveLength(2);            // só a via 0
    expect(power(sobek, ctxOf(s))).toBe(4);                            // 2 + 2
  });

  it("sozinho na via não ganha nada", () => {
    const sobek = mk("sobek");
    const s = mkState([sobek]);
    const fx = resolveSobek(s, sobek);
    expect(fx.kind).toBe("block");
    expect(power(sobek, ctxOf(s))).toBe(2);
  });
});

/* -------------------------------- Apófis ------------------------------------ */
describe("Apófis / Dilúvio", () => {
  it("Apófis absorve o poder total das vítimas", () => {
    const apofis = mk("apofis");
    const s = mkState([apofis, mk("carruagem"), mk("servo")]);         // 7 + 1
    resolveDestroyOwnLane(s, apofis, true);
    expect(power(apofis, ctxOf(s))).toBe(11);                          // 3 + 8
  });

  // O Dilúvio deixou de ser sacrifício da própria via: virou afogamento por
  // faixa de custo. A suíte dele vive agora em diluvio.test.js.
});

/* --------------------------- Assassino Medjay ------------------------------- */
describe("Assassino Medjay", () => {
  it("destrói Montu na mesma via", () => {
    const medjay = mk("assassino-medjay");
    const montu = mk("montu");
    const s = mkState([medjay, montu]);
    const fx = resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(fx.kind).toBe("debuff");
    expect(montu.dying).toBe(1);
    expect(s.deaths).toEqual([1, 0]);
  });

  it("destrói todas as Divindades na mesma via, dos dois lados", () => {
    const medjay = mk("assassino-medjay");
    const montu = mk("montu");
    const set = mk("set", { owner: 1 });
    const s = mkState([medjay, montu, set]);
    resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(montu.dying).toBe(1);
    expect(set.dying).toBe(1);
    expect(s.deaths).toEqual([1, 1]);
  });

  it("não destrói Guerreiro, Criatura, Magia, Relíquia ou Fenômeno", () => {
    const medjay = mk("assassino-medjay");
    const cards = [mk("servo"), mk("mumia"), mk("selo"), mk("armadura"), mk("diluvio")];
    const s = mkState([medjay, ...cards]);
    const fx = resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(fx.kind).toBe("block");
    expect(cards.every((c) => !c.dying)).toBe(true);
    expect(s.deaths).toEqual([0, 0]);
  });

  it("não destrói Divindades em outras vias", () => {
    const medjay = mk("assassino-medjay", { lane: 0 });
    const montu = mk("montu", { lane: 1 });
    const s = mkState([medjay, montu]);
    resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(montu.dying).toBe(false);
    expect(s.deaths).toEqual([0, 0]);
  });

  it("sem Divindade na via não destrói nada", () => {
    const medjay = mk("assassino-medjay");
    const servo = mk("servo");
    const s = mkState([medjay, servo]);
    const fx = resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(fx.text).toBe("sem alvo");
    expect(servo.dying).toBe(false);
    expect(s.deaths).toEqual([0, 0]);
  });

  it("usa destroyList, preservando contadores de morte", () => {
    const medjay = mk("assassino-medjay");
    const montu = mk("montu");
    const hathor = mk("hathor", { owner: 1 });
    const s = mkState([medjay, montu, hathor]);
    resolveDestroyAllOfTypeInLane(s, medjay, "Divindade");
    expect(s.deaths).toEqual([1, 1]);
    expect(s.board.filter((c) => c.dying)).toEqual([montu, hathor]);
  });
});

/* ------------------------------- Sekhmet ------------------------------------ */
describe("Sekhmet", () => {
  it("destrói custo 1 dos DOIS lados e dispara a Múmia", () => {
    const sek = mk("sekhmet");
    const s = mkState([sek, mk("mumia"), mk("arqueiro", { owner: 1, lane: 2 })]);
    resolveSekhmet(s, sek, 1);
    expect(s.board.filter((c) => c.dying)).toHaveLength(2);
    expect(s.hand[0]).toHaveLength(1);                                 // Múmia voltou (2)
    expect(s.hand[0][0].printed + s.hand[0][0].baked).toBe(2);
  });
});

/* ------------------------------- Armadura ----------------------------------- */
describe("Armadura de Ptah", () => {
  it("funde-se com o aliado da via e some", () => {
    const arm = mk("armadura");
    const alvo = mk("servo");
    const s = mkState([arm, alvo]);
    resolveArmadura(s, arm);
    expect(arm.dying).toBeTruthy();
    expect(power(alvo, ctxOf(s))).toBe(4);                             // 1 + 3
  });

  it("regressao: aura contínua (Amon) na via nao infla o valor da fusao", () => {
    // Amon dá +1 contínuo aos demais aliados. A Armadura, única outra aliada,
    // recebia esse +1 na leitura de power() e repassava o total inflado pra
    // frente na fusão — o valor precisa vir do Poder ESTÁTICO da própria
    // Armadura (impresso + Faixa + mods), sem contar a aura contínua que a
    // estava buffando na hora.
    const amon = mk("amon");                          // estático: 5
    const arm = mk("armadura", { lane: amon.lane });  // impresso 3, +1 de aura do Amon (não deve contar)
    const s = mkState([amon, arm]);
    resolveArmadura(s, arm);
    expect(arm.dying).toBeTruthy();
    // Amon recebe +3 (Poder estático da Armadura), não +4 (3 impresso + 1 de aura).
    expect(power(amon, ctxOf(s))).toBe(8);                             // 5 + 3
  });

  it("com 2+ aliados, absorve o Poder estático de um e funde no outro", () => {
    // 2 aliados na via: sorteio 1 escolhe quem é absorvido (índice 0 do
    // array `allies`), sorteio 2 escolhe o alvo entre os restantes (só
    // sobra 1, então índice 0 já é ele). rng fixo em 0 deixa determinístico.
    const servo = mk("servo");                    // 1 impresso — vai ser absorvido
    const escaravelho = mk("escaravelho");         // 3 impresso — vai receber a fusão
    const arm = mk("armadura");
    const s = mkState([servo, escaravelho, arm]);
    resolveArmadura(s, arm, () => 0);
    expect(arm.dying).toBeTruthy();
    // Absorvido não perde nada — é cópia, como Hu/Sia.
    expect(power(servo, ctxOf(s))).toBe(1);
    // Escaravelho recebe: 3 impresso + (3 da Armadura + 1 absorvido do Servo) = 7
    expect(power(escaravelho, ctxOf(s))).toBe(7);
  });

  it("o absorvido nunca contribui com aura contínua (só Poder estático dele)", () => {
    // Amon (aura) e Servo na mesma via da Armadura. Se o sorteio de "quem é
    // absorvido" cair no Servo, o valor tem que ser o estático dele (1),
    // NUNCA o inflado pela aura do Amon (2).
    const amon = mk("amon");
    const servo = mk("servo", { lane: amon.lane });   // 1 impresso, +1 de aura do Amon
    const arm = mk("armadura", { lane: amon.lane });
    const s = mkState([amon, servo, arm]);
    // allies = [amon, servo] (ordem de push no board). rng=0 → absorvido = amon (5).
    // semAbsorvido = [servo] → alvo = servo.
    resolveArmadura(s, arm, () => 0);
    // Servo: 1 impresso + 8 de bênção (3 Armadura + 5 Amon absorvido, estático)
    // + 1 de aura contínua do próprio Amon (que ainda está em jogo) = 10.
    expect(power(servo, ctxOf(s))).toBe(10);
    expect(power(amon, ctxOf(s))).toBe(5);            // Amon não perde nada
  });

  it("combo real: Sia buffa o Ka Errante, a Armadura absorve o Ka e funde no Conselheiro", () => {
    // Reproduz o combo relatado por Bruno: Sia -> Ka Errante (ecoando/recebendo
    // o Poder da Sia como bênção permanente) -> Armadura -> Conselheiro Real.
    // Simula o bônus da Sia direto em mods (o mecanismo de entrega já é
    // testado em sia.test.js) para isolar só o comportamento da Armadura.
    const ka = mk("ka-errante", { mods: [{ src: "Faixa acumulada", val: 3 }, { src: "Sia", val: 8 }] });
    // Ka: 3 impresso + 3 + 8 = 14 de Poder estático.
    expect(power(ka, ctxOf(mkState([ka])))).toBe(14);
    const conselheiro = mk("conselheiro");
    const arm = mk("armadura");
    const s = mkState([ka, conselheiro, arm]);
    // allies = [ka, conselheiro]. rng=0 → absorvido = ka (14). alvo = conselheiro.
    resolveArmadura(s, arm, () => 0);
    expect(power(ka, ctxOf(s))).toBe(14);              // Ka não perde o que já tinha
    // Conselheiro: 3 impresso + (3 da Armadura + 14 absorvidos do Ka) = 20.
    expect(power(conselheiro, ctxOf(s))).toBe(20);
  });
});

/* ---------------------------- Selo do Silêncio ------------------------------ */
describe("Selo do Silêncio", () => {
  it("bloqueia Ao Entrar inimigo na mesma via", () => {
    const selo = mk("selo", { owner: 1 });
    const chegando = mk("hathor", { revealed: false });
    expect(onEnterBlocked(chegando, [selo, chegando])).toBe(true);
  });
  it("não bloqueia aliados nem outras vias", () => {
    const selo = mk("selo", { owner: 1, lane: 2 });
    const chegando = mk("hathor", { revealed: false });
    expect(onEnterBlocked(chegando, [selo, chegando])).toBe(false);
    const seloAliado = mk("selo");
    expect(onEnterBlocked(chegando, [seloAliado, chegando])).toBe(false);
  });
});

/* ------------------------------- Vitória ------------------------------------ */
describe("laneWins()", () => {
  it("conta vias por maior soma; empate não pontua", () => {
    const s = mkState([
      mk("colosso"),                                  // via 0: A 14 × 0
      mk("colosso", { owner: 1, lane: 1 }),           // via 1: 0 × B 14
      mk("servo", { lane: 2 }), mk("servo", { owner: 1, lane: 2 }), // via 2: 1 × 1
    ]);
    expect(laneWins(s)).toEqual([1, 1]);
  });
});

/* --------------------------- Ordem de revelação ----------------------------- */
describe("buildRevealQueue()", () => {
  it("revela TODAS as cartas da prioridade antes das do oponente", () => {
    // board em ordem de colocação intercalando os dois lados
    const a1 = mk("servo", { owner: 0, lane: 2, revealed: false });
    const b1 = mk("servo", { owner: 1, lane: 0, revealed: false });
    const a2 = mk("servo", { owner: 0, lane: 0, revealed: false });
    const b2 = mk("servo", { owner: 1, lane: 2, revealed: false });
    const s = { ...mkState([a1, b1, a2, b2]), priority: 0 };
    expect(buildRevealQueue(s)).toEqual([a1.uid, a2.uid, b1.uid, b2.uid]);
  });

  it("a prioridade do lado 1 inverte quem revela primeiro", () => {
    const a1 = mk("servo", { owner: 0, lane: 0, revealed: false });
    const b1 = mk("servo", { owner: 1, lane: 0, revealed: false });
    const s = { ...mkState([a1, b1]), priority: 1 };
    expect(buildRevealQueue(s)).toEqual([b1.uid, a1.uid]);
  });

  it("dentro de um lado, segue a ORDEM DE COLOCAÇÃO atravessando as vias (sem agrupar por via)", () => {
    // Sequência de jogo: Via 3 → Via 1 → Via 3 (lanes 2, 0, 2)
    const c1 = mk("servo", { lane: 2, revealed: false });
    const c2 = mk("servo", { lane: 0, revealed: false });
    const c3 = mk("servo", { lane: 2, revealed: false });
    const s = { ...mkState([c1, c2, c3]), priority: 0 };
    // Ordem de colocação pura: c1, c2, c3.
    // (O comportamento antigo, agrupando por via, teria dado c2, c1, c3.)
    expect(buildRevealQueue(s)).toEqual([c1.uid, c2.uid, c3.uid]);
  });

  it("ignora cartas já reveladas (de rodadas anteriores) e enfileira só as novas", () => {
    const velha = mk("servo", { lane: 0, revealed: true });
    const nova1 = mk("servo", { lane: 2, revealed: false });
    const nova2 = mk("servo", { lane: 1, revealed: false });
    const s = { ...mkState([velha, nova1, nova2]), priority: 0 };
    expect(buildRevealQueue(s)).toEqual([nova1.uid, nova2.uid]);
  });
});

/* Enxame + aura contínua: comportamento conhecido -----------------------------
   Amon/Montu são auras CONTÍNUAS (recalculadas em power()), então as cópias do
   Enxame convergem ao mesmo Poder revele-se a aura antes ou depois do Enxame.
   A mudança de ordem de revelação só altera resultados em efeitos que GRAVAM um
   valor no momento da revelação (snapshot), não em auras contínuas. */
describe("Enxame sob aura contínua (Amon) independe da ordem de revelação", () => {
  it("as cópias chegam ao mesmo Poder com Amon revelado antes OU depois", () => {
    for (const amonAntes of [true, false]) {
      resetUid();
      const amon = mk("amon", { lane: 2, revealed: amonAntes });   // cross-lane
      const enxame = mk("enxame", { lane: 0, revealed: true });
      const s = mkState([amon, enxame]);
      resolveEnxame(s, s.board.find((c) => c.key === "enxame"));
      s.board.find((c) => c.key === "amon").revealed = true;        // aura em vigor
      const copias = s.board.filter((c) => c.key === "token-gafanhoto" && c.baseCopy);
      expect(copias).toHaveLength(2);
      for (const c of copias) expect(power(c, ctxOf(s))).toBe(3);   // 2 impresso + 1 Amon
    }
  });
});

/* --------------------------------- Heka ------------------------------------- */
// Heka (2/1): reserva +3 para a PRÓXIMA carta sua a revelar. Buff snapshot que
// atravessa vias — depende da ordem de colocação/revelação.
describe("Heka — buff da próxima carta revelada", () => {
  it("reserva +3 e a próxima carta do mesmo dono o consome (mod permanente)", () => {
    const heka = mk("heka", { revealed: false });
    const servo = mk("servo", { revealed: false });                 // poder 1
    const s = { ...mkState([heka, servo]), queue: [servo.uid], pendingBuff: [null, null] };
    const eff = resolveHeka(s, heka);
    expect(eff.kind).toBe("buff");
    expect(s.pendingBuff[0]).toBe(3);
    s.queue = [];
    expect(applyPendingBuff(s, servo)).toBe(3);
    expect(power(servo, ctxOf(s))).toBe(4);                          // 1 + 3
    expect(s.pendingBuff[0]).toBe(null);                             // consumido
  });

  it("não vaza para o oponente: só a próxima carta SUA consome a reserva", () => {
    const heka = mk("heka", { owner: 0, revealed: false });
    const inimigo = mk("servo", { owner: 1, revealed: false });
    const s = { ...mkState([heka, inimigo]), queue: [inimigo.uid], pendingBuff: [null, null] };
    resolveHeka(s, heka);
    expect(s.pendingBuff[0]).toBe(3);                                // reservado para o lado 0
    expect(applyPendingBuff(s, inimigo)).toBe(0);                    // inimigo (lado 1) não recebe
    expect(s.pendingBuff[0]).toBe(3);                               // reserva intacta
  });

  it("a reserva PERSISTE entre rodadas: Heka por último guarda o +3 para a próxima carta", () => {
    // Rodada 2: Heka é a última carta a revelar (fila vazia depois dela)
    const heka = mk("heka", { revealed: false });
    const s = { ...mkState([heka]), queue: [], pendingBuff: [null, null] };
    const eff = resolveHeka(s, heka);
    expect(eff.kind).toBe("buff");                                   // reserva mesmo sem alvo agora
    expect(s.pendingBuff[0]).toBe(3);                               // NÃO se perde entre rodadas
    // Rodada 3: uma nova carta é jogada e revelada — consome a reserva guardada
    const nova = mk("servo", { revealed: false });
    s.board.push(nova);
    expect(applyPendingBuff(s, nova)).toBe(3);
    expect(power(nova, ctxOf(s))).toBe(4);                          // 1 + 3
    expect(s.pendingBuff[0]).toBe(null);
  });

  it("dois Hekas em sequência encadeiam: o 1º buffa o 2º, o 2º buffa o seguinte", () => {
    const h1 = mk("heka", { revealed: false });
    const h2 = mk("heka", { revealed: false });                     // poder 1
    const w = mk("carruagem", { revealed: false });                 // poder 6
    const s = { ...mkState([h1, h2, w]), queue: [h2.uid, w.uid], pendingBuff: [null, null] };
    applyPendingBuff(s, h1); resolveHeka(s, h1);                     // h1 reserva +3
    s.queue = [w.uid];
    expect(applyPendingBuff(s, h2)).toBe(3);                         // h2 recebe +3
    expect(power(h2, ctxOf(s))).toBe(4);                            // 1 + 3
    resolveHeka(s, h2);                                              // h2 reserva +3
    s.queue = [];
    expect(applyPendingBuff(s, w)).toBe(3);
    expect(power(w, ctxOf(s))).toBe(10);                            // 7 + 3
  });

  it("Heka -> Enxame cross-via: o +3 propaga para as cópias", () => {
    const heka = mk("heka", { lane: 0, revealed: false });
    const enxame = mk("enxame", { lane: 1, revealed: false });      // poder 2
    const s = { ...mkState([heka, enxame]), queue: [enxame.uid], pendingBuff: [null, null] };
    resolveHeka(s, heka);                                            // reserva +3
    s.queue = [];
    applyPendingBuff(s, enxame);                                    // Enxame entra com +3
    enxame.revealed = true;
    resolveEnxame(s, enxame);
    const copias = s.board.filter((c) => c.key === "token-gafanhoto" && c.baseCopy);
    expect(copias).toHaveLength(2);
    expect(power(enxame, ctxOf(s))).toBe(5);                        // 2 + 3
    for (const c of copias) expect(power(c, ctxOf(s))).toBe(5);     // cópias herdam o +3
  });
});

/* ------------------------------- Renenutet ---------------------------------- */
describe("Renenutet (bênçãos)", () => {
  const soma = (c) => c.mods.reduce((t, m) => t + m.val, 0);

  it("uma bênção permanente espalha +1 para duas outras cartas suas", () => {
    const ren = mk("renenutet");
    const a = mk("servo", { lane: 0 }), b = mk("arqueiro", { lane: 1 }), c = mk("lanceiro", { lane: 2 });
    const s = mkState([ren, a, b, c]);
    aplicarBencao(s, ren, 3, "Hathor", { rng: () => 0 });
    // Renenutet distribui +2 a uma carta por via (3 vias)
    expect(soma(a)).toBe(2);
    expect(soma(b)).toBe(2);
    expect(soma(c)).toBe(2);
    expect(soma(ren)).toBe(3);
  });

  it("o +2 espalhado é inerte quando recebido (não dispara loop)", () => {
    const r1 = mk("renenutet");
    const s = mkState([r1]);
    espalharBencao(s, r1, () => 0);
    // r1 sozinha: abençoa a si mesma com { inert: true }
    expect(r1.mods.length).toBeGreaterThan(0);
    expect(r1.mods.some((m) => m.inert)).toBe(true);
  });

  it("debuff nao dispara bencao", () => {
    const ren = mk("renenutet");
    const a = mk("servo");
    const s = mkState([ren, a]);
    aplicarBencao(s, ren, -4, "Set", { rng: () => 0 });
    expect(soma(a)).toBe(0);
  });

  it("regressao: a Armadura consumida nao pode receber a bencao que ela mesma disparou", () => {
    const ren = mk("renenutet", { lane: 0 });
    const arm = mk("armadura", { lane: 0 });
    const srv = mk("servo", { lane: 1 });
    const esc = mk("escaravelho", { lane: 2 });
    const s = mkState([ren, arm, srv, esc]);
    resolveArmadura(s, arm);
    // Alvos validos = apenas Servo e Escaravelho: a Armadura ja esta morrendo.
    // Renenutet distribui +2 por via: srv recebe (via 1), esc recebe (via 2)
    expect(soma(srv)).toBe(2);
    expect(soma(esc)).toBe(2);
    expect(arm.mods).toHaveLength(0);
    expect(arm.dying).toBeTruthy();
  });

  it("sem pendentes, a entrada nao produz nada", () => {
    const ren = mk("renenutet");
    const a = mk("servo");
    const s = mkState([ren, a]);
    const { ondas } = descarregarPendentes(s, ren, () => 0);
    expect(ondas).toBe(0);
    expect(soma(a)).toBe(0);
  });
});

/* ---------------------------------- Set ------------------------------------ */
describe("Set (dispersão caótica)", () => {
  const inimigo = (k, lane) => ({ ...mk(k, { lane }), owner: 1 });

  it("lanca duas cartas inimigas da via para outras vias", () => {
    const set = mk("set", { lane: 1 });
    const a = inimigo("servo", 1), b = inimigo("arqueiro", 1), c = inimigo("lanceiro", 1);
    const s = mkState([set, a, b, c]);
    const { movidas } = resolveSet(s, set, () => 0);
    expect(movidas).toHaveLength(2);
    for (const m of movidas) expect(m.para).not.toBe(1);
    expect([a, b, c].filter((x) => x.lane === 1)).toHaveLength(1);
  });

  it("nao move cartas do proprio dono nem de outras vias", () => {
    const set = mk("set", { lane: 0 });
    const aliado = mk("servo", { lane: 0 });
    const longe = inimigo("arqueiro", 2);
    const s = mkState([set, aliado, longe]);
    const { movidas } = resolveSet(s, set, () => 0);
    expect(movidas).toHaveLength(0);
    expect(aliado.lane).toBe(0);
    expect(longe.lane).toBe(2);
  });

  it("a carta permanece se as outras vias do dono estiverem cheias", () => {
    const set = mk("set", { lane: 0 });
    const alvo = inimigo("servo", 0);
    const cheia = (lane) => [0, 1, 2, 3].map(() => ({ ...mk("arqueiro", { lane }), owner: 1 }));
    const s = mkState([set, alvo, ...cheia(1), ...cheia(2)]);
    const { movidas, presas } = resolveSet(s, set, () => 0);
    expect(movidas).toHaveLength(0);
    expect(presas).toHaveLength(1);
    expect(alvo.lane).toBe(0);
  });

  it("move apenas uma quando so ha uma carta inimiga na via", () => {
    const set = mk("set", { lane: 1 });
    const unico = inimigo("servo", 1);
    const s = mkState([set, unico]);
    const { movidas } = resolveSet(s, set, () => 0);
    expect(movidas).toHaveLength(1);
    expect(unico.lane).not.toBe(1);
  });

  it("nao consome o movimento proprio da vitima", () => {
    const set = mk("set", { lane: 1 });
    const alvo = inimigo("escaravelho", 1);
    const s = mkState([set, alvo]);
    resolveSet(s, set, () => 0);
    expect(alvo.moved).toBeFalsy();
  });

  it("preserva os bonus ja recebidos pela carta deslocada", () => {
    const set = mk("set", { lane: 1 });
    const alvo = inimigo("servo", 1);
    alvo.mods = [{ src: "Hathor", val: 3, inert: false }];
    const s = mkState([set, alvo]);
    resolveSet(s, set, () => 0);
    expect(alvo.mods).toHaveLength(1);
    expect(alvo.mods[0].val).toBe(3);
  });
});

/* --------------------------------- Osíris ---------------------------------- */
describe("Osíris (cresce com as mortes)", () => {
  it("+2 por morte de qualquer lado", () => {
    const osiris = mk("osiris");
    const s = mkState([osiris]);
    s.deaths = [2, 3]; // 5 mortes na partida
    expect(power(osiris, ctxOf(s))).toBe(4 + 2 * 5);
  });

  it("sem mortes, vale so o impresso", () => {
    const osiris = mk("osiris");
    const s = mkState([osiris]);
    s.deaths = [0, 0];
    expect(power(osiris, ctxOf(s))).toBe(4);
  });
});

/* --------------------------------- Anúbis ---------------------------------- */
describe("Anúbis (julgamento: nivela ao menor base)", () => {
  const P = (c, s) => power(c, ctxOf(s));

  it("nivela o base de todas ao menor da via", () => {
    const anubis = mk("anubis", { lane: 1 });
    const forte = mk("general", { lane: 1 });   // base 10
    const fraco = mk("servo", { lane: 1 });      // base 1
    const s = mkState([anubis, forte, fraco]);
    resolveAnubis(s, anubis);
    expect(P(forte, s)).toBe(1);
    expect(P(fraco, s)).toBe(1);
  });

  it("apaga buffs permanentes, mas auras recalculam sobre o novo base", () => {
    const anubis = mk("anubis", { lane: 0 });
    const g = mk("lanceiro", { lane: 0 });       // base 4, Guerreiro
    g.mods = [{ src: "Hathor", val: 3, inert: false }];
    const montu = mk("montu", { lane: 0 });      // aura +2 a Guerreiros
    const outro = mk("servo", { lane: 0 });      // base 1 -> nivel = 1
    const s = mkState([anubis, g, montu, outro]);
    resolveAnubis(s, anubis);
    // lanceiro: base nivelado a 1, Hathor apagada, +2 Montu (aura) = 3
    expect(P(g, s)).toBe(3);
    expect(g.mods).toHaveLength(0);
  });

  it("o julgamento persiste após a morte do Anúbis", () => {
    const anubis = mk("anubis", { lane: 2 });
    const alvo = mk("colosso", { lane: 2 });     // base 14
    const fraco = mk("servo", { lane: 2 });
    const s = mkState([anubis, alvo, fraco]);
    resolveAnubis(s, anubis);
    anubis.dying = 1;
    s.board = s.board.filter((c) => !c.dying);
    expect(P(alvo, ctxOf(s))).toBe(1);           // segue nivelado sem Anúbis
  });

  it("Anúbis não se pesa a si mesmo", () => {
    const anubis = mk("anubis", { lane: 0 });    // base 4
    const fraco = mk("servo", { lane: 0 });      // base 1
    const s = mkState([anubis, fraco]);
    resolveAnubis(s, anubis);
    expect(anubis.judged).toBeUndefined();
    expect(P(anubis, s)).toBe(4);
  });

  it("preserva a Faixa acumulada (crescimento próprio, não buff recebido)", () => {
    const anubis = mk("anubis", { lane: 1 });
    const sobek = mk("sobek", { lane: 1, baked: 3 }); // base 2 + faixa 3
    const fraco = mk("servo", { lane: 1 });            // base 1 -> nivel 1
    const s = mkState([anubis, sobek, fraco]);
    resolveAnubis(s, anubis);
    expect(sobek.judged).toBe(1);
    expect(P(sobek, s)).toBe(1 + 3);              // base 1 + faixa preservada
  });

  it("não afeta cartas que entram na via depois", () => {
    const anubis = mk("anubis", { lane: 0 });
    const fraco = mk("servo", { lane: 0 });
    const s = mkState([anubis, fraco]);
    resolveAnubis(s, anubis);
    const tardia = mk("general", { lane: 0 });   // entra depois
    s.board.push(tardia);
    expect(P(tardia, ctxOf(s))).toBe(11);        // intacta
  });
});

/* ---------------------- Resultado e desempate por saldo ---------------------- */
import { matchResult } from "./engine.js";
describe("matchResult() — vencedor e desempate por saldo de pontos", () => {
  it("vence quem controla mais vias (sem desempate)", () => {
    // A vence via 0 e via 1; B vence via 2 -> A 2 x 1
    const s = mkState([
      mk("colosso", { owner: 0, lane: 0 }), // A 14
      mk("colosso", { owner: 0, lane: 1 }), // A 14
      mk("colosso", { owner: 1, lane: 2 }), // B 14
    ]);
    const r = matchResult(s);
    expect(r.side).toBe(0);
    expect(r.tiebreak).toBe(false);
  });

  it("empate de vias (1x1) é decidido pela MAIOR diferença de pontos", () => {
    // via 0: B vence por 30 | via 1: empate 15x15 | via 2: A vence por 15
    // vias 1x1 -> saldo A=30, B=45 -> B vence por 15
    const s = mkState([
      mk("colosso", { owner: 1, lane: 0 }), mk("colosso", { owner: 1, lane: 0 }), // B 30
      mk("colosso", { owner: 0, lane: 1 }), mk("colosso", { owner: 1, lane: 1 }), // empate
      mk("colosso", { owner: 0, lane: 2 }), // A 15
    ]);
    const r = matchResult(s);
    expect(r.side).toBe(1);
    expect(r.tiebreak).toBe(true);
    expect(r.margin).toBe(15);
  });

  it("empate real: mesmas vias e mesmo saldo", () => {
    // via 0: B por 14 | via 2: A por 14 | via 1 vazia -> saldo 0
    const s = mkState([
      mk("colosso", { owner: 1, lane: 0 }), // B 14
      mk("colosso", { owner: 0, lane: 2 }), // A 14
    ]);
    const r = matchResult(s);
    expect(r.side).toBe(-1);
    expect(r.tiebreak).toBe(false);
  });
});

/* ------------------------------ Am-heh (absorve Poder dos destruídos) -------- */
describe("Am-heh, o Devorador de Milhões", () => {
  it("absorve o Poder real de cada carta destruída (0 base + soma)", () => {
    const amheh = mk("amheh", { owner: 0, lane: 0 });
    const alvo5 = mk("guardareal", { owner: 1, lane: 1 }); // P9 impresso
    const s = mkState([amheh, alvo5]);
    expect(power(amheh, ctxOf(s))).toBe(0); // nada destruído ainda
    destroyList(s, [alvo5]);
    // guardareal é P9 → Am-heh deve valer 0 + 9
    expect(power(amheh, ctxOf(s))).toBe(9);
  });

  it("soma acumula de vários lados e é mais forte que o Osíris", () => {
    const amheh = mk("amheh", { owner: 0, lane: 0 });
    const osiris = mk("osiris", { owner: 0, lane: 2 });
    const a = mk("colosso", { owner: 1, lane: 1 }); // P15
    const b = mk("servo", { owner: 0, lane: 1 });    // P1
    const s = mkState([amheh, osiris, a, b]);
    destroyList(s, [a, b]);
    // Am-heh: 15 + 1 = 16 ; Osíris: 4 + 2*2 mortes = 8
    expect(power(amheh, ctxOf(s))).toBe(16);
    expect(power(osiris, ctxOf(s))).toBe(8);
    expect(power(amheh, ctxOf(s))).toBeGreaterThan(power(osiris, ctxOf(s)));
  });

  it("também recebe valores negativos (carta com Poder efetivo negativo)", () => {
    const amheh = mk("amheh", { owner: 0, lane: 0 });
    // servo P1 com uma maldição de -4 → Poder efetivo -3
    const maldito = mk("servo", { owner: 1, lane: 1, mods: [{ src: "Maldição", val: -4 }] });
    const s = mkState([amheh, maldito]);
    expect(power(maldito, ctxOf(s))).toBe(-3);
    destroyList(s, [maldito]);
    expect(power(amheh, ctxOf(s))).toBe(-3); // absorve o negativo
  });
});

/* Bennu retém os bônus permanentes ao renascer ---------------------------------
   Achado em partida: o Bennu morria com +3 de Heka e +3 de Armadura de Ptah e
   voltava valendo 1. A fila de retorno carregava `printed` e `baked`, mas
   descartava `mods`. Renascer não é voltar ao impresso: a ave leva o que estava
   escrito nela. */
describe("Bennu retém os bônus ao renascer", () => {
  const cheia = (lane, owner = 0) => Array.from({ length: 4 }, () => mk("servo", { lane, owner }));

  it("mantém os buffs de outras cartas e ainda soma o +1", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Heka", val: 3 }, { src: "Armadura de Ptah", val: 3 }] });
    const s = mkState([bennu]);
    expect(power(bennu, ctxOf(s))).toBe(6);
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const novo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(power(novo, ctxOf(s))).toBe(7);            // 0 impresso + 3 + 3 + 1 de faixa
  });

  it("os mods do renascido são cópias, e não o mesmo array do morto", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Hathor", val: 2 }] });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const novo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(novo.mods).not.toBe(bennu.mods);
    expect(novo.mods[0]).not.toBe(bennu.mods[0]);
    novo.mods[0].val = 99;
    expect(bennu.mods[0].val).toBe(2);
  });

  it("maldições também são retidas: renascer não limpa a carta", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Sekhmet", val: -2 }] });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const novo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(power(novo, ctxOf(s))).toBe(-1);           // 0 - 2 + 1 de faixa
  });

  it("bônus inertes seguem inertes depois do renascimento", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Renenutet", val: 2, inert: true }] });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const novo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(novo.mods[0].inert).toBe(true);
    expect(power(novo, ctxOf(s))).toBe(3);
  });

  it("morrer duas vezes acumula a faixa e preserva os buffs nas duas", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Heka", val: 3 }] });
    const s = mkState([bennu]);
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const segundo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(power(segundo, ctxOf(s))).toBe(4);
    destroyList(s, [segundo]);
    resolveBennuRebirth(s, () => 0);
    const terceiro = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(power(terceiro, ctxOf(s))).toBe(5);        // 3 de Heka + 2 de faixa
  });

  it("o Anúbis limpa antes: o que ele apagou não volta pelo renascimento", () => {
    const bennu = mk("bennu", { lane: 1, mods: [{ src: "Heka", val: 3 }] });
    const s = mkState([bennu]);
    bennu.mods = [];                                   // efeito do julgamento
    bennu.judged = 0;
    destroyList(s, [bennu]);
    resolveBennuRebirth(s, () => 0);
    const novo = s.board.find((c) => c.key === "bennu" && !c.dying);
    expect(power(novo, ctxOf(s))).toBe(1);
    expect(novo.judged).toBeUndefined();               // a ave renasce livre do julgamento
  });

  it("sem via livre não renasce, e os buffs não vazam para lugar nenhum", () => {
    const bennu = mk("bennu", { lane: 0, mods: [{ src: "Heka", val: 3 }] });
    const s = mkState([bennu, ...cheia(0), ...cheia(1), ...cheia(2)]);
    destroyList(s, [bennu]);
    expect(resolveBennuRebirth(s, () => 0)).toHaveLength(0);
    expect(s.pendingReturn).toHaveLength(0);
  });
});

/* Múmia — a espiral de Faixa depois do ajuste para 1/1 -------------------------
   O valor que volta é sempre `Poder na morte × 2`, e o impresso sai da definição
   (não de um literal). Estes testes prendem a progressão, que é o que o ajuste
   de balanceamento estava mirando. */
describe("Múmia — progressão da Faixa", () => {
  it("é 1 de custo e 1 de Poder", () => {
    expect(byKey["mumia"].custo).toBe(1);
    expect(byKey["mumia"].poder).toBe(1);
  });

  it("sem buff nenhum: 1 vira 2 na mão", () => {
    const mumia = mk("mumia");
    const s = mkState([mumia]);
    destroyList(s, [mumia]);
    const h = s.hand[0][0];
    expect([h.printed, h.baked]).toEqual([1, 1]);       // impresso 1 + Faixa 1
  });

  it("morrer três vezes seguidas: 1 → 2 → 4 → 8", () => {
    let baked = 0;
    for (const esperado of [2, 4, 8]) {
      const mumia = mk("mumia", { baked });
      const s = mkState([mumia]);
      destroyList(s, [mumia]);
      const h = s.hand[0][0];
      expect(h.printed + h.baked).toBe(esperado);
      baked = h.baked;
    }
  });

  it("o impresso na mão acompanha a definição, sem literal solto no código", () => {
    const mumia = mk("mumia", { baked: 7 });
    const s = mkState([mumia]);
    destroyList(s, [mumia]);
    expect(s.hand[0][0].printed).toBe(byKey["mumia"].poder);
    expect(s.hand[0][0].baked).toBe(16 - byKey["mumia"].poder);   // (1+7) × 2
  });
});
