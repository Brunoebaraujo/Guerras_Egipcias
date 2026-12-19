import { byKey, ctxOf, laneScore, matchResult, power, custoDe, cartaTemEfeito, temTipo } from "../../domain/engine.js";
import { LANES, MAX_ROUND } from "../../domain/rules.js";
import { createRng, shuffleWithRng } from "../../domain/rng.js";
import { legalPlacements } from "../../domain/bots/decide.js";
import { applyAction, autoReveal, isAimable } from "../index.js";
import { DEFAULT_PRESETS } from "../../domain/presets.js";

// Capture antes de qualquer ação de planejamento dos dois lados. Só esta visão entra no worker.
export function observation(s, side) {
  const pair = (mine, other) => side ? [other, mine] : [mine, other];
  const board = s.board.filter(c => c.owner === side || c.revealed);
  const hand = s.hand[side];
  const nextUid = 1 + Math.max(0, ...hand.map(c=>c.hid), ...board.map(c=>c.uid));
  return structuredClone({
    nextUid, board, phase:"plan", finished:false, round:s.round, priority:s.priority,
    energy:s.energy, deaths:s.deaths, plays:s.plays, destroyedPower:s.destroyedPower,
    playsLane:[[0,0,0],[0,0,0]], pendingEnergy:s.pendingEnergy, trevas:s.trevas,
    deck:pair([...s.deck[side]].sort(), []), hand:pair(hand, []),
    drawBuffReserve:pair(s.drawBuffReserve[side],0), pendingBuff:pair(s.pendingBuff[side],null),
    seen:[0,0], pendingReturn:[], queue:[], justDrew:[[],[]], blessings:[], log:[], trace:[],
    eventSeq:0, effectSeq:0, lastReveal:null, effect:null, awaitingAim:null,
    awaitingPlagueShowcase:null, random:null
  });
}

export function archetypes(keys) {
  const weights = Object.entries(DEFAULT_PRESETS).slice(1).map(([name, deck]) =>
    [name, keys.reduce((n,k)=>n+Number(deck.includes(k)),0)]);
  const total = weights.reduce((n,p)=>n+p[1],0) || 1;
  return Object.fromEntries(weights.map(([name,n])=>[name,n/total]));
}

export function targetAction(state) {
  const side = state.awaitingAim.side;
  const ctx = ctxOf(state);
  const options = state.board.filter(c=>c.revealed && isAimable(state,c));
  const value = c => power(c,ctx) + (c.owner===side && c.key==="mumia" ? 3 : 0);
  options.sort((a,b)=>value(b)-value(a));
  return options.length ? {t:"aim", targetUid:options[0].uid} : {t:"skipAim"};
}

export function resolveRound(state, rng) {
  let r = applyAction(state,{t:"startReveal"},{rng});
  for(let i=0;i<64;i++) {
    if(r.error) throw Error(r.error);
    r=autoReveal(r.state,{rng});
    if(r.error) throw Error(r.error);
    if(!r.awaiting) return r.state;
    r=applyAction(r.state,targetAction(r.state),{rng});
  }
  throw Error("Limite de miras excedido");
}

