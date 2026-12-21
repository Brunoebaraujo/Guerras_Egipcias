import React,{useLayoutEffect,useEffect,useRef,useState} from "react";
import {byKey} from "../../domain/engine.js";
import {frame,cues,durations,waitingHekas} from "../../match/cues.js";
import {play,settings,configure,unlock,warmArt} from "../../fx/fxPlayer.js";
import "./spectacle.css";

const base=import.meta.env.BASE_URL;
function point(node){
  if(!node)return null;
  const {left,top,width,height}=node.getBoundingClientRect();
  const w=node.hasAttribute("data-fx-card")?node.offsetWidth:width;
  return width?{x:left+width/2,y:top+height/2,w:w||width}:null;
}
export function useSpectacle(g,active,fast=false,seat){
  const [layout,setLayout]=useState(0);
  const previous=useRef(null),player=useRef(null),wait=useRef(0);
  useEffect(()=>{
    if(!active)return;
    warmArt(base);
    const stop=()=>player.current?.cancel();
    const reposition=()=>{stop();setLayout(n=>n+1);};
    window.addEventListener("resize",reposition);
    window.addEventListener("pointerdown",unlock);
    window.addEventListener("keydown",unlock);
    return ()=>{
      window.removeEventListener("pointerdown",unlock);
      window.removeEventListener("keydown",unlock);
      window.removeEventListener("resize",reposition);
      stop();
    };
  },[active]);
  useLayoutEffect(()=>{
    wait.current=0;
    if(!active){previous.current=null;return;}
    const card=id=>document.querySelector('[data-fx-card="'+id+'"]');
    const now=frame({...g,seat},c=>point(card(c.uid)),side=>{
      const hand=document.querySelector('[data-fx-hand="'+side+'"]');
      const h=g.hand[side].findLast(x=>x.key==="mumia");
      const target=point(hand?.querySelector('[data-fx-hid="'+h?.hid+'"]'));
      return target && target.x<innerWidth && target.y<innerHeight ? target : point(hand);
    });
    const top=document.querySelector("[data-fx-board]")?.getBoundingClientRect().top||0;
    for(const c of now.cards)if(c.point)c.point.top=top;
    const list=cues(previous.current,now),waiting=waitingHekas(previous.current,now);
    previous.current=now;
    if(!list.length && !waiting.length && !player.current?.waiting.length)return;
    player.current?.cancel();
    if(!list.length&&!waiting.length)return;
    const canvas=document.createElement("canvas"),dpr=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
    canvas.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:900;pointer-events:none";
    canvas.setAttribute("aria-hidden","true");
    document.body.appendChild(canvas);
    const hidden=[];
    for(const e of list){
      if(e.kind==="sekhmet")e.center=point(card(g.lastReveal.uid)?.closest("[data-fx-board]"));
      if(e.kind==="set" && e.uid!=null && e.targets.length && !settings().reduced && !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches){
        const el=card(e.uid);
        if(el){hidden.push(el);el.style.visibility="hidden";}
      }
    }
    player.current=play(canvas,list,base,{budget:fast?100:Number.isInteger(seat)?760:Infinity,
      waiting,done:()=>canvas.remove(),release:()=>{for(const el of hidden)el.style.visibility="";}});
    wait.current=player.current.length;
  },[g,active,seat,fast,layout]);
  return wait;
}

