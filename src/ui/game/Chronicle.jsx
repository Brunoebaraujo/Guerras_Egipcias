import React, { useRef, useState } from "react";
import { byKey, ctxOf, custoDe, efeitoDe, laneScore, viaCheia, laneHasMaat, onEnterBlocked } from "../../engine.js";
import { arteProps } from "../arte.js";
import "../duat.css";

const labels = { reveal: "Revelação", death: "Destruição", move: "Movimento", summon: "Invocação", return: "Retorno", transfer: "Troca de lado" };
const sides = ["A", "B"];

export function LaneReadout({ g, sel, placeCard }) {
  const hand = sel && g.phase === "plan" && g.hand[sel.side]?.find(h => h.hid === sel.hid);
  const def = hand && byKey[hand.key];
  const cost = hand && custoDe(hand);
  const limit = def && efeitoDe(def, "restrictPlayUntilRound")?.value;
  const ctx = ctxOf(g);
  const remaining = hand && g.energy[sel.side] - cost;
  const reason = hand && (g.round > limit ? "Prazo encerrado" : remaining < 0 ? "Falta energia" : "");
  return <section className="ge-read" aria-label="Situação das vias">
    {hand && <div className="ge-preview" role="status"><b>{def.nome}</b>
      <span>{reason || ("Energia " + g.energy[sel.side] + " → " + remaining)}</span></div>}
    <div className="ge-lanes">{[0,1,2].map(lane => {
      const a = laneScore(ctx,lane,0), b = laneScore(ctx,lane,1);
      const full = hand && viaCheia(g.board,sel.side,lane);
      const blocked = hand && (def.trigger === "entrar" || def.praga) && onEnterBlocked({lane, owner:sel.side},g.board);
      const warning = blocked ? "Selo ativo" : laneHasMaat(g.board,lane) ? "Maat" : "";
      const Control = hand && placeCard ? "button" : "div";
      const props = Control === "button" ? { disabled: !!(full || reason), onClick: () => placeCard(sel.side,lane), "aria-label": "Jogar na via " + (lane+1) + (warning ? " · " + warning : "") } : {};
      return <Control {...props} key={lane} data-lead={a===b ? "" : a>b ? "A" : "B"}>
        <small>VIA {lane+1}</small>
        <strong><span className="ge-A">{a}</span> · <span className="ge-B">{b}</span></strong>
        <span title={blocked ? "O Selo revelado bloqueia a entrada enquanto estiver ativo." : warning ? "Maat mantém o Poder impresso nesta via." : ""}>{full ? "Cheia" : reason ? "Indisponível" : hand ? warning || (placeCard ? "Jogar" : "Livre") : a===b ? "Empate" : (a>b ? "A +" : "B +")+Math.abs(a-b)}</span>
      </Control>;
    })}</div>
  </section>;
}

function Entry({ event }) {
  if (event.kind === "score") return <div className="ge-score"><b>Fim da rodada</b>
    {event.lanes.map(([a,b],i)=><span key={i}>V{i+1} <b className="ge-A">{a}</b> · <b className="ge-B">{b}</b></span>)}</div>;
  const def = byKey[event.key];
  const art = arteProps(def.arte, { sizes:"42px" });
  return <details className="ge-event">
    <summary>
      {art ? <img {...art} alt="" /> : <span>☥</span>}
      <span><b>{def.nome}</b><small><em className={"ge-"+sides[event.owner]}>Lado {sides[event.owner]}</em> · Via {event.lane+1} · {labels[event.kind]}</small></span>
      {event.kind==="death" && <strong title="Poder ao ser destruída">{event.power} P</strong>}
    </summary>
    {event.from != null && <p>Origem · Via {event.from+1}</p>}
    <p>{def.tipo} · Custo base {def.custo} · Poder impresso {def.poder}</p>
    <p>{def.texto || "Sem habilidade."}</p>
  </details>;
}

export function Chronicle({g, copy, download}) {
  const [tab, change] = useState("Histórico");
  const [round, select] = useState(0);
  const events = g.history || [];
  const dead = events.filter(e=>e.kind==="death");
  const duat = tab==="Duat";
  const rows = (duat ? dead : events).filter(e=>!round || e.round===round);
  return <section className="ge-book" aria-label="Diário da partida">
    <div className="ge-book-tabs">
      {["Histórico","Duat",...(copy ? ["Registro"] : [])].map(t=>
        <button key={t} aria-pressed={tab===t} onClick={()=>change(t)}>{t}{t==="Duat" && " · "+dead.length}</button>)}
    </div>
    {tab==="Registro" ? <>
      <div className="ge-book-tabs"><button onClick={copy}>Copiar</button><button onClick={download}>Baixar</button></div>
      <div className="ge-scroll">{g.log.map((line,i)=><p key={i}>{line}</p>)}</div>
    </> : <>
      <div className="ge-rounds">
        <span>{duat ? "Poder na destruição" : "Últimos eventos primeiro"}</span>
        <select aria-label="Filtrar rodada" value={round} onChange={e=>select(Number(e.target.value))}>
          <option value={0}>Todas</option>
          {Array.from({length:g.round},(_,i)=><option key={i} value={i+1}>Rodada {i+1}</option>)}
        </select>
      </div>
      <div key={tab+round} className="ge-scroll">
        {!rows.length && <p>{duat ? "Nenhuma destruição neste período. Cartas consumidas não entram na Duat." : "Aguardando a revelação das cartas."}</p>}
        {Array.from({length:g.round},(_,i)=>g.round-i).map(r=>{
          const group = rows.filter(e=>e.round===r);
          return group.length ? <section key={r}><h3>Rodada {r}</h3>
            {group.map((event,i)=><Entry key={i} event={event}/>).reverse()}</section> : null;
        })}
      </div>
    </>}
  </section>;
}

export function MobileBook({g, copy, download}) {
  const ref=useRef(null);
  return <>
    <button className="ge-open" onClick={()=>ref.current.showModal()}>Histórico</button>
    <dialog ref={ref} aria-label="Histórico e Duat" className="ge-sheet">
      <header><strong>Rodada {g.round} / 6</strong><button onClick={()=>ref.current.close()}>Fechar ×</button></header>
      <Chronicle g={g} copy={copy} download={download}/>
    </dialog>
  </>;
}