function margins(s,side) {
  const ctx=ctxOf(s);
  return LANES.map(l=>laneScore(ctx,l,side)-laneScore(ctx,l,1-side));
}
const sacrifice = ["mumia","bennu","ovo-ammit"];
const eaters = ["apofis","sobek","ammit"];
function synergy(s,side,h,lane,profile) {
  const k=h.key, def=byKey[k], future=MAX_ROUND-s.round;
  const allies=s.board.filter(c=>c.owner===side), here=allies.filter(c=>c.lane===lane);
  const enemies=s.board.filter(c=>c.owner!==side && c.lane===lane);
  const animals=allies.filter(c=>temTipo(c,"Animal"));
  const has=key=>allies.some(c=>c.key===key);
  const held=key=>s.hand[side].some(c=>c.key===key);
  const prey=here.filter(c=>sacrifice.includes(c.key)).length;
  const poisoned=s.board.filter(c=>c.owner!==side && c.venenos?.length);
  if(def.trigger==="entrar" && enemies.some(c=>c.key==="selo")) return -4;
  if(def.praga) {
    const value=({primogenitos:9,gafanhotos:5,sangue:3,ulceras:future,trevas:0,piolhos:1,peste:enemies.filter(c=>temTipo(c,"Animal")).length*4})[k]??1;
    return value+(has("moises")?4:held("moises")?-3:0);
  }
  if(k==="apofis"||k==="ammit")return here.reduce((p,c)=>p+c.printed,0)*.5+prey*4;
  if(k==="sobek"&&!here.length)return -3;
  if(k==="sekhmet")return 2*(s.board.filter(c=>c.owner!==side&&byKey[c.key].custo===1).length+allies.filter(c=>sacrifice.includes(c.key)).length);
  if(k==="moises") return 2+future*1.6;
  if(k==="hu"&&s.hand[side].some(c=>c!==h&&custoDe(c)+custoDe(h)<=s.energy[side]))return 4;
  if(k==="heka"||k==="sia") return s.hand[side].some(c=>c!==h && custoDe(c)+custoDe(h)<=s.energy[side]) ? 4 : k==="sia"&&future ? 1 : -2;
  if((k==="hathor"||k==="armadura") && here.length===1 && here[0].key==="moises" && future>=2)return 12;
  if(k==="hathor"||k==="armadura") return here.length ? (k==="hathor"?3:0)+prey : -3;
  if(k==="montu") return 2*allies.filter(c=>temTipo(c,"Guerreiro")).length+future*profile.Exército*2;
  if(k==="amon") return allies.length;
  if(k==="enxame") return Math.min(2,3-here.length)*(2+(has("montu")?2:0));
  if(k==="domador") return 2*animals.length+future*profile.Animais;
  if(k==="apis") return animals.length;
  if(k==="cabra-nilo") return 2*animals.filter(c=>c.lane===lane).length;
  if(k==="ganso") return here.length<3 ? has("domador")?3:1 : 0;
  if(k==="rebanho") return LANES.filter(l=>l!==lane&&allies.filter(c=>c.lane===l).length<4).length*(has("domador")?3:1);
  if(k==="garca") return here.length;
  if(sacrifice.includes(k)) return future && s.hand[side].some(c=>eaters.includes(c.key)) ? 2-here.length : 0;
  if(eaters.includes(k)) return prey*(future?5:1)+(has("osiris")?2*here.length:0)-(k==="sobek"?here.reduce((a,c)=>a+Math.max(0,c.printed-1),0):0);
  if(k==="osiris") return 2*(s.deaths[0]+s.deaths[1])+future*profile.Sacrifício;
  if(k==="amheh") return s.destroyedPower[0]+s.destroyedPower[1];
  if(k==="seqer-mau") return poisoned.length*2;
  if(k==="semerj") return poisoned.some(c=>c.lane===lane)?3:-2;
  if(["senti","sicario","hemsu","akhu"].includes(k)) return enemies.length ? (future+1)*({senti:Math.min(2,enemies.length),hemsu:2,akhu:3}[k]||1)*.8 : -2;
  if(k==="selo") return future*.7-enemies.length;
  if(k==="maat"||k==="anubis") return enemies.reduce((a,c)=>a+Math.max(0,power(c,ctxOf(s))-(k==="maat"?c.printed:3)),0);
  if(k==="heh") return future;
  if(k==="nut") return allies.filter(c=>byKey[c.key].custo===1).length*2;
  if(k==="renenutet") return held("hathor")||held("heka")?3:0;
  return 0;
}

function options(s,side,level,profile,rng,style) {
  const out=[], hand=s.hand[side], m=margins(s,side);
  const own=s.board.filter(c=>c.owner===side);
  for(const c of own) if(!c.revealed) m[c.lane]+=c.printed+c.baked;
  const pressure = (l,v) => {
    const d=m[l], closing=s.round===MAX_ROUND;
    return Math.min(v,Math.max(0,(closing?3:6)-d))*.45+
      (d<=0 && d+v>0 ? closing?7:1.2:0) - (closing && d+v<0?3:0);
  };
  for(const {hid,lane,custo} of legalPlacements(s,side)){
    const h=hand.find(c=>c.hid===hid), v=h.printed+h.baked;
    let score=level===1?0:level===2?custo:v;
    if(level>=4) score+=pressure(lane,v);
    if(level>=5) {
      score+=synergy(s,side,h,lane,profile);
      if(style==="agressivo") score+=v*.4;
      if(style==="controle") score+=byKey[h.key].arch==="debuff"?2:0;
      if(style==="combo") score+=byKey[h.key].efeitos?.length?1.5:0;
    }
    out.push({action:{t:"place",side,hid,lane},score:score+rng()*.05});
  }
  if(level>=5) for(const c of own){
    if(cartaTemEfeito(c,"activateTransferPower")&&!c.aguardandoProxima&&!c.jaBufou&&out.some(o=>o.action.t==="place")&&(!c.revealed||c.enteredRound<s.round))
      out.push({action:{t:"toggleActivate",side,uid:c.uid},score:25});
    if(cartaTemEfeito(c,"moveOnceNextRound")&&c.revealed&&!c.moved&&c.enteredRound<s.round){
      const v=power(c,ctxOf(s));
      for(const lane of LANES) if(lane!==c.lane&&own.filter(x=>x.lane===lane).length<4) {
        const score=pressure(lane,v)-(m[c.lane]>0&&m[c.lane]<=v?8:2)-(s.round<5?4:0);
        if(score>0||level>=6) out.push({action:{t:"move",side,uid:c.uid,lane},score});
      }
    }
  }
  return out.sort((a,b)=>b.score-a.score);
}

