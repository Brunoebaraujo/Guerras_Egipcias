import {plan} from "./strategy.js";
import {tournament} from "./lab.js";
self.onmessage=({data})=>{
  try {
    if(data.lab){
      const report=tournament(data.lab,n=>{if(n%10===0) self.postMessage({progress:n});});
      self.postMessage({report});
    } else {
      const {view,side,level,seed,style,budget}=data;
      self.postMessage(plan(view,side,level,seed,style,budget));
    }
  } catch(error){self.postMessage({error:String(error)});}
};
