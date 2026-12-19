import React, {useState,useEffect,useRef} from "react";
import {LEVELS,STYLES} from "../domain/bots/levels.js";
import {DEFAULT_PRESETS} from "../domain/presets.js";
import {byKey,ctxOf,laneScore} from "../domain/engine.js";
import {freshMatch,applyAction} from "../match/index.js";
import "./bot.css";

const names=Object.keys(DEFAULT_PRESETS);
export const spawnBot=()=>new Worker(new URL("../match/bots/worker.js",import.meta.url),{type:"module"});
function Choice({label,value,options,change}){
  return <label>{label}<select aria-label={label} value={value} onChange={e=>change(e.target.value)}>
    {options.map(([id,text])=><option key={id} value={id}>{text}</option>)}
  </select></label>;
}
const levels=LEVELS.map(l=>[l.value,l.label]);
const decks=names.map(n=>[n,n]);
const pct=(a,b)=>b?(100*a/b).toFixed(1).replace(".",",")+"%":"—";

function Replay({record}){
  const [index,setIndex]=useState(0);
  let s=freshMatch(record.decks,{seed:record.seed});
  const steps=["Abertura"];
  record.actions.forEach(({action,round},i)=>{
    if(i>index)return;
    const name=s.hand[action.side]?.find(c=>c.hid===action.hid)?.key;
    const text=name?byKey[name].nome+" · via "+(action.lane+1):({move:"Mover",toggleActivate:"Ativar Hu",startReveal:"Revelar",step:"Resolver",nextRound:"Encerrar rodada",aim:"Mirar",skipAim:"Pular",ackPlagueShowcase:"Praga"})[action.t];
    steps.push("R"+round+" · "+(action.side===undefined?"":action.side?"B · ":"A · ")+text);
    if(i<index)s=applyAction(s,action).state;
  });
  return <section><strong>Reprodução · {index}/{record.actions.length}</strong>
    <input aria-label="Etapa da partida" type="range" min="0" max={record.actions.length} value={index} onChange={e=>setIndex(+e.target.value)}/>
    <p>{steps[index]}</p><div className="ge-tabs">{[0,1,2].map(l=><span key={l}>Via {l+1} · {laneScore(ctxOf(s),l,0)} × {laneScore(ctxOf(s),l,1)}</span>)}</div>
    <p>{s.log.at(-1)}</p></section>;
}

