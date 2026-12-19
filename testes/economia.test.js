const t=require("node:test"),a=require("node:assert/strict"),fs=require("fs"),path=require("path"),M=require("../motor.js"),F=require("../fontes.js"),h=3600e3;
t("8 horas de app aberto, 4 ligas com jogo 5 h depois: cache esperto gasta bem menos",()=>{
  const jogo=5*h, L=()=>({events:[{commence_time:new Date(1e12+jogo).toISOString()}]}); let velho=0,novo=0; const ligas=[L(),L(),L(),L()];
  for(let m=0;m<480;m+=10){const n=1e12+m*6e4; velho+=8; for(const l of ligas)if(M.precisaBuscar(l,n)){l.at=n;novo+=2}}
  console.log(`v4.7: ${velho} créditos; v5: ${novo}`); a.ok(novo<velho/3);
});
const foc=path.join(__dirname,"../../../software/site-gabriel/jogar/apostas-focadas/motor.js");
t("odds salvas pela v5 continuam legíveis pelo Apostas Focadas",{skip:!fs.existsSync(foc)},()=>{
  const ev=F.compacto({id:"1",home_team:"A",away_team:"B",commence_time:"2026-12-20T20:00:00Z",bookmakers:[{title:"X",markets:[{key:"h2h",outcomes:[{name:"B",price:4},{name:"A",price:2},{name:"Draw",price:3.4}]},{key:"totals",outcomes:[{name:"Over",point:2.5,price:1.9},{name:"Under",point:2.5,price:1.9}]}]}]});
  const r=require(foc).analisar(ev); a.equal(r.length,5); a.equal(r[0].tipo,"casa"); a.equal(r[0].odds.X,2);
});
