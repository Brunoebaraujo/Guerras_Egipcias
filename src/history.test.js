import { describe, it, expect } from "vitest";
import { freshMatch, applyAction, autoReveal } from "./match.js";
import { destroyList, consumirCarta } from "./engine.js";
import { filterStateForSeat } from "./net/filterState.js";
import { DEFAULT_PRESETS } from "./domain/presets.js";

const match = () => freshMatch([DEFAULT_PRESETS["Padrão"],DEFAULT_PRESETS["Exército"]],{seed:45});
describe("Histórico público",()=>{
  it("não publica a preparação e registra revelação e placar no momento correto",()=>{
    let g=match();
    const h={key:"servo",hid:202,printed:1,baked:0};
    g.hand[0]=[h];
    g=applyAction(g,{t:"place",side:0,hid:h.hid,lane:2}).state;
    expect(filterStateForSeat(g,1).history).toEqual([]);
    g=autoReveal(applyAction(g,{t:"startReveal"}).state).state;
    expect(g.history).toEqual([{kind:"reveal",key:"servo",owner:0,round:1,lane:2}]);
    g=applyAction(g,{t:"nextRound"}).state;
    expect(g.history.at(-1)).toEqual({kind:"score",round:1,lanes:[[0,0],[0,0],[1,0]]});
    expect(filterStateForSeat(g,1).history).toEqual(g.history);
  });

  it("preserva o poder na destruição e omite dados privados e consumos",()=>{
    const g=match();
    g.effectSeq=3;
    const card={key:"servo",uid:56,owner:1,lane:1,printed:1,baked:0,mods:[{src:"Teste",val:-3}],revealed:true};
    g.board=[card];
    destroyList(g,[card]);
    card.mods=[];
    const other={...card,uid:57,dying:0,key:"sangue"};
    g.board.push(other);
    consumirCarta(g,other);
    g.log=["Veneno (mão): General (-1).","Ouro posicionou Set.","Revelação concluída."];
    const view=filterStateForSeat(g,0);
    expect(view.history).toEqual([{kind:"death",round:1,lane:1,owner:1,key:"servo",power:-2}]);
    expect(view.log).toEqual(["Revelação concluída."]);
    expect(match().history).toEqual([]);
  });
});
