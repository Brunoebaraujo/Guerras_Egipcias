import { DEFAULT_PRESETS } from "../../domain/presets.js";
import { MAX_ROUND } from "../../domain/rules.js";
import { freshMatch, applyAction } from "../index.js";
import { laneScore, ctxOf, matchResult, custoDe } from "../../domain/engine.js";
import { observation, plan, executePlan, targetAction } from "./strategy.js";
import {createRecord} from "../record.js";

export function duel(decks,levels,seed,record=false) {
  let s=freshMatch(decks,{seed});
  const first=s.priority;
  const trace=record?createRecord(decks,s):null;
  const stats=levels.map(()=>({spent:0,energy:0,moves:0,activations:0,cards:{},unused:{},pairs:{},power:[]}));
  const log=(action,prev)=>{if(trace)trace.actions.push({round:prev.round,action});};
  function act(a){
    const r=applyAction(s,a);
    if(r.error)throw Error(r.error);
    log(a,s);s=r.state;
  }
  for(let round=1;round<=MAX_ROUND;round++){
    const decisions=levels.map((level,side)=>plan(observation(s,side),side,level,seed+"-"+round+"-"+side));
    decisions.forEach(({actions},side)=>{
      const st=stats[side], played=[];
      st.energy+=s.energy[side];
      s=executePlan(s,actions,(a,prev)=>{
        log(a,prev);
        if(a.t==="place"){
          const card=prev.hand[side].find(c=>c.hid===a.hid);
          st.spent+=custoDe(card);
          st.cards[card.key]=(st.cards[card.key]||0)+1;
          for(const k of played){
            const pair=k+" > "+card.key;
            st.pairs[pair]=(st.pairs[pair]||0)+1;
          }
          played.push(card.key);
        }else if(a.t==="move")st.moves++;
        else st.activations++;
      });
    });
    act({t:"startReveal"});
    let limit=500;
    while(s.phase==="revealing"&&--limit)act(s.awaitingAim?targetAction(s):{t:s.awaitingPlagueShowcase?"ackPlagueShowcase":"step"});
    if(!limit)throw Error("Revelação não terminou");
    stats.forEach((st,i)=>st.power.push([0,1,2].reduce((a,l)=>a+laneScore(ctxOf(s),l,i),0)));
    act({t:"nextRound"});
  }
  if(!s.finished)throw Error("Partida incompleta");
  stats.forEach((st,i)=>s.hand[i].forEach(c=>{st.unused[c.key]=(st.unused[c.key]||0)+1;}));
  return {winner:matchResult(s).side,first,stats,trace};
}
export function tournament({count=1,level=5,rival=level,seed="duat",pair=null,from=0,sample=0,presets=DEFAULT_PRESETS},progress) {
  const names=Object.keys(presets);
  const pairs=pair?[pair]:names.flatMap((a,i)=>names.slice(i+1).map(b=>[a,b]));
  const report={count:0,seed,level,rival,firstWins:0,draws:0,byDeck:{},byLevel:{},matchups:{},samples:[]};
  for(let i=from;i<from+count;i++){
    const fixture=pairs[Math.floor(i/2)%pairs.length], seats=i%2?[1,0]:[0,1];
    const decks=seats.map(k=>fixture[k]),levels=seats.map(k=>[level,rival][k]);
    const game=duel(decks.map(n=>presets[n]),levels,seed+"-"+Math.floor(i/2),sample>0&&i%sample===0);
    if(game.trace)report.samples.push(game.trace);
    report.count++;
    if(game.winner===game.first)report.firstWins++;
    if(game.winner===-1)report.draws++;
    const matchup=report.matchups[fixture.join(" × ")]??=[0,0,0];
    matchup[game.winner<0?2:seats[game.winner]]++;
    for(let j=0;j<2;j++){
      const st=game.stats[j], win=game.winner===j;
      const lev=report.byLevel[levels[j]]??={games:0,wins:0};
      lev.games++;lev.wins+=Number(win);
      const d=report.byDeck[decks[j]]??={games:0,wins:0,draws:0,spent:0,energy:0,moves:0,activations:0,cards:{},unused:{},pairs:{},winningPairs:{},power:[0,0,0,0,0,0]};
      d.games++;d.wins+=Number(win);d.draws+=Number(game.winner===-1);
      for(const k of ["spent","energy","moves","activations"])d[k]+=st[k];
      for(const k of ["cards","unused","pairs"])for(const [id,n] of Object.entries(st[k]))d[k][id]=(d[k][id]||0)+n;
      if(win)for(const [id,n] of Object.entries(st.pairs))d.winningPairs[id]=(d.winningPairs[id]||0)+n;
      st.power.forEach((v,k)=>d.power[k]+=v);
    }
    if(progress)progress(report.count);
  }
  return report;
}
