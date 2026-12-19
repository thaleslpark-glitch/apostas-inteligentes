/* Fontes de odds intercambiáveis. Toda fonte devolve jogos no formato que os apps já guardam em ai_raw:
   {id,home_team,away_team,commence_time,sh,sa,bookmakers:[{title,markets:[{key:"h2h"|"totals",outcomes:[{name,point,price}]}]}]}
   Para somar uma fonte nova: implemente teste, jogos, odds e placares, e acrescente em LISTA. */
(function(g){
"use strict";
const compacto=ev=>({id:String(ev.id),home_team:ev.home_team,away_team:ev.away_team,commence_time:ev.commence_time,sh:ev.sh??null,sa:ev.sa??null,
  bookmakers:(ev.bookmakers||[]).map(bk=>({title:bk.title,markets:(bk.markets||[]).filter(m=>m.key==="h2h"||m.key==="totals").map(m=>({key:m.key,
    outcomes:(m.key==="totals"?m.outcomes.filter(o=>o.point===2.5):m.outcomes).map(o=>({name:o.name,point:o.point,price:o.price}))}))}))});
/* Chamada direta, sem intermediário: a chave só vai para a própria fonte. */
async function pedir(url,aoSaldo){
  let r; try{r=await fetch(url,{referrerPolicy:"no-referrer"})}catch{throw new Error("BLOQUEADO")}
  const resta=r.headers.get("x-requests-remaining"),usado=r.headers.get("x-requests-used");
  if(resta&&aoSaldo)aoSaldo(Math.floor(+resta),usado?Math.floor(+usado):null);
  if(r.status===401)throw new Error("A fonte não aceitou a chave. Confira nas configurações.");
  if(r.status===429)throw new Error("Os créditos acabaram ou houve pedidos demais em seguida.");
  if(!r.ok)throw new Error(`${r.status}: ${(await r.text()).slice(0,140)}`);
  return r.json();
}
const theOddsApi={
  nome:"The Odds API",guardaChave:"apiKey",
  url(c,caminho,q={}){const u=new URL("https://api.the-odds-api.com/v4/"+caminho);u.searchParams.set("apiKey",c.chave);for(const k in q)u.searchParams.set(k,q[k]);return u},
  async teste(c){return (await pedir(this.url(c,"sports"),c.aoSaldo)).filter(s=>s.group==="Soccer").length},
  async jogos(c,liga){return pedir(this.url(c,`sports/${liga}/events`),c.aoSaldo)},
  async odds(c,liga){return (await pedir(this.url(c,`sports/${liga}/odds`,{regions:c.regiao,markets:"h2h,totals",oddsFormat:"decimal"}),c.aoSaldo)).map(compacto)},
  async placares(c,liga,dias){
    const l=await pedir(this.url(c,`sports/${liga}/scores`,dias?{daysFrom:dias}:{}),c.aoSaldo),m=new Map();
    for(const s of l){if(!s.scores)continue;const n=t=>parseInt(s.scores.find(y=>y.name===t)?.score,10),h=n(s.home_team),a=n(s.away_team);
      if(!isNaN(h)&&!isNaN(a))m.set(String(s.id),{h,a,completed:!!s.completed})}
    return m;
  }
};
const api={LISTA:{theoddsapi:theOddsApi},compacto,pedir};
if(typeof module!=="undefined"&&module.exports)module.exports=api; else g.Fontes=api;
})(this);
