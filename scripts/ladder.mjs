import {duel} from "../src/match/bots/lab.js";
import {DEFAULT_PRESETS} from "../src/domain/presets.js";
const [a,b,n]=process.argv.slice(2).map(Number);
const results=[0,0,0];
const decks=Object.values(DEFAULT_PRESETS);
for(let i=0;i<n;i++){
  const pair=[decks[i%8],decks[(i+1+Math.floor(i/8)%7)%8]];
  for(const swap of [0,1]){
    const game=duel(pair,swap?[b,a]:[a,b],"ladder"+i);
    results[game.winner===-1?2:game.winner===swap?0:1]++;
  }
}
console.log({a,b,n,results});
