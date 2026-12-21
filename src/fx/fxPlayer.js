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
  // Filtered noise supplies the snap, sand and cloth behind the pitches.
  const texture={sobek:[1450,.39,.23],set:[640,0,.8],mumia:[3600,.07,.58],sekhmet:[900,.17,.44],hathor:[6500,.04,.22]}[e.kind];
  if(texture){
    const [hz,offset,span]=texture;
    const start=audio.currentTime+duration*offset,len=duration*span;
    const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate);
    const samples=buf.getChannelData(0);
    let seed=17;
    for(let i=0;i<samples.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      samples[i]=seed/2147483648-1;
    }
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    noise.buffer=buf;filter.type="bandpass";
    filter.frequency.setValueAtTime(hz,start);
    filter.frequency.exponentialRampToValueAtTime(hz*.32,start+len);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume*(e.kind==="sobek"? .7:.21),start+len*.1);
    gain.gain.exponentialRampToValueAtTime(.0001,start+len);
    noise.connect(filter).connect(gain).connect(audio.destination);
    noise.start(start);
  }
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

export function warmArt(base){return art??=loadArt(base);}

export function play(canvas,list,base,{budget=Infinity,refresh,done,preview=false,manual=false,waiting=[],release}={}){
  const prefs=settings(), reduced=prefs.reduced||window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const timeline=schedule(list,prefs.mode,reduced?Math.min(340,budget):budget);
  const ctx=canvas.getContext("2d"),ratio=preview?1:canvas.width/(canvas.clientWidth||canvas.width);
  warmArt(base);
  if(list[0]?.demo){art("heka");art("arqueiro");}
  for(const e of list)if(e.sprite)art(e.sprite);
  const start=performance.now(),muted=new Set();
  let id,finished=false,released=false,lastIdle=-Infinity;
  function restore(){if(!released){released=true;release?.();}}
  function cancel(){
    if(finished)return;
    finished=true;if(!manual)cancelAnimationFrame(id);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(preview && list[0]?.demo)paint(ctx,list[0],.999,art,reduced);
    restore();done?.();
  }
  function tick(now=performance.now()){
    if(finished)return;
    const elapsed=now-start;
    const idle=elapsed>=timeline.length;
    if(idle){
      restore();
      if(!waiting.length){cancel();return;}
      if(now-lastIdle<50){if(!manual)id=requestAnimationFrame(tick);return;}
      lastIdle=now;
    }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(ratio,ratio);
    for(const e of waiting){
      if(!idle && timeline.events.some(x=>x.kind==="heka" && x.uid===e.uid && elapsed<x.start+x.ms))continue;
      paint(ctx,e,.5,art,reduced);
    }
    if(!idle)for(const e of timeline.events){
      if(elapsed<e.start)continue;
      if(!muted.has(e.kind)&&prefs.sound&&(preview||budget>150)){
        muted.add(e.kind);sound(e,prefs.volume);
      }
      paint(ctx,e,(elapsed-e.start)/e.ms,art,reduced);
    }
    ctx.restore();refresh?.();if(!manual)id=requestAnimationFrame(tick);
  }
  if(!manual)id=requestAnimationFrame(tick);
  return {cancel,tick,waiting,length:timeline.length};
}
