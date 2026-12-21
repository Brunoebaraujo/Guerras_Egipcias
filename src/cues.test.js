import {test,expect} from "vitest";
import {schedule,waitingHekas} from "./match/cues.js";
import {byKey} from "./domain/engine.js";
import {freshMatch,applyAction} from './match/index.js';
import {frame,cues} from './match/cues.js';
const snap=g=>frame(g,c=>({x:c.uid,y:c.lane,w:10}),()=>({x:0,y:0,w:10}));
function setup(keys){
 const g=freshMatch([[],[]],{seed:1});
 g.board=keys.map((key,i)=>({key,printed:byKey[key].poder,baked:0,owner:0,uid:i+1,mods:[],lane:1,revealed:i!==keys.length-1,enteredRound:1}));
 g.nextUid=keys.length+1;g.phase='revealing';g.queue=[keys.length];
 return g;
}
function step(g){
 const r=applyAction(g,{t:'step'});
 if(r.error)throw Error(r.error);
 return r.state;
}

test("Sobek, Múmia e Bennu seguem os dois passos do motor",()=>{
  const g=setup(["mumia","bennu","sobek"]),s=step(g);
  const list=cues(snap(g),snap(s));
  expect(list.map(e=>e.kind)).toEqual(["sobek","mumia","bennu"]);
  expect(list.map(e=>e.targets.length)).toEqual([2,1,0]);
  expect(cues(snap(s),snap(s))).toEqual([]);
  const reborn=cues(snap(s),snap(step(s)));
  expect(reborn[0].kind).toBe("bennu");
  expect(reborn[0].targets).toHaveLength(1);
  expect(schedule(list,"cinema",760).length).toBeLessThanOrEqual(760);
  expect(schedule(list,"quick").length).toBeLessThan(schedule(list).length);
});
test("Heka só transfere a reserva ao revelar a próxima carta",()=>{
  const g=setup(["heka","hathor"]);
  g.board[0].revealed=false;g.queue.unshift(1);
  const a=step(g),b=step(a);
  expect(cues(snap(g),snap(a))[0].targets).toHaveLength(0);
  const list=cues(snap(a),snap(b));
  expect(list.map(e=>e.kind)).toEqual(["heka","hathor"]);
  expect(list[0].targets[0].x).toBe(2);
  expect(list[1].targets[0].x).toBe(1);
});
test("Set mostra só quem mudou de via",()=>{
  const g=setup(["servo","bennu","set"]);
  g.board[0].owner=1;
  const list=cues(snap(g),snap(step(g)));
  expect(list).toHaveLength(1);
  expect(list[0].uid).toBe(1);
  expect(list[0].targets[0].y).not.toBe(1);
});
test("Isfet soma os sacrifícios reais e ignora o adversário",()=>{
  const g=setup(["servo","servo","servo","isfet"]);
  g.board[0].lane=0;g.board[1].lane=2;g.board[2].owner=1;
  const [e]=cues(snap(g),snap(step(g)));
  expect(e.targets).toHaveLength(2);
  expect(e.value).toBe(2);
});
test("Maat alcança os dois lados e Sekhmet sinaliza a proteção",()=>{
  const g=setup(["servo","maat"]);g.board[0].owner=1;
  expect(cues(snap(g),snap(step(g)))[0].targets).toHaveLength(2);
  const a=setup(["mumia","escudo-anubis","sekhmet"]);
  const [e]=cues(snap(a),snap(step(a)));
  expect(e.targets).toHaveLength(0);
  expect(e.guards).toHaveLength(1);
});
test("Múmia sem espaço não voa para a mão",()=>{
  const g=setup(["mumia","sobek"]);
  g.hand[0]=Array.from({length:12},(_,hid)=>({key:"servo",hid}));
  expect(cues(snap(g),snap(step(g)))[1].targets).toHaveLength(0);
});

test("Heka guarda a orbe até a transferência, inclusive na visão online",()=>{
  const g=setup(["heka","arqueiro"]);g.board[0].revealed=false;g.queue.unshift(1);
  const a=step(g),b=step(a);
  for(const online of [false,true]){
    const view=s=>snap(online?{...s,pendingBuff:undefined}:s);
    const first=view(a),idle=view({...a,round:2,lastReveal:null}),next=view({...b,round:2});
    expect(waitingHekas(view(g),first)).toHaveLength(1);
    expect(waitingHekas(first,idle)).toHaveLength(1);
    expect(waitingHekas(idle,next)).toHaveLength(0);
    const [flight]=cues(idle,next);
    expect(flight.from.x).toBe(1);expect(flight.targets[0].x).toBe(2);
    expect(schedule([flight],"cinema",760).length).toBe(760);
    expect(cues(next,next)).toEqual([]);
  }
});

test("Hathor percorre apenas aliados da via e termina no alvo sorteado",()=>{
  const g=setup(["servo","mumia","arqueiro","servo","servo","hathor"]);
  g.board[3].owner=1;g.board[4].lane=0;
  const next=step(g),list=cues(snap(g),snap(next));
  const [event]=list;
  expect(event.kind).toBe("hathor");
  expect(event.targets[0].x).toBe(next.effect.uid);
  expect([...event.via,...event.targets].map(p=>p.x).sort()).toEqual([1,2,3]);
  expect(schedule(list).length).toBe(2400);
  expect(schedule(list,"quick").length).toBe(800);
  expect(schedule(list,"normal",760).length).toBe(760);
});
test("Hathor sem aliado não atrasa o jogo e com um aliado vai direto a ele",()=>{
  const solo=setup(["hathor"]),pair=setup(["servo","hathor"]);
  expect(cues(snap(solo),snap(step(solo)))).toEqual([]);
  const [e]=cues(snap(pair),snap(step(pair)));
  expect(e.via).toEqual([]);expect(e.targets[0].x).toBe(1);
});
