import {observation,plan} from "./strategy.js";
import {limits} from "../../domain/bots/levels.js";

// Só a posição filtrada sai da aplicação. Cada tarefa tem vida útil de uma rodada.
export function prepare(state, config, seed, spawn) {
  const {level,style,side=1}=config, view=observation(state,side);
  const budget=Math.min(limits[level],config.budget||1200);
  let worker,timer;
  const task={result:null, cancel(){clearTimeout(timer);worker?.terminate();}};
  function done(value){
    task.cancel();
    task.result=value;
    task.onReady?.(value);
  }
  function fallback(){
    const result=plan(view,side,Math.min(level,5),seed,style);
    done({...result,fallback:level>5});
  }
  if(level<=5)fallback();
  else try {
    worker=spawn();
    worker.onmessage=({data})=>data.error?fallback():done(data);
    worker.onerror=fallback;
    worker.postMessage({view,side,level,style,seed,budget});
    timer=setTimeout(fallback,budget+1500);
  }catch{fallback();}
  return task;
}
