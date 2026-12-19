const t=require("node:test"),a=require("node:assert/strict"),M=require("../motor.js");
const perto=(x,y,e=1e-6)=>a.ok(Math.abs(x-y)<e,`${x} != ${y}`);
t("sem margem soma 1, recupera odds justas e aceita bolsa com soma menor que 1",()=>{
  perto(M.semMargem([1.5,4.2,7]).reduce((x,y)=>x+y),1); const j=M.semMargem([2,4,4]); perto(j[0],.5);perto(j[1],.25);
  perto(M.semMargem([2.1,4,4.1]).reduce((x,y)=>x+y),1); a.equal(M.semMargem([2,1,3]),null); a.equal(M.semMargem([2,undefined,3]),null);
});
t("a potência desconta mais da zebra do que a regra de três",()=>{
  const o=[1.2,7,15],q=o.map(x=>1/x),s=q.reduce((x,y)=>x+y),p=M.semMargem(o); a.ok(p[2]<q[2]/s); a.ok(p[0]>q[0]/s);
});
t("a casa avaliada sai da própria referência",()=>{
  const c=["A","B","C","D"].map(x=>({casa:x,odds:[1.9,1.9]})); c[0].odds=[2.3,1.6];
  const m=M.mercado(c); a.equal(m.melhor[0].casa,"A"); perto(m.melhor[0].pRef,.5); perto(m.melhor[0].ev,.15);
});
t("Pinnacle manda na referência; se a melhor odd é dela, usa as outras",()=>{
  const c=[{casa:"Pinnacle",odds:[2,2]},{casa:"B",odds:[1.5,2.8]},{casa:"C",odds:[1.5,2.8]}]; const m=M.mercado(c);
  perto(m.p[0],.5); a.equal(m.melhor[0].casa,"Pinnacle"); a.ok(m.melhor[0].pRef>.6);
});
t("filtro das minhas casas muda a oferta, não a referência",()=>{
  const c=[{casa:"Pinnacle",odds:[2,2]},{casa:"B",odds:[1.8,1.95]},{casa:"C",odds:[2.2,1.7]}];
  const m=M.mercado(c,{casas:["B"]}); a.equal(m.melhor[0].casa,"B"); perto(m.p[0],.5); a.equal(M.mercado(c,{casas:["Z"]}).melhor[0],null);
});
t("comissão da bolsa",()=>{perto(M.oddLiquida(3,"Betfair",.05),2.9);perto(M.oddLiquida(3,"Betfair Sportsbook"),3);perto(M.oddLiquida(3,"Bet365"),3)});
t("selo",()=>{a.equal(M.selo(.03,4),"valor");a.equal(M.selo(.03,3),"");a.equal(M.selo(.2,9),"conferir");a.equal(M.selo(.01,9),"")});
t("modelo de gols reproduz as chances do mercado",()=>{
  const r=M.placares(1.6,1.1),f=M.ajustarGols(r.home,r.draw,r.away,r.o25); perto(f.lh,1.6,.03);perto(f.la,1.1,.03);perto(r.home+r.draw+r.away,1,1e-5);
  a.ok(r.homeO25<r.home&&r.homeO25>r.home*r.o25);
});
t("valor da aposta: zero sem vantagem, teto respeitado",()=>{
  a.equal(M.valorAposta(.5,1.9,1000),0);a.equal(M.valorAposta(.5,2.04,1000,.01),4.81);a.equal(M.valorAposta(.6,2.5,1000,.01),10);a.equal(M.valorAposta(.6,2.5,0),0)});
t("CLV e fechamento",()=>{
  perto(M.clv(2.1,.5),.05); const h=3600e3,l=(p,v)=>({pFecho:p,vistoEm:v,inicio:10*h});
  a.equal(M.fecho([l(.5,9.5*h)]).final,true);a.equal(M.fecho([l(.5,9.5*h),l(.5,2*h)]).final,false);perto(M.fecho([l(.5,9.5*h),l(.5,9.5*h)]).p,.25);a.equal(M.fecho([{inicio:1}]).p,null)});
t("resumo: lucro, ROI e CLV só com fechamento de verdade",()=>{
  const h=3600e3,p=v=>[{pFecho:.5,vistoEm:v,inicio:10*h}];
  const r=M.resumo([{odd:2.2,valor:10,p:.5,resultado:"win",pernas:p(9.5*h)},{odd:2,valor:10,p:.5,resultado:"loss",pernas:p(h)},{odd:2,valor:99,p:.5,resultado:null,pernas:p(h)}]);
  a.equal(r.fim,2);perto(r.lucro,2);perto(r.roi,.1);a.equal(r.clv.n,1);perto(r.clv.m,.1)});
t("ganhou",()=>{a.ok(M.ganhou("fav","away",0,1));a.ok(M.ganhou("dc","home",1,1));a.ok(!M.ganhou("combo","home",2,0));a.ok(M.ganhou("combo","home",2,1));a.ok(!M.ganhou("btts",null,0,3));a.ok(M.ganhou("h2h","draw",2,2));a.ok(M.ganhou("under",null,1,1))});
t("créditos: validade encolhe perto do jogo",()=>{
  const n=1e12,h=3600e3,L=(idade,ate)=>({at:n-idade,events:[{commence_time:new Date(n+ate).toISOString()}]});
  a.equal(M.precisaBuscar(null,n),true);a.equal(M.precisaBuscar(L(h,48*h),n),false);a.equal(M.precisaBuscar(L(13*h,48*h),n),true);
  a.equal(M.precisaBuscar(L(.3*h,.5*h),n),true);a.equal(M.precisaBuscar(L(.5*h,3*h),n),false);a.equal(M.precisaBuscar({at:n-.5*h,events:[]},n),false)});
t("cota do dia",()=>{a.equal(M.cotaDoDia(130,new Date(2026,11,19)),10);a.equal(M.cotaDoDia(9,new Date(2026,11,31)),9)});
t("tamanho da amostra",()=>{const n=M.apostasNecessarias(.03,2);a.ok(n>8000&&n<9000,n)});