const names={heka:"Heka",hathor:"Hathor",sobek:"Sobek",mumia:"Múmia",bennu:"Bennu",set:"Set",maat:"Maat",sekhmet:"Sekhmet",isfet:"Isfet"};
const pt=(x,y)=>({x,y,w:74}),a=pt(270,194),b=pt(118,194),d=pt(422,194),u=pt(270,67),v=pt(118,67),z=pt(422,67);
function demo(kind){
  const first={kind,from:a,targets:[]};
  switch(kind){
    case "heka":return [{...first,demo:true,targets:[d]}];
    case "hathor":return [{...first,demo:true,targets:[d]}];
    case "sobek":return [{...first,targets:[pt(177,194),pt(363,194)]}];
    case "mumia":return [{...first,targets:[d],sprite:kind}];
    case "bennu":return [{...first,ash:true},{...first,targets:[v]}];
    case "set":return [0,1].map(i=>({...first,from:pt(i?314:226,67),targets:[i?v:z],sprite:i?"servo":"arqueiro"}));
    case "maat":return [{...first,targets:[u,a]}];
    case "sekhmet":return [{...first,targets:[v,d],center:pt(270,130),guards:[z]}];
    default:return [{...first,targets:[b,d],value:byKey.servo.poder*2}];
  }
}
function Stage({kind,replay}){
  const ref=useRef();
  const [settled,settle]=useState(false);
  useEffect(()=>{
    const list=demo(kind);
    if(kind==='bennu')list[0].demoFirst=true;
    let active=true;
    const player=play(ref.current,list,base,{preview:true,done:()=>{if(active)settle(true);}});
    return ()=>{active=false;player.cancel();};
  },[kind,replay]);
  const list=demo(kind);
  if(kind==="hathor")return <div className="fx-stage fx-ka" style={{aspectRatio:"720/820"}}><img alt="Hathor" src={base+"cartas/256/hathor.webp"}/><canvas width="720" height="820" ref={ref} aria-label="Hathor abençoa o Arqueiro Núbio"/></div>;
  if(kind==="heka")return <div className="fx-stage fx-ka"><img alt="Heka" src={base+"cartas/256/heka.webp"}/><canvas width="800" height="670" ref={ref} aria-label="Heka abençoa o Arqueiro Núbio"/></div>;
  const cards=[[settled && ["mumia","bennu"].includes(kind)?list.at(-1).targets[0]:a,kind]];
  if(kind==="set")for(const e of list)cards.push([settled?e.targets[0]:e.from,e.sprite]);
  else if(kind==="sekhmet"){
    cards.push([z,"arqueiro"]);
    if(!settled)cards.push([v,"arqueiro"],[d,"arqueiro"]);
  }
  else if(!(settled&&["sobek","isfet"].includes(kind)) && !["mumia","bennu"].includes(kind))for(const target of list.at(-1).targets)if(target!==a)cards.push([target,"servo"]);
  return <div className="fx-stage">
    {cards.map(([p,key],i)=><img key={i} alt={names[key]||byKey[key]?.nome||""} style={{left:p.x/5.4+"%",top:p.y/2.6+"%"}} src={base+"cartas/256/"+byKey[key].arte+".webp"}/>)}
    <canvas width="540" height="260" ref={ref} aria-hidden="true"/>
  </div>;
}

export function Effects({gallery=false}){
  const ref=useRef();
  const [prefs,setPrefs]=useState(settings),[kind,choose]=useState("heka"),[replay,repeat]=useState(0);
  function apply(change){
    const next={...prefs,...change};
    configure(next);setPrefs(next);
  }
  return <>
    <button className="fx-trigger" onClick={()=>{setPrefs(settings());ref.current.showModal();repeat(n=>n+1);}}>
      {gallery?"✦ Animações · Lote 01":"Efeitos e som"}
    </button>
    <dialog className="fx-dialog" ref={ref} aria-label="Animações" onClose={()=>repeat(0)}>
      <header><strong>DUAT / 2.3 · {gallery?"Lote 01":"Efeitos"}</strong><button onClick={()=>ref.current.close()}>Fechar</button></header>
      {gallery&&replay>0&&<>
        <Stage key={replay} kind={kind} replay={replay}/>
        <div className="fx-choices">{Object.keys(durations).map(k=><button key={k} aria-pressed={kind===k} onClick={()=>{choose(k);repeat(n=>n+1);}}>{names[k]}</button>)}</div>
        <p>{byKey[kind].texto}</p>
        <button className="fx-replay" onClick={()=>repeat(n=>n+1)}>↻ Repetir · {names[kind]}</button>
      </>}
      <label>Ritmo <select value={prefs.mode} onChange={e=>apply({mode:e.target.value})}>
        <option value="cinema">Cinema</option><option value="normal">Normal</option><option value="quick">Rápido</option>
      </select></label>
      <label>Reduzir movimento <input type="checkbox" checked={prefs.reduced} onChange={e=>apply({reduced:e.target.checked})}/></label>
      <label>Som dos efeitos <input type="checkbox" checked={prefs.sound} onChange={e=>apply({sound:e.target.checked})}/></label>
      {prefs.sound&&<label>Volume <input type="range" min="0" max="1" step=".05" value={prefs.volume} onChange={e=>apply({volume:Number(e.target.value)})}/></label>}
    </dialog>
  </>;
}
