import {test} from "node:test";
import assert from "node:assert/strict";
import {freshMatch,applyAction} from "../../src/match/index.js";
import {DEFAULT_PRESETS as decks} from "../../src/domain/presets.js";
import {observation,plan,executePlan} from "../../src/match/bots/strategy.js";
import {duel,tournament} from "../../src/match/bots/lab.js";
import {replayRecord} from "../../src/match/record.js";
import {byKey,matchResult} from "../../src/domain/engine.js";
import {prepare} from "../../src/match/bots/task.js";
import {MatchCore} from "../../public/vr/src/core.js";
const lists=[decks.Pragas,decks.Bênção];
const fresh=()=>freshMatch(lists,{seed:92});
test("a IA não recebe a mão, compras, histórico privado, ações ocultas ou sorteios reais",()=>{
  const s=fresh(), view=observation(s,1);
  s.random.seed=123;s.deck[0].reverse();s.hand[0]=[];s.deck[1].reverse();s.trace.push("secreto");
  s.board.push({owner:0,revealed:false,key:"ibis",lane:2,uid:700});
  assert.deepEqual(observation(s,1),view);
  assert.equal(view.random,null);
  assert.deepEqual(view.hand[0],[]);
  assert.deepEqual(view.deck[0],[]);
  assert.equal(view.board.length,0);
  assert.deepEqual(plan(view,1,8,44),plan(observation(s,1),1,8,44));
});
test("ativação de Hu usa o identificador real depois que o adversário joga",()=>{
  let s=fresh();s.round=5;s.energy=[5,5];
  s.hand[1]=["hu","arqueiro"].map((key,i)=>({key,hid:i+10,printed:byKey[key].poder,baked:0}));
  const actions=plan(observation(s,1),1,5,1).actions;
  assert.ok(actions.some(a=>a.t==="toggleActivate"));
  s=applyAction(s,{t:"place",side:0,lane:1,hid:s.hand[0].find(c=>byKey[c.key].custo<=5).hid}).state;
  assert.ok(executePlan(s,actions).board.find(c=>c.key==="hu").aguardandoProxima);
});
test("Escaravelho abandona excesso de Poder para ganhar a segunda via",()=>{
  const s=fresh();s.round=6;s.hand=[[],[]];
  s.board=["escaravelho","general","arqueiro","servo","colosso"].map((key,i)=>({
    key,uid:10+i,owner:i<2?1:0,lane:[0,0,0,1,2][i],printed:byKey[key].poder,baked:0,
    mods:[],revealed:true,enteredRound:1,moved:false
  }));
  const actions=plan(observation(s,1),1,6,20).actions;
  assert.ok(actions.some(a=>a.t==="move"&&a.lane===1));
  assert.equal(matchResult(executePlan(s,actions)).side,1);
});
test("Apep não é proposto após a terceira rodada",()=>{
  const s=fresh();s.round=4;s.hand[1]=[{hid:6,key:"apep",printed:6,baked:0}];
  for(let l=1;l<=8;l++)assert.deepEqual(plan(observation(s,1),1,l,7).actions,[]);
});
test("a reprodução da arena preserva resultados e usa as mesmas sementes",()=>{
  const report=tournament({count:2,level:5,rival:4,pair:["Bênção","Pragas"],sample:1});
  assert.equal(report.samples[0].seed,report.samples[1].seed);
  assert.deepEqual(report.samples[0].decks[0],report.samples[1].decks[1]);
  assert.ok(report.samples.every(record=>replayRecord(record).finished));
  const match=duel(lists,[7,6],"check",true);
  assert.equal(matchResult(replayRecord(match.trace)).side,match.winner);
});
test("worker com falha preserva a jogabilidade e não expõe o estado",()=>{
  const task=prepare(fresh(),{level:8},7,()=>{throw Error("offline");});
  assert.equal(task.result.fallback,true);
  const w={terminate(){},postMessage(data){assert.equal(data.view.random,null);assert.deepEqual(data.view.hand[0],[]);}};
  const active=prepare(fresh(),{level:7},8,()=>w);
  assert.equal(active.result,null);
  w.onmessage({data:{actions:[]}});
  assert.deepEqual(active.result.actions,[]);
});
test("modo VR aceita dificuldade numérica e confirma nova partida",()=>{
  const c=new MatchCore({seed:10,level:5,botSeed:1});
  assert.equal(c.snapshot().level,5);
  assert.equal(c.command("end-turn").ok,true);
  assert.equal(c.command("new-match",{level:3}).ok,true);
  assert.equal(c.snapshot().level,3);
});