function Lab(){
  const [a,A]=useState("todos"),[b,B]=useState("Exército"),[level,L]=useState(5),[rival,R]=useState(5);
  const [count,N]=useState(56),[running,run]=useState(false),[done,progress]=useState(0),[error,fail]=useState("");
  const [report,show]=useState(null),[sample,pick]=useState(0);
  const job=useRef(null);
  useEffect(()=>()=>job.current?.terminate(),[]);
  function stop(){job.current?.terminate();run(false);}
  function start(){
    fail("");progress(0);show(null);pick(0);run(true);
    try{
      const w=job.current=spawnBot();
      w.onerror=()=>{fail("O navegador não conseguiu iniciar o laboratório.");stop();};
      w.onmessage=({data})=>{
        if(data.progress){progress(data.progress);return;}
        stop();if(data.error)fail(data.error);else show(data.report);
      };
      w.postMessage({lab:{count,level,rival,seed:"duat21",pair:a==="todos"?null:[a,b],sample:Math.ceil(count/8)}});
    }catch(e){stop();fail(e.message);}
  }
  function download(){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    link.download="guerras-2.3.0-"+report.count+".json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  return <>
    <fieldset disabled={running} className="ge-grid">
      <Choice label="Deck A" options={[[ "todos","Todos contra todos"],...decks]} value={a} change={A}/>
      {a!=="todos"&&<Choice label="Deck B" options={decks} value={b} change={B}/>}
      <Choice label="Nível A" value={level} options={levels} change={v=>L(+v)}/>
      <Choice label="Nível B" value={rival} options={levels} change={v=>R(+v)}/>
      <Choice label="Partidas" options={[2,56,560,10080].map(n=>[n,n.toLocaleString("pt-BR")])} value={count} change={v=>N(+v)}/>
    </fieldset>
    <p>Decks de fábrica. Os lados se alternam a cada partida. {a==="todos"?"Cada ciclo de 56 cobre os 28 confrontos. ":""}Os níveis altos podem levar vários minutos.</p>
    <button className="ge-primary" onClick={running?stop:start}>{running?"Interromper · "+done+" / "+count:"Simular partidas"}</button>
    {running&&<progress value={done} max={count}/>}
    {error&&<p role="alert">{error}</p>}
    {report&&<>
      <p>{report.count} partidas · {report.draws} empates · {pct(report.firstWins,report.count)} de vitórias com prioridade inicial</p>
      <table><thead><tr><th>Deck</th><th>Vitórias</th><th>Energia usada</th></tr></thead>
        <tbody>{Object.entries(report.byDeck).map(([n,d])=><tr key={n}><td>{n}</td><td>{pct(d.wins,d.games)}</td><td>{pct(d.spent,d.energy)}</td></tr>)}</tbody></table>
      <p>{Object.entries(report.byLevel).map(([l,d])=>"Nível "+l+" · "+pct(d.wins,d.games)).join(" / ")}</p>
      <details><summary>Uso das cartas e habilidades</summary>
        {Object.entries(report.byDeck).map(([n,d])=>{
          const top=obj=>Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([key,v])=>byKey[key].nome+" ("+v+")").join(", ");
          return <section key={n}><strong>{n}</strong><p>{d.moves} movimentos · {d.activations} ativações</p>
            <p>Mais jogadas · {top(d.cards)}<br/>Na mão ao final · {top(d.unused)}</p>
            <p>Poder médio por rodada · {d.power.map(v=>(v/d.games).toFixed(1)).join(" / ")}</p></section>;
        })}
      </details>
      <details><summary>Confrontos · vitórias A / B / empates</summary>{Object.entries(report.matchups).map(([k,v])=><p key={k}>{k} · {v.join(" / ")}</p>)}</details>
      <button onClick={download}>Baixar relatório completo (JSON)</button>
      <Choice label="Partida da amostra" options={report.samples.map((r,i)=>[i,"Partida "+(1+i*Math.ceil(report.count/8))])} value={sample} change={v=>pick(+v)}/>
      <Replay key={sample} record={report.samples[sample]}/>
    </>}
  </>;
}

export function BotSetup({back,start,presets,custom}){
  const [lab,tab]=useState(false),[level,L]=useState(4),[style,S]=useState("equilibrado");
  const [deckChoice,D]=useState("aleatorio"),[mine,M]=useState(custom?"atual":"Padrão"),[budget,T]=useState(1200);
  const [explain,E]=useState(false);
  const lists=Object.keys(presets).map(k=>[k,k]);
  return <main className="ge-bots"><article>
    <header><button onClick={back}>‹ Menu</button><small>GUERRAS EGÍPCIAS　/　2.3.0</small></header>
    <h1>{lab?"Laboratório":"Duelo contra o bot"}</h1>
    <div className="ge-tabs">{["Partida","Simulação"].map((n,i)=><button key={n} aria-pressed={lab===!!i} onClick={()=>tab(!!i)}>{n}</button>)}</div>
    {lab?<Lab/>:<>
      <div className="ge-grid">
        <Choice label="Seu deck" value={mine} options={custom?[["atual","Deck atual"],...lists]:lists} change={M}/>
        <Choice label="Deck do adversário" value={deckChoice} options={[["aleatorio","Aleatório"],...lists]} change={D}/>
      </div>
      <div className="ge-levels">{LEVELS.map(l=><button key={l.value} aria-pressed={level===l.value} onClick={()=>L(l.value)}>{l.label}</button>)}</div>
      <p>{LEVELS[level-1].description}</p>
      {level>=5&&<div className="ge-grid">
        <Choice label="Estilo de jogo" options={Object.entries(STYLES)} value={style} change={S}/>
        {level>=6&&<Choice label="Tempo máximo de busca" options={[[150,"Curto · 150 ms"],[1200,"Automático por nível"]]} value={budget} change={v=>T(+v)}/>}
      </div>}
      <label className="ge-check"><input type="checkbox" checked={explain} onChange={e=>E(e.target.checked)}/>Mostrar análise após a rodada</label>
      <button className="ge-primary" onClick={()=>start({level,deckChoice,mine,budget,style,explain})}>Iniciar duelo</button>
    </>}
  </article></main>;
}
