import {schedule} from "../match/cues.js";
import {loadArt,paint} from "./spectacle.js";
const storageKey="ge.duat.settings.v1";
let audio,art;
export function settings(){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{/* private mode */}
  return {mode:"normal",sound:false,volume:.38,reduced:false,...saved};
}
export function configure(prefs){
  try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch{/* private mode */}
  if(prefs.sound)unlock();
  else audio?.suspend().catch(()=>{});
}
export function unlock(){
  if(!settings().sound || !window.AudioContext)return;
  try{
    audio??=new AudioContext();
    if(audio.state==="suspended")audio.resume().catch(()=>{});
  }catch{/* audio unavailable */}
}
const notes={
  heka:[659,988,1318], hathor:[1175,1760,2349], sobek:[145,54],
  mumia:[230,460], bennu:[392,587,784,1175], set:[175,122,82],
  maat:[523,784], sekhmet:[196,147,98], isfet:[87,65,44]
};
function sound(e,volume){
  if(!audio||audio.state!=="running"||!volume)return;
  const freqs=notes[e.kind],duration=e.ms/1000;
  freqs.forEach((hz,i)=>{
    const start=audio.currentTime+duration*(i*.15+(e.kind==="sobek"? .38:0));
    const osc=audio.createOscillator(),env=audio.createGain();
    osc.type=hz<220?"triangle":"sine";
    osc.frequency.setValueAtTime(hz,start);
    osc.frequency.exponentialRampToValueAtTime(hz*(hz<220? .56:1.01),start+duration*.5);
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(volume*(hz<220? .32:.095),start+.008);
    env.gain.exponentialRampToValueAtTime(.0001,start+duration*.5);
    osc.connect(env).connect(audio.destination);osc.start(start);osc.stop(start+duration*.52);
  });
}

export function play(canvas,list,base,{budget=Infinity,refresh,done,preview=false}={}){
  const prefs=settings(), reduced=prefs.reduced||window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const timeline=schedule(list,prefs.mode,reduced?Math.min(340,budget):budget);
  const ctx=canvas.getContext("2d"),ratio=preview?1:canvas.width/(canvas.clientWidth||canvas.width);
  art??=loadArt(base);
  for(const e of list)if(e.sprite)art(e.sprite);
  const start=performance.now(),muted=new Set();
  let id,finished=false;
  function cancel(){
    if(finished)return;
    finished=true;cancelAnimationFrame(id);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    done?.();
  }
  function tick(now){
    const elapsed=now-start;
    if(elapsed>=timeline.length){cancel();return;}
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(ratio,ratio);
    for(const e of timeline.events){
      if(elapsed<e.start)continue;
      if(!muted.has(e.kind)&&prefs.sound&&(preview||budget>150)){
        muted.add(e.kind);sound(e,prefs.volume);
      }
      paint(ctx,e,(elapsed-e.start)/e.ms,art,reduced);
    }
    ctx.restore();refresh?.();id=requestAnimationFrame(tick);
  }
  id=requestAnimationFrame(tick);
  return {cancel,length:timeline.length};
}
