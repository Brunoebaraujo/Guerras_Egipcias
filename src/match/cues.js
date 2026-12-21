// A presentation snapshot contains only resolved public board information.
// Positions come from the current layout (DOM or XR table), never the RNG.
import { byKey, custoDe, ctxOf, power, onEnterBlocked } from "../domain/engine.js";

export const durations = { heka:2250, hathor:2400, sobek:800, mumia:800, bennu:850, set:700, maat:600, sekhmet:900, isfet:1200 };
export function frame(g, locate, handPoint) {
  const board = g.board.filter(c=>c.revealed);
  const ctx = ctxOf(g);
  return {
    round:g.round, reveal:g.lastReveal?.seq, uid:g.lastReveal?.uid,
    effect:g.effect && { uid:g.effect.uid, kind:g.effect.kind },
    cards:board.map(c=>({
      uid:c.uid, key:c.key, lane:c.lane, owner:c.owner, dead:!!c.dying,
      waiting:c.key==="heka" && !g.finished && !c.dying && (g.pendingBuff ? !!g.pendingBuff[c.owner] : undefined),
      blocked:byKey[c.key].trigger==="entrar" && onEnterBlocked(c,g.board),
      point:locate(c), power:power(c,ctx), cost:custoDe(c),
      charged:c.mods?.some(m=>m.src==="Heka"),
      mummyReturn:c.key==="mumia" && c.dying ? handPoint(c.owner) : null
    })),
    counts:g.hand.map((h,i)=>Number.isInteger(g.seat) && i!==g.seat ? g.oppHand : h.length)
  };
}

// A filtered online view omits pendingBuff. Remember only public reveals.
export function waitingHekas(before,now){
  const source=now.cards.find(c=>c.uid===now.uid);
  for(const c of now.cards){
    if(c.waiting!==undefined)continue;
    const last=before?.cards.find(b=>b.uid===c.uid && b.owner===c.owner && b.key==="heka");
    c.waiting=source?.uid===c.uid && now.reveal!==before?.reveal ? !c.blocked
      : !!last?.waiting && !(source?.owner===c.owner && source.charged && now.reveal!==before?.reveal);
  }
  return now.cards.filter(c=>c.waiting && c.point).map(c=>({kind:"heka",waiting:true,uid:c.uid,from:c.point,targets:[]}));
}

export function cues(before, now) {
  if (!before || before.round>now.round || (before.round===1 && now.round===1 && !now.reveal && !now.cards.length)) return [];
  const old = id=>before.cards.find(c=>c.uid===id);
  const died = now.cards.filter(c=>c.dead && old(c.uid) && !old(c.uid).dead);
  const source = now.cards.find(c=>c.uid===now.uid);
  const list=[];
  function add(kind,from,targets=[],extra={}) {
    if(from?.point) list.push({kind,from:from.point,targets:targets.filter(Boolean),...extra});
  }
  for(const b of now.cards.filter(c=>c.key==="bennu" && !old(c.uid) && !c.dead)) {
    const ash = before.cards.find(c=>c.dead && c.owner===b.owner && c.key==="bennu");
    if(ash) add("bennu",ash,[b.point]);
  }
  if(source && now.reveal && now.reveal!==before.reveal) {
    const {owner,key,lane}=source;
    const hit=now.effect;
    if(source.charged) {
      const heka=before.cards.find(c=>c.key==="heka" && c.owner===owner && !c.dead);
      add("heka",heka || source,[source.point],{transfer:true});
    }
    if(!source.blocked) {
      if(key==="heka")add(key,source,[],{uid:source.uid});
      if(key==="hathor" && hit?.kind==="buff"){
        const allies=now.cards.filter(c=>c.owner===owner && c.lane===lane && c.uid!==source.uid && !c.dead && c.point);
        const target=allies.find(c=>c.uid===hit.uid);
        if(target)add(key,source,[target.point],{via:allies.filter(c=>c!==target).map(c=>c.point)});
      }
      if(key==="sobek" || key==="isfet" || key==="sekhmet"){
        const guards = key==="sekhmet" ? now.cards.filter(c=>!c.dead && c.cost===1 && old(c.uid) && now.cards.some(a=>a.key==="escudo-anubis" && a.owner===c.owner && !a.dead)).map(c=>c.point).filter(Boolean) : [];
        add(key,source,died.map(c=>old(c.uid).point),{guards,owner,value:source.power});
      }
      if(key==="maat")add(key,source,now.cards.filter(c=>c.lane===lane && !c.dead).map(c=>c.point));
      if(key==="set") {
        const moved=now.cards.filter(c=>old(c.uid)?.lane===lane && c.lane!==lane && c.owner!==owner);
        if(!moved.length)add(key,source);
        for(const c of moved)add(key,old(c.uid),[c.point],{sprite:byKey[c.key].arte,uid:c.uid});
      }
    }
  }
  for(const c of died) {
    if(c.key==="mumia"){
      const returned = now.counts[c.owner]>before.counts[c.owner] && c.mummyReturn;
      add("mumia",old(c.uid),returned ? [c.mummyReturn] : [],{sprite:"mumia",uid:c.uid});
    }
    if(c.key==="bennu")add("bennu",old(c.uid),[],{ash:true});
  }
  return list;
}

// Parallel targets share one beat. The release of Heka precedes the next effect.
export function schedule(list,mode="normal",budget=Infinity) {
  const ratio=mode==="cinema"?1:mode==="normal" ? .78 : .25;
  let offset=0,end=0;
  const events=list.map(e=>{
    const start=offset + (e.kind==="mumia" || e.ash ? Math.max(0,(end-offset)*.42):0);
    const ms=e.kind==="hathor" ? (mode==="quick"?800:durations.hathor) : (e.demo?6100:e.transfer?2500:durations[e.kind])*ratio;
    end=Math.max(end,start+ms);
    if(e.transfer || (e.kind==="bennu" && !e.ash))offset=end*.8;
    if(e.demoFirst)offset=end;
    return {...e,start,ms};
  });
  const scale=end>budget?budget/end:1;
  return {length:Math.min(budget,Math.ceil(end*scale)),events:events.map(e=>({...e,start:e.start*scale,ms:e.ms*scale}))};
}
