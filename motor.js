/* Apostas v5: todas as contas, sem tela e sem rede, para testar no Node (node --test testes). */
(function(g){
"use strict";
const soma=v=>v.reduce((a,b)=>a+b,0);
const media=v=>v.length?soma(v)/v.length:null;
const mediana=v=>{const a=[...v].sort((x,y)=>x-y),n=a.length;return !n?null:n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2};

/* Tira a margem da casa pelo método da potência: acha k tal que a soma de (1/odd)^k dê 1. */
function semMargem(odds){
  if(!odds.length||odds.some(o=>!(o>1)))return null;
  const q=odds.map(o=>1/o); let a=.2,b=5;
  for(let i=0;i<60;i++){const m=(a+b)/2; soma(q.map(x=>x**m))>1?a=m:b=m}
  const p=q.map(x=>x**((a+b)/2)), s=soma(p); return p.map(x=>x/s);
}

/* Bolsas de apostas cobram comissão sobre o lucro: a odd que vale é a líquida. */
const BOLSAS=/^(betfair|betfair exchange|matchbook|smarkets)$/i;
const oddLiquida=(odd,casa,comissao=.05)=>BOLSAS.test(casa||"")?1+(odd-1)*(1-comissao):odd;

/* Um mercado de um jogo. cotas: [{casa, odds:[...]}] com as opções sempre na mesma ordem.
   Referência da chance real: Pinnacle, quando existe; senão, a mediana das casas.
   Ao avaliar a odd de uma casa, ela sai da própria referência, para não servir de prova a si mesma. */
const FORTE=/^pinnacle$/i;
function mercado(cotas,opt={}){
  const L=cotas.map(c=>({casa:c.casa,odds:c.odds,p:semMargem(c.odds)})).filter(c=>c.p);
  if(!L.length)return null;
  const n=L[0].odds.length;
  const ref=fora=>{
    const R=L.filter(c=>c.casa!==fora), f=R.find(c=>FORTE.test(c.casa)); if(f)return f.p;
    if(!R.length)return null;
    const m=Array.from({length:n},(_,i)=>mediana(R.map(c=>c.p[i]))), s=soma(m); return m.map(x=>x/s);
  };
  const p=ref(null), minhas=opt.casas&&opt.casas.length?new Set(opt.casas):null;
  return {p,nCasas:L.length,forte:L.some(c=>FORTE.test(c.casa)),melhor:Array.from({length:n},(_,i)=>{
    let b=null;
    for(const c of L){ if(minhas&&!minhas.has(c.casa))continue;
      const liq=oddLiquida(c.odds[i],c.casa,opt.comissao); if(!b||liq>b.liquida)b={casa:c.casa,odd:c.odds[i],liquida:liq}; }
    if(!b)return null;
    const r=ref(b.casa); b.pRef=r?r[i]:null; b.ev=r?r[i]*b.liquida-1:null; return b;
  })};
}
/* Selo de valor: de 2% a 15%, com 4 casas ou mais. Acima de 15% quase sempre é odd atrasada ou errada. */
const EV_MIN=.02, EV_SUSPEITO=.15, MIN_CASAS=4;
function selo(ev,nCasas){ if(ev==null||ev<EV_MIN||nCasas<MIN_CASAS)return ""; return ev>EV_SUSPEITO?"conferir":"valor"; }

/* ---------- Gols (Poisson) ---------- */
const fact=[1]; for(let i=1;i<=10;i++)fact[i]=fact[i-1]*i;
const pois=(k,l)=>Math.exp(-l)*l**k/fact[k];
function placares(lh,la,sh=0,sa=0){
  const ph=[],pa=[]; for(let k=0;k<=10;k++){ph.push(pois(k,lh));pa.push(pois(k,la))}
  const r={home:0,draw:0,away:0,o25:0,o15:0,btts:0,homeO25:0,awayO25:0};
  for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
    const p=ph[i]*pa[j],H=sh+i,A=sa+j,T=H+A;
    if(H>A){r.home+=p;if(T>2)r.homeO25+=p}else if(H<A){r.away+=p;if(T>2)r.awayO25+=p}else r.draw+=p;
    if(T>2)r.o25+=p; if(T>1)r.o15+=p; if(H>0&&A>0)r.btts+=p;
  }
  return r;
}
function ajustarGols(pH,pD,pA,pO,sh=0,sa=0){
  let b=null; const tenta=(lh,la)=>{const r=placares(lh,la,sh,sa),e=(r.home-pH)**2+(r.draw-pD)**2+(r.away-pA)**2+2*(r.o25-pO)**2;if(!b||e<b.e)b={e,r,lh,la}};
  for(let x=.05;x<=4;x+=.1)for(let y=.05;y<=4;y+=.1)tenta(x,y);
  const c=b; for(let x=c.lh-.1;x<=c.lh+.1;x+=.02)for(let y=c.la-.1;y<=c.la+.1;y+=.02)if(x>.01&&y>.01)tenta(x,y);
  return b;
}

/* ---------- Banca ---------- */
/* Um quarto de Kelly, nunca acima do teto. Sem vantagem na conta, o valor é zero. */
function valorAposta(p,odd,banca,teto=.01,fracao=.25){
  if(!(p>0)||!(odd>1)||!(banca>0))return 0;
  const k=(p*odd-1)/(odd-1); return k<=0?0:Math.round(banca*Math.min(teto,k*fracao)*100)/100;
}

/* ---------- Registro e linha de fechamento ---------- */
/* CLV: quanto a odd que você pegou paga acima da chance real do fechamento. */
const clv=(odd,pFecho)=>odd>1&&pFecho>0?odd*pFecho-1:null;
/* Só conta como fechamento a última odd vista até 60 min antes do jogo. Antes disso é parcial. */
const JANELA_FECHO=60*60e3;
function fecho(pernas){
  if(!pernas.length||pernas.some(l=>!(l.pFecho>0)))return {p:null,final:false};
  return {p:pernas.reduce((a,l)=>a*l.pFecho,1),final:pernas.every(l=>l.inicio-l.vistoEm<=JANELA_FECHO)};
}
const ganhou=(tipo,lado,h,a)=>{const T=h+a,f=lado==="home"?h>a:lado==="away"?a>h:h===a;
  switch(tipo){case "fav":case "h2h":return f;case "over":return T>2;case "under":return T<3;case "combo":return f&&T>2;case "over15":return T>1;case "dc":return lado==="home"?h>=a:a>=h;case "btts":return h>0&&a>0}return false};
function lucro(b){return b.resultado==="win"?b.valor*(b.odd-1):b.resultado==="loss"?-b.valor:0}
/* Média com faixa de 95%: se a faixa cruza o zero, ainda não dá para separar sorte de acerto. */
function faixa(v){const n=v.length;if(n<2)return {n,m:n?v[0]:null,lo:null,hi:null,dp:null};
  const m=media(v),dp=Math.sqrt(soma(v.map(x=>(x-m)**2))/(n-1)),e=1.96*dp/Math.sqrt(n);return {n,m,lo:m-e,hi:m+e,dp}}
function resumo(bets){
  const fim=bets.filter(b=>b.resultado==="win"||b.resultado==="loss"), ap=soma(fim.map(b=>b.valor)), lu=soma(fim.map(lucro));
  const c=[]; for(const b of bets){const f=fecho(b.pernas);if(f.final&&f.p)c.push(clv(b.odd,f.p))}
  return {total:bets.length,fim:fim.length,acertos:fim.filter(b=>b.resultado==="win").length,esperado:media(fim.map(b=>b.p)),apostado:ap,lucro:lu,roi:ap?lu/ap:null,
    roiFaixa:faixa(fim.map(b=>b.resultado==="win"?b.odd-1:-1)),clv:faixa(c)};
}
/* Quantas apostas para uma vantagem aparecer acima da sorte (95% de confiança, 80% de poder). */
const apostasNecessarias=(vantagem,odd)=>Math.ceil(((1.96+.84)*Math.sqrt(odd-1)/vantagem)**2);

/* ---------- Créditos ---------- */
/* De quanto em quanto tempo vale pagar de novo por uma liga: quanto mais perto do jogo, mais cedo. */
function validade(msAteJogo){const h=msAteJogo/3600e3;return (h>24?12*60:h>6?180:h>1?60:15)*60e3}
/* Próximo jogo que ainda não começou decide; sem jogo futuro, vale 1 h. */
function precisaBuscar(liga,agora=Date.now()){
  if(!liga||!liga.at)return true;
  const fut=(liga.events||[]).map(e=>+new Date(e.commence_time)-agora).filter(x=>x>0);
  return agora-liga.at>=validade(fut.length?Math.min(...fut):3*3600e3);
}
/* Parte do saldo para hoje: o que resta dividido pelos dias até o mês virar. */
function cotaDoDia(restam,data=new Date()){const fim=new Date(data.getFullYear(),data.getMonth()+1,0).getDate();return Math.max(0,Math.floor(restam/(fim-data.getDate()+1)))}

const api={semMargem,mediana,media,mercado,selo,oddLiquida,placares,ajustarGols,valorAposta,clv,fecho,ganhou,lucro,faixa,resumo,apostasNecessarias,validade,precisaBuscar,cotaDoDia,MIN_CASAS,EV_MIN,EV_SUSPEITO};
if(typeof module!=="undefined"&&module.exports)module.exports=api; else g.Motor=api;
})(this);
