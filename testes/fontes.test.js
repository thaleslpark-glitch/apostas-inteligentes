const t=require("node:test"),a=require("node:assert/strict"),F=require("../fontes.js"),fs=require("fs"),path=require("path");
const O=F.LISTA.theoddsapi; let urls=[]; const falso=(corpo,st=200,cab={})=>{urls=[];global.fetch=async u=>{urls.push(String(u));return {status:st,ok:st<300,headers:{get:k=>cab[k]??null},json:async()=>corpo,text:async()=>"erro"}}};
t("odds: chamada direta, formato do ai_raw e só a linha 2.5",async()=>{
  falso([{id:1,home_team:"A",away_team:"B",commence_time:"2026-12-20T20:00:00Z",extra:1,bookmakers:[{key:"x",title:"X",markets:[{key:"h2h",outcomes:[{name:"A",price:2},{name:"B",price:4},{name:"Draw",price:3}]},{key:"totals",outcomes:[{name:"Over",point:2.5,price:1.9},{name:"Over",point:3,price:2.4}]},{key:"spreads",outcomes:[]}]}]}],200,{"x-requests-remaining":"480","x-requests-used":"20"});
  let s; const r=await O.odds({chave:"K",regiao:"eu",aoSaldo:(...x)=>s=x},"soccer_epl");
  a.ok(urls[0].startsWith("https://api.the-odds-api.com/v4/sports/soccer_epl/odds?apiKey=K&regions=eu&markets=h2h%2Ctotals")); a.deepEqual(s,[480,20]);
  a.deepEqual(Object.keys(r[0]),["id","home_team","away_team","commence_time","sh","sa","bookmakers"]); a.equal(r[0].bookmakers[0].markets.length,2); a.equal(r[0].bookmakers[0].markets[1].outcomes.length,1);
});
t("placares e erros em português",async()=>{
  falso([{id:"z",home_team:"A",away_team:"B",completed:true,scores:[{name:"B",score:"1"},{name:"A",score:"2"}]},{id:"y",scores:null}]);
  a.deepEqual((await O.placares({chave:"K"},"l",3)).get("z"),{h:2,a:1,completed:true}); a.ok(urls[0].includes("daysFrom=3"));
  falso({},401); await a.rejects(O.teste({chave:"K"}),/não aceitou a chave/); falso({},429); await a.rejects(O.teste({chave:"K"}),/créditos acabaram/);
  global.fetch=async()=>{throw 1}; await a.rejects(O.teste({chave:"K"}),/BLOQUEADO/);
});
const raiz=path.join(__dirname,".."), focadas=path.join(raiz,"../../software/site-gabriel-publicado/jogar/apostas-focadas");
const semProxy=arqs=>{for(const f of arqs){const s=fs.readFileSync(f,"utf8");a.ok(!/corsproxy|allorigins|proxy/i.test(s.replace(/\/\/ Versões antigas guardavam um proxy.*\n.*ai_proxy.*\n/,"")),f);
    for(const u of s.match(/https?:\/\/[^"'`\s<>)]+/g)||[])a.ok(/^https:\/\/(api\.the-odds-api\.com|the-odds-api\.com|fonts\.googleapis\.com)/.test(u),f+" "+u)}};
t("Gerais: só chamada direta e apaga o proxy salvo por versões antigas",()=>{
  semProxy(["gerais/index.html","gerais/sw.js"].map(f=>path.join(raiz,f)));
  const s=fs.readFileSync(path.join(raiz,"gerais/index.html"),"utf8"); a.ok(s.includes('localStorage.removeItem("ai_proxy")')); a.ok(!/S\.conn|id="conn"|id="proxy"/.test(s));
});
t("Focadas sem proxy",{skip:!fs.existsSync(focadas)&&"Focadas não está neste PC"},()=>semProxy(["app.js","index.html","motor.js"].map(f=>path.join(focadas,f))));
t("nenhum arquivo usa proxy nem manda a chave para outro endereço",()=>{
  for(const f of ["index.html","motor.js","fontes.js","papel.js","sw.js"]){const s=fs.readFileSync(path.join(__dirname,"..",f),"utf8");a.ok(!/corsproxy|allorigins|proxy/i.test(s),f);
    for(const u of s.match(/https?:\/\/[^"'`\s<>)]+/g)||[])a.ok(/^https:\/\/(api\.the-odds-api\.com|the-odds-api\.com|fonts\.googleapis\.com)/.test(u),f+" "+u)}
});
