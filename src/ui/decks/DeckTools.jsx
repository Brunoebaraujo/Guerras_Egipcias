import React, { useState } from "react";
import { byKey } from "../../engine.js";

const normalize = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function DeckTools({ cards, selected, children }) {
  const [query, search] = useState("");
  const [cost, choose] = useState("");
  const [only, toggle] = useState(false);
  const needle = normalize(query.trim());
  const deck = selected.map(k=>byKey[k]).filter(Boolean);
  const costs = [...new Set(cards.map(c=>c.custo))].sort((a,b)=>a-b);
  const filtered = cards.filter(c=>(!only || selected.includes(c.key)) &&
    (!cost || c.custo===Number(cost)) &&
    normalize([c.nome,c.tipo,c.texto].join(" ")).includes(needle));
  const avg = deck.length ? (deck.reduce((n,c)=>n+c.custo,0)/deck.length).toFixed(1).replace(".",",") : "—";
  return <>
    <div className="ge-builder">
      <div className="ge-search">
        <input type="search" value={query} aria-label="Buscar cartas" placeholder="Nome, tipo ou efeito" onChange={e=>search(e.target.value)}/>
        <button aria-pressed={only} onClick={()=>toggle(!only)}>No deck · {deck.length}</button>
      </div>
      <div className="ge-curve" aria-label="Curva de energia">
        {costs.map(n=>{
          const count=deck.filter(c=>c.custo===n).length;
          return <button key={n} aria-label={"Custo "+n+", "+count+" no deck"} aria-pressed={cost===String(n)}
            onClick={()=>choose(cost===String(n) ? "" : String(n))}>
            <span>{n}ϟ</span><b>{count}</b><i style={{height:Math.min(100,count*16)+"%"}}/>
          </button>;
        })}
        <span>Média<b>{avg}</b></span>
      </div>
      <div className="ge-meta"><span aria-live="polite">{filtered.length ? filtered.length+" de "+cards.length+" cartas" : "Nenhuma carta encontrada"}</span>
        {needle || cost || only ? <button onClick={()=>{search("");choose("");toggle(false);}}>Limpar filtros</button> : <span>Toque no custo para filtrar</span>}
      </div>
    </div>
    {children(filtered)}
  </>;
}