function rate(s,side,style) {
  const m=margins(s,side).sort((a,b)=>b-a);
  const win=matchResult(s).side;
  const terminal=s.round===MAX_ROUND?(win===side?1000:win<0?0:-1000):0;
  const growth = s.hand[side].reduce((a,c)=>a+Math.max(0,c.baked||0),0)+s.pendingEnergy[side]*2;
  const potential=s.board.filter(c=>c.owner===side).reduce((a,c)=>a+({moises:1.6,heh:1,selo:.7,mumia:.4,renenutet:.5}[c.key]||0),0);
  return terminal + m.reduce((a,d)=>a+Math.tanh(d/6)*7,0)+m[1]*1.3+
    m.reduce((a,d)=>a+d,0)*(style==="agressivo"?.45:.21)+
    (MAX_ROUND-s.round)*potential+(s.round<MAX_ROUND?growth:0);
}

export function executePlan(state,actions,onAction) {
  let s=state;
  const placed=[];
  for(const raw of actions){
    const a={...raw};
    if(a.placedIndex!==undefined){a.uid=placed[a.placedIndex]; delete a.placedIndex;}
    const r=applyAction(s,a);
    if(r.error) throw Error(a.t+" / "+r.error);
    if(a.t==="place") placed.push(r.state.board.at(-1).uid);
    onAction?.(a,s,r.state);
    s=r.state;
  }
  return s;
}

export function plan(view,side,level=5,seed=1,style="equilibrado",budget=Infinity) {
  const rng=createRng(seed), deadline=Date.now()+budget;
  const keys=[...view.hand[side],...view.board.filter(c=>c.owner===side)].map(c=>c.key).concat(view.deck[side]);
  const profile=archetypes(keys);
  let beam=[{s:view,actions:[],score:0,placed:[]}], pool=[...beam];
  const width=level<6?1:level===6?5:level===7?7:10;
  for(let depth=0;depth<12 && beam.length;depth++){
    const children=[];
    for(const node of beam) {
      const choices=options(node.s,side,level,profile,rng,style);
      for(const {action,score} of choices.slice(0,width+2)){
        if(level===5&&score<0) break;
        const r=applyAction(node.s,action);
        if(r.error)continue;
        const placed=node.placed.slice(), index=placed.indexOf(action.uid);
        if(action.t==="place")placed.push(r.state.board.at(-1).uid);
        const portable=index<0?action:{t:action.t,side,placedIndex:index};
        children.push({s:r.state,actions:[...node.actions,portable],score:node.score+score,placed});
        if(width===1)break;
      }
    }
    beam=children.sort((a,b)=>b.score-a.score).slice(0,width);
    pool.push(...beam);
    if(Date.now()>deadline)break;
  }
  const greedy=pool.at(-1);
  if(level<6)return {actions:greedy.actions,profile,scenarios:0};
  return search(pool,view,side,level,seed,style,deadline,profile);
}

function hypothetical(view,side,rng) {
  const other=1-side, s=structuredClone(view);
  const publicKeys=s.board.filter(c=>c.owner===other).map(c=>c.key);
  const candidates=Object.values(DEFAULT_PRESETS);
  const scores=candidates.map(deck=>1+publicKeys.filter(k=>deck.includes(k)).length**2);
  let draw=rng()*scores.reduce((a,b)=>a+b,0);
  const deck=candidates[scores.findIndex(w=>(draw-=w)<0)]||candidates[0];
  const cards=shuffleWithRng(deck.filter(k=>!publicKeys.includes(k)),rng);
  s.hand[other]=cards.splice(0,4).map(key=>({key,hid:s.nextUid++,printed:byKey[key].poder,baked:0}));
  s.deck[other]=cards;
  s.deck[side]=shuffleWithRng(s.deck[side],rng);
  return s;
}

function search(pool,view,side,level,seed,style,deadline,profile) {
  const other=1-side;
  const ranked=pool.sort((a,b)=>b.score-a.score);
  const choices=[...new Set([...ranked.slice(0,level===6?8:12),...ranked.filter(n=>n.actions.length===1).slice(0,5),ranked.find(n=>!n.actions.length)])];
  const estimates=choices.map(()=>0);
  const samples=level===6?1:level===7?3:9;
  let runs=0, best=choices[0];
  for(let i=0;i<samples;i++) {
    const key=seed+"su"+i, model=hypothetical(view,side,createRng(key));
    const reply=level===6?[]:plan(observation(model,other),other,i%3===1?3:5,key).actions;
    const values=[];
    for(const node of choices) {
      if(Date.now()>deadline)return {actions:best.actions,profile,scenarios:runs};
      const rng=createRng(key+"effects");
      const ours=executePlan(model,node.actions);
      const resolved=resolveRound(executePlan(ours,reply),rng);
      let value=rate(resolved,side,style)+node.score*.15;
      if(level>=7 && view.round<MAX_ROUND && i%2===0){
        const next=applyAction(resolved,{t:"nextRound"},{rng});
        if(!next.error&&!next.state.finished){
          const future=[0,1].map(k=>plan(observation(next.state,k),k,5,key+k).actions);
          const projected=resolveRound(executePlan(executePlan(next.state,future[0]),future[1]),rng);
          value+=.45*Math.max(-45,Math.min(45,rate(projected,side,style)));
        }
      }
      values.push(value);
    }
    runs++;
    values.forEach((v,k)=>{estimates[k]+=v;});
    best=choices[estimates.indexOf(Math.max(...estimates))];
  }
  return {actions:best.actions,profile,scenarios:runs};
}
