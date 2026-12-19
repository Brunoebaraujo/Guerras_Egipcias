import {tournament} from "../src/match/bots/lab.js";
import {writeFileSync} from "node:fs";
const [n="56",a="5",b=a,seed="duat",out="arena.json",left,right,offset="0"]=process.argv.slice(2);
if(![a,b].every(x=>/^[1-8]$/.test(x))||!Number.isInteger(+n)||+n<1) throw Error("Quantidade ou nível inválido");
const r=tournament({count:+n,level:+a,rival:+b,seed,pair:left&&right?[left,right]:null,from:+offset,sample:1000});
writeFileSync(out,JSON.stringify(r,null,2));
console.log(r.count,r.byLevel,r.draws,Object.entries(r.byDeck).map(([k,v])=>[k,v.wins,v.games]));
